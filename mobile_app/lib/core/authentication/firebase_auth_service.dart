import 'dart:async';
import 'package:dio/dio.dart';
import '../config/app_config.dart';
import '../errors/app_exception.dart';

class FirebaseAuthResult {
  final String idToken;
  final String refreshToken;
  final String uid;
  final String email;
  final DateTime expiresAt;

  const FirebaseAuthResult({
    required this.idToken,
    required this.refreshToken,
    required this.uid,
    required this.email,
    required this.expiresAt,
  });
}

/// Token storage abstraction so unit tests can run without platform channels.
abstract class TokenStore {
  Future<void> saveSession(FirebaseAuthResult session);
  Future<FirebaseAuthResult?> readSession();
  Future<void> clearSession();
}

/// Uses official Firebase Auth REST API against the exact same Firebase project as the website.
class FirebaseAuthService {
  final Dio _dio;
  final TokenStore _store;

  FirebaseAuthService({
    required TokenStore store,
    Dio? dio,
  })  : _store = store,
        _dio = dio ??
            Dio(
              BaseOptions(
                connectTimeout: AppConfig.connectTimeout,
                receiveTimeout: AppConfig.receiveTimeout,
                headers: {'Content-Type': 'application/json'},
              ),
            );

  Future<FirebaseAuthResult> signInWithEmailPassword({
    required String email,
    required String password,
  }) async {
    try {
      final res = await _dio.post(
        'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',
        queryParameters: {'key': AppConfig.firebaseApiKey},
        data: {
          'email': email.trim(),
          'password': password,
          'returnSecureToken': true,
        },
      );
      final session = _parseAuthResponse(res.data);
      await _store.saveSession(session);
      return session;
    } on DioException catch (e) {
      throw _mapFirebaseError(e);
    }
  }

  Future<FirebaseAuthResult> signUpWithEmailPassword({
    required String email,
    required String password,
  }) async {
    try {
      final res = await _dio.post(
        'https://identitytoolkit.googleapis.com/v1/accounts:signUp',
        queryParameters: {'key': AppConfig.firebaseApiKey},
        data: {
          'email': email.trim(),
          'password': password,
          'returnSecureToken': true,
        },
      );
      final session = _parseAuthResponse(res.data);
      await _store.saveSession(session);
      return session;
    } on DioException catch (e) {
      throw _mapFirebaseError(e);
    }
  }

  Future<void> sendPasswordResetEmail(String email) async {
    try {
      await _dio.post(
        'https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode',
        queryParameters: {'key': AppConfig.firebaseApiKey},
        data: {
          'requestType': 'PASSWORD_RESET',
          'email': email.trim(),
        },
      );
    } on DioException catch (e) {
      throw _mapFirebaseError(e);
    }
  }

  Future<String?> getValidIdToken({bool forceRefresh = false}) async {
    final session = await _store.readSession();
    if (session == null) return null;

    final now = DateTime.now().toUtc();
    if (!forceRefresh && session.expiresAt.isAfter(now.add(const Duration(minutes: 2)))) {
      return session.idToken;
    }

    return refreshIdToken();
  }

  Future<String?> refreshIdToken() async {
    final session = await _store.readSession();
    if (session == null || session.refreshToken.isEmpty) return null;

    try {
      final res = await _dio.post(
        'https://securetoken.googleapis.com/v1/token',
        queryParameters: {'key': AppConfig.firebaseApiKey},
        options: Options(contentType: Headers.formUrlEncodedContentType),
        data: {
          'grant_type': 'refresh_token',
          'refresh_token': session.refreshToken,
        },
      );
      final data = res.data as Map<String, dynamic>;
      final expiresIn = int.tryParse('${data['expires_in'] ?? 3600}') ?? 3600;
      final refreshed = FirebaseAuthResult(
        idToken: data['id_token'] as String,
        refreshToken: (data['refresh_token'] as String?) ?? session.refreshToken,
        uid: (data['user_id'] as String?) ?? session.uid,
        email: session.email,
        expiresAt: DateTime.now().toUtc().add(Duration(seconds: expiresIn)),
      );
      await _store.saveSession(refreshed);
      return refreshed.idToken;
    } on DioException {
      await _store.clearSession();
      return null;
    }
  }

  Future<FirebaseAuthResult?> restoreSession() async {
    final session = await _store.readSession();
    if (session == null) return null;
    final token = await getValidIdToken();
    if (token == null) return null;
    return await _store.readSession();
  }

  Future<void> signOut() => _store.clearSession();

  FirebaseAuthResult _parseAuthResponse(dynamic raw) {
    final data = raw as Map<String, dynamic>;
    final expiresIn = int.tryParse('${data['expiresIn'] ?? 3600}') ?? 3600;
    return FirebaseAuthResult(
      idToken: data['idToken'] as String,
      refreshToken: data['refreshToken'] as String,
      uid: data['localId'] as String,
      email: (data['email'] as String?) ?? '',
      expiresAt: DateTime.now().toUtc().add(Duration(seconds: expiresIn)),
    );
  }

  AppException _mapFirebaseError(DioException e) {
    if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout) {
      return const AppException(
        type: AppErrorType.timeout,
        message: 'Authentication request timed out. Check your internet connection.',
      );
    }
    final errMsg = e.response?.data?['error']?['message']?.toString() ?? '';
    switch (errMsg) {
      case 'EMAIL_NOT_FOUND':
      case 'INVALID_PASSWORD':
      case 'INVALID_LOGIN_CREDENTIALS':
        return const AppException(
          type: AppErrorType.unauthorized,
          message: 'Invalid email or password.',
        );
      case 'EMAIL_EXISTS':
        return const AppException(
          type: AppErrorType.validation,
          message: 'An account with this email already exists.',
        );
      case 'WEAK_PASSWORD : Password should be at least 6 characters':
      case 'WEAK_PASSWORD':
        return const AppException(
          type: AppErrorType.validation,
          message: 'Password must be at least 6 characters.',
        );
      case 'TOO_MANY_ATTEMPTS_TRY_LATER':
        return const AppException(
          type: AppErrorType.server,
          message: 'Too many attempts. Please try again later.',
        );
      default:
        return AppException(
          type: AppErrorType.network,
          message: errMsg.isNotEmpty
              ? 'Authentication error: $errMsg'
              : 'Unable to reach Firebase Authentication. Check internet access.',
        );
    }
  }
}
