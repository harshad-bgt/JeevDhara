import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../authentication/firebase_auth_service.dart';
import '../config/app_config.dart';
import '../errors/app_exception.dart';

class ApiClient {
  static const String _baseUrlPrefKey = 'jd_api_base_url';

  final FirebaseAuthService _authService;
  late final Dio _dio;
  String _baseUrl = AppConfig.defaultApiBaseUrl;

  ApiClient({
    required FirebaseAuthService authService,
    Dio? dio,
  }) : _authService = authService {
    _dio = dio ??
        Dio(
          BaseOptions(
            baseUrl: _baseUrl,
            connectTimeout: AppConfig.connectTimeout,
            receiveTimeout: AppConfig.receiveTimeout,
            headers: {'Content-Type': 'application/json'},
          ),
        );

    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          options.baseUrl = _baseUrl;
          final token = await _authService.getValidIdToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (error, handler) async {
          final statusCode = error.response?.statusCode;
          final req = error.requestOptions;
          if (statusCode == 401 && req.extra['_retried'] != true) {
            final newToken = await _authService.refreshIdToken();
            if (newToken != null && newToken.isNotEmpty) {
              req.extra['_retried'] = true;
              req.headers['Authorization'] = 'Bearer $newToken';
              try {
                final retryRes = await _dio.fetch(req);
                return handler.resolve(retryRes);
              } catch (_) {
                // Fall through to normal error handling
              }
            }
          }
          handler.next(error);
        },
      ),
    );
  }

  String get baseUrl => _baseUrl;

  Future<void> loadSavedBaseUrl() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_baseUrlPrefKey);
    if (saved != null && saved.trim().isNotEmpty) {
      _baseUrl = saved.trim().replaceAll(RegExp(r'/+$'), '');
    }
  }

  Future<void> setBaseUrl(String newUrl) async {
    final normalized = newUrl.trim().replaceAll(RegExp(r'/+$'), '');
    _baseUrl = normalized;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_baseUrlPrefKey, normalized);
  }

  Future<Map<String, dynamic>> getHealth() async {
    try {
      final res = await _dio.get('/health');
      return Map<String, dynamic>.from(res.data as Map);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<Response<dynamic>> get(
    String path, {
    Map<String, dynamic>? queryParameters,
  }) async {
    try {
      return await _dio.get(path, queryParameters: queryParameters);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<Response<dynamic>> post(
    String path, {
    dynamic data,
  }) async {
    try {
      return await _dio.post(path, data: data);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<Response<dynamic>> put(
    String path, {
    dynamic data,
  }) async {
    try {
      return await _dio.put(path, data: data);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<Response<dynamic>> patch(
    String path, {
    dynamic data,
  }) async {
    try {
      return await _dio.patch(path, data: data);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  AppException mapDioError(DioException e) {
    if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout) {
      return AppException(
        type: AppErrorType.timeout,
        message:
            'Connection timed out reaching $_baseUrl. Ensure your phone and PC are on the same Wi-Fi and Windows Firewall allows port 8000.',
      );
    }

    if (e.type == DioExceptionType.connectionError) {
      return AppException(
        type: AppErrorType.backendUnavailable,
        message:
            'Cannot reach JeevDhara backend at $_baseUrl. Verify the LAN IPv4 address and that Uvicorn is listening on 0.0.0.0:8000.',
      );
    }

    final status = e.response?.statusCode;
    final detail = _extractDetail(e.response?.data);

    if (status == 401) {
      return AppException(
        type: AppErrorType.unauthorized,
        statusCode: 401,
        message: detail ?? 'Session expired. Please sign in again.',
      );
    }
    if (status == 403) {
      return AppException(
        type: AppErrorType.forbidden,
        statusCode: 403,
        message: detail ?? 'You do not have permission for this action.',
      );
    }
    if (status == 400 || status == 422) {
      return AppException(
        type: AppErrorType.validation,
        statusCode: status,
        message: detail ?? 'Please check the submitted details.',
      );
    }
    if (status != null && status >= 500) {
      return AppException(
        type: AppErrorType.server,
        statusCode: status,
        message: detail ?? 'Backend service error ($status). Please retry.',
      );
    }

    return AppException(
      type: AppErrorType.network,
      statusCode: status,
      message: detail ?? 'Network error occurred. Check your Wi-Fi connection.',
    );
  }

  String? _extractDetail(dynamic data) {
    if (data is Map) {
      if (data['detail'] is String) return data['detail'] as String;
      if (data['message'] is String) return data['message'] as String;
      if (data['detail'] is List && (data['detail'] as List).isNotEmpty) {
        final first = (data['detail'] as List).first;
        if (first is Map && first['msg'] is String) {
          return first['msg'] as String;
        }
      }
    }
    return null;
  }
}
