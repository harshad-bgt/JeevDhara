/// Central configuration for JeevDhara Android App.
/// Uses the Windows PC LAN IPv4 address for local Wi-Fi testing against the existing FastAPI backend.
class AppConfig {
  AppConfig._();

  static const String appName = 'JeevDhara';
  static const String tagline = 'Every Drop Carries Life.';

  /// Default LAN IPv4 backend URL (can be overridden via --dart-define=API_BASE_URL=... or in-app Server Settings).
  static const String defaultApiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.13.49.107:8000/api',
  );

  /// Shared Firebase project credentials (same project as the JeevDhara website).
  static const String firebaseApiKey = String.fromEnvironment(
    'FIREBASE_API_KEY',
    defaultValue: 'AIzaSyB8We7dteKUMhlikaT-kkMnXY0gdxDDdls',
  );

  static const String firebaseProjectId = String.fromEnvironment(
    'FIREBASE_PROJECT_ID',
    defaultValue: 'jeevan-2',
  );

  static const Duration connectTimeout = Duration(seconds: 10);
  static const Duration receiveTimeout = Duration(seconds: 15);
}
