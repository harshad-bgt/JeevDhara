import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeevdhara/core/authentication/firebase_auth_service.dart';
import 'package:jeevdhara/core/errors/app_exception.dart';
import 'package:jeevdhara/core/network/api_client.dart';
import 'package:jeevdhara/core/widgets/jeevdhara_loader.dart';
import 'package:jeevdhara/shared/models/blood_models.dart';
import 'package:jeevdhara/shared/models/user_profile.dart';

class _InMemoryTokenStore implements TokenStore {
  FirebaseAuthResult? _session;

  @override
  Future<void> clearSession() async => _session = null;

  @override
  Future<FirebaseAuthResult?> readSession() async => _session;

  @override
  Future<void> saveSession(FirebaseAuthResult session) async =>
      _session = session;
}

void main() {
  group('Models parsing', () {
    test('UserProfile parses donor, hospital, and bloodbank display names', () {
      final donor = UserProfile.fromJson({
        '_id': 'u1',
        'firebaseUid': 'fb1',
        'email': 'donor@example.com',
        'role': 'donor',
        'name': 'Ravi Kumar',
        'phone': '9876543210',
        'location': 'Chennai',
        'bloodGroup': 'O+',
        'isAvailable': true,
      });
      expect(donor.displayName, 'Ravi Kumar');
      expect(donor.bloodGroup, 'O+');

      final centre = UserProfile.fromJson({
        '_id': 'u2',
        'firebaseUid': 'fb2',
        'email': 'bb@example.com',
        'role': 'bloodbank',
        'name': 'Staff',
        'bloodBankName': 'Metro Blood Centre',
        'phone': '9876543211',
        'location': 'Chennai',
        'availableUnits': {'O+': 12, 'A+': 4},
      });
      expect(centre.displayName, 'Metro Blood Centre');
      expect(centre.availableUnits['O+'], 12);
    });

    test('Blood models parse API JSON structures accurately', () {
      final req = BloodRequestModel.fromJson({
        '_id': 'r1',
        'patientName': 'Patient A',
        'bloodGroup': 'B+',
        'unitsRequired': 2,
        'hospitalAddress': 'Apollo Chennai',
        'urgency': 'Critical',
        'status': 'pending',
      });
      expect(req.unitsRequired, 2);
      expect(req.urgency, 'Critical');

      final inst = InstitutionModel.fromJson({
        '_id': 'i1',
        'role': 'hospital',
        'hospitalName': 'City Care',
        'location': 'Chennai',
        'coordinates': {'lat': 13.05, 'lng': 80.25},
        'availableUnits': {'A+': 5},
      });
      expect(inst.name, 'City Care');
      expect(inst.lat, 13.05);
      expect(inst.availableUnits['A+'], 5);

      final impact = ImpactStatsModel.fromJson({
        'registeredDonors': 345,
        'participatingCentres': 30,
        'activeRequests': 9,
        'fulfilledRequests': 1,
      });
      expect(impact.registeredDonors, 345);
      expect(impact.participatingCentres, 30);
    });
  });

  group('Auth & Network Error Handling', () {
    test('TokenStore saves, restores, and clears session', () async {
      final store = _InMemoryTokenStore();
      final auth = FirebaseAuthService(store: store);

      expect(await auth.restoreSession(), isNull);

      await store.saveSession(
        FirebaseAuthResult(
          idToken: 'valid_id_token_1234567890',
          refreshToken: 'refresh_123',
          uid: 'uid_1',
          email: 'user@example.com',
          expiresAt: DateTime.now().toUtc().add(const Duration(hours: 1)),
        ),
      );

      final restored = await auth.restoreSession();
      expect(restored, isNotNull);
      expect(restored!.uid, 'uid_1');
      expect(await auth.getValidIdToken(), 'valid_id_token_1234567890');

      await auth.signOut();
      expect(await auth.restoreSession(), isNull);
    });

    test('ApiClient maps connection errors and timeouts clearly', () {
      final client = ApiClient(
        authService: FirebaseAuthService(store: _InMemoryTokenStore()),
      );

      final timeoutErr = client.mapDioError(
        DioException(
          requestOptions: RequestOptions(path: '/health'),
          type: DioExceptionType.connectionTimeout,
        ),
      );
      expect(timeoutErr.type, AppErrorType.timeout);
      expect(timeoutErr.message, contains('Wi-Fi'));

      final connErr = client.mapDioError(
        DioException(
          requestOptions: RequestOptions(path: '/health'),
          type: DioExceptionType.connectionError,
        ),
      );
      expect(connErr.type, AppErrorType.backendUnavailable);
      expect(connErr.message, contains('0.0.0.0:8000'));
    });
  });

  group('JeevDharaLoader Widget', () {
    testWidgets('renders signature loader with message and progress',
        (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Center(
              child: JeevDharaLoader(
                message: 'Finding blood support...',
                progress: 0.5,
              ),
            ),
          ),
        ),
      );

      expect(find.text('FINDING BLOOD SUPPORT...'), findsOneWidget);
      expect(find.text('50%'), findsOneWidget);
    });
  });
}
