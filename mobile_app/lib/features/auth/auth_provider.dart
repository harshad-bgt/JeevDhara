import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/authentication/firebase_auth_service.dart';
import '../../core/authentication/secure_token_store.dart';
import '../../core/errors/app_exception.dart';
import '../../core/network/api_client.dart';
import '../../shared/models/user_profile.dart';

final tokenStoreProvider = Provider<TokenStore>((ref) => SecureTokenStore());

final firebaseAuthServiceProvider = Provider<FirebaseAuthService>((ref) {
  return FirebaseAuthService(store: ref.watch(tokenStoreProvider));
});

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(authService: ref.watch(firebaseAuthServiceProvider));
});

class AuthState {
  final bool initializing;
  final bool busy;
  final FirebaseAuthResult? session;
  final UserProfile? profile;
  final String? error;

  const AuthState({
    this.initializing = true,
    this.busy = false,
    this.session,
    this.profile,
    this.error,
  });

  bool get isAuthenticated => session != null;

  AuthState copyWith({
    bool? initializing,
    bool? busy,
    FirebaseAuthResult? session,
    bool clearSession = false,
    UserProfile? profile,
    bool clearProfile = false,
    String? error,
    bool clearError = false,
  }) {
    return AuthState(
      initializing: initializing ?? this.initializing,
      busy: busy ?? this.busy,
      session: clearSession ? null : (session ?? this.session),
      profile: clearProfile ? null : (profile ?? this.profile),
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class AuthController extends StateNotifier<AuthState> {
  final FirebaseAuthService _auth;
  final ApiClient _api;

  AuthController(this._auth, this._api) : super(const AuthState()) {
    _restore();
  }

  Future<void> _restore() async {
    await _api.loadSavedBaseUrl();
    try {
      final session = await _auth.restoreSession();
      if (session != null) {
        state = state.copyWith(session: session);
        await refreshProfile();
      }
    } catch (e) {
      state = state.copyWith(error: e.toString());
    } finally {
      state = state.copyWith(initializing: false);
    }
  }

  Future<void> refreshProfile() async {
    try {
      final res = await _api.get('/auth/profile');
      final data = res.data as Map<String, dynamic>;
      if (data['success'] == true && data['user'] is Map) {
        state = state.copyWith(
          profile: UserProfile.fromJson(Map<String, dynamic>.from(data['user'] as Map)),
          clearError: true,
        );
      }
    } on AppException catch (e) {
      if (e.type == AppErrorType.unauthorized) {
        await logout();
      } else {
        state = state.copyWith(error: e.message);
      }
    }
  }

  Future<bool> login({required String email, required String password}) async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      final session = await _auth.signInWithEmailPassword(
        email: email,
        password: password,
      );
      state = state.copyWith(session: session);
      await refreshProfile();
      state = state.copyWith(busy: false);
      return true;
    } on AppException catch (e) {
      state = state.copyWith(busy: false, error: e.message);
      return false;
    }
  }

  Future<bool> register({
    required String email,
    required String password,
    required Map<String, dynamic> profilePayload,
  }) async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      final session = await _auth.signUpWithEmailPassword(
        email: email,
        password: password,
      );
      state = state.copyWith(session: session);

      final payload = Map<String, dynamic>.from(profilePayload)
        ..['firebaseUid'] = session.uid
        ..['email'] = email.trim();

      await _api.post('/auth/register', data: payload);
      await refreshProfile();
      state = state.copyWith(busy: false);
      return true;
    } on AppException catch (e) {
      state = state.copyWith(busy: false, error: e.message);
      return false;
    }
  }

  Future<bool> sendPasswordReset(String email) async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      await _auth.sendPasswordResetEmail(email);
      state = state.copyWith(busy: false);
      return true;
    } on AppException catch (e) {
      state = state.copyWith(busy: false, error: e.message);
      return false;
    }
  }

  Future<bool> toggleAvailability() async {
    try {
      final res = await _api.patch('/donors/availability');
      final data = res.data as Map<String, dynamic>;
      if (data['success'] == true) {
        await refreshProfile();
        return true;
      }
      return false;
    } on AppException catch (e) {
      state = state.copyWith(error: e.message);
      return false;
    }
  }

  Future<bool> updateProfile(Map<String, dynamic> updates) async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      final res = await _api.put('/auth/profile', data: updates);
      final data = res.data as Map<String, dynamic>;
      if (data['success'] == true && data['user'] is Map) {
        state = state.copyWith(
          busy: false,
          profile: UserProfile.fromJson(Map<String, dynamic>.from(data['user'] as Map)),
        );
        return true;
      }
      state = state.copyWith(busy: false);
      return false;
    } on AppException catch (e) {
      state = state.copyWith(busy: false, error: e.message);
      return false;
    }
  }

  Future<bool> updateBloodBankInventory(Map<String, int> availableUnits) async {
    state = state.copyWith(busy: true, clearError: true);
    try {
      await _api.put('/auth/bloodbank-inventory', data: {
        'availableUnits': availableUnits,
      });
      await refreshProfile();
      state = state.copyWith(busy: false);
      return true;
    } on AppException catch (e) {
      state = state.copyWith(busy: false, error: e.message);
      return false;
    }
  }

  Future<void> logout() async {
    await _auth.signOut();
    state = const AuthState(initializing: false);
  }
}

final authControllerProvider =
    StateNotifierProvider<AuthController, AuthState>((ref) {
  return AuthController(
    ref.watch(firebaseAuthServiceProvider),
    ref.watch(apiClientProvider),
  );
});
