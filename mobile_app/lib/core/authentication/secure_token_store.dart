import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'firebase_auth_service.dart';

class SecureTokenStore implements TokenStore {
  static const _kIdToken = 'jd_id_token';
  static const _kRefreshToken = 'jd_refresh_token';
  static const _kUid = 'jd_uid';
  static const _kEmail = 'jd_email';
  static const _kExpiresAt = 'jd_expires_at';

  final FlutterSecureStorage _storage;

  SecureTokenStore([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  @override
  Future<void> saveSession(FirebaseAuthResult session) async {
    await Future.wait([
      _storage.write(key: _kIdToken, value: session.idToken),
      _storage.write(key: _kRefreshToken, value: session.refreshToken),
      _storage.write(key: _kUid, value: session.uid),
      _storage.write(key: _kEmail, value: session.email),
      _storage.write(key: _kExpiresAt, value: session.expiresAt.toIso8601String()),
    ]);
  }

  @override
  Future<FirebaseAuthResult?> readSession() async {
    final values = await Future.wait([
      _storage.read(key: _kIdToken),
      _storage.read(key: _kRefreshToken),
      _storage.read(key: _kUid),
      _storage.read(key: _kEmail),
      _storage.read(key: _kExpiresAt),
    ]);
    final idToken = values[0];
    final refreshToken = values[1];
    final uid = values[2];
    final email = values[3] ?? '';
    final expiresRaw = values[4];
    if (idToken == null || refreshToken == null || uid == null || expiresRaw == null) {
      return null;
    }
    return FirebaseAuthResult(
      idToken: idToken,
      refreshToken: refreshToken,
      uid: uid,
      email: email,
      expiresAt: DateTime.tryParse(expiresRaw)?.toUtc() ??
          DateTime.now().toUtc().subtract(const Duration(minutes: 1)),
    );
  }

  @override
  Future<void> clearSession() async {
    await Future.wait([
      _storage.delete(key: _kIdToken),
      _storage.delete(key: _kRefreshToken),
      _storage.delete(key: _kUid),
      _storage.delete(key: _kEmail),
      _storage.delete(key: _kExpiresAt),
    ]);
  }
}
