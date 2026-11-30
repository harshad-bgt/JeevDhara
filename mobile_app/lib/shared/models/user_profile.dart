class UserProfile {
  final String id;
  final String firebaseUid;
  final String email;
  final String role;
  final String name;
  final String phone;
  final String location;
  final String? bloodGroup;
  final bool isAvailable;
  final bool isPublicOnMap;
  final bool consentToContact;
  final String? preliminaryStatus;
  final String? hospitalName;
  final String? bloodBankName;
  final String? licenseNumber;
  final String? operatingHours;
  final Map<String, int> availableUnits;
  final DateTime? updatedAt;

  const UserProfile({
    required this.id,
    required this.firebaseUid,
    required this.email,
    required this.role,
    required this.name,
    required this.phone,
    required this.location,
    this.bloodGroup,
    this.isAvailable = true,
    this.isPublicOnMap = true,
    this.consentToContact = true,
    this.preliminaryStatus,
    this.hospitalName,
    this.bloodBankName,
    this.licenseNumber,
    this.operatingHours,
    this.availableUnits = const {},
    this.updatedAt,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final rawUnits = json['availableUnits'];
    final parsedUnits = <String, int>{};
    if (rawUnits is Map) {
      for (final entry in rawUnits.entries) {
        parsedUnits[entry.key.toString()] = (entry.value as num?)?.toInt() ?? 0;
      }
    }

    return UserProfile(
      id: (json['_id'] ?? '').toString(),
      firebaseUid: (json['firebaseUid'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      role: (json['role'] ?? 'donor').toString(),
      name: (json['name'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      bloodGroup: json['bloodGroup']?.toString(),
      isAvailable: json['isAvailable'] as bool? ?? false,
      isPublicOnMap: json['isPublicOnMap'] as bool? ?? true,
      consentToContact: json['consentToContact'] as bool? ?? true,
      preliminaryStatus: json['preliminaryStatus']?.toString(),
      hospitalName: json['hospitalName']?.toString(),
      bloodBankName: json['bloodBankName']?.toString(),
      licenseNumber: json['licenseNumber']?.toString(),
      operatingHours: json['operatingHours']?.toString(),
      availableUnits: parsedUnits,
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'].toString())
          : null,
    );
  }

  String get displayName {
    if (role == 'hospital' && hospitalName != null && hospitalName!.isNotEmpty) {
      return hospitalName!;
    }
    if (role == 'bloodbank' && bloodBankName != null && bloodBankName!.isNotEmpty) {
      return bloodBankName!;
    }
    return name;
  }
}
