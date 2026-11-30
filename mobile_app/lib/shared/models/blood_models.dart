class RequestResponseSummary {
  final int contacted;
  final int accepted;
  final int declined;
  final int pending;

  const RequestResponseSummary({
    this.contacted = 0,
    this.accepted = 0,
    this.declined = 0,
    this.pending = 0,
  });

  factory RequestResponseSummary.fromJson(Map<String, dynamic> json) {
    return RequestResponseSummary(
      contacted: (json['contacted'] as num?)?.toInt() ?? 0,
      accepted: (json['accepted'] as num?)?.toInt() ?? 0,
      declined: (json['declined'] as num?)?.toInt() ?? 0,
      pending: (json['pending'] as num?)?.toInt() ?? 0,
    );
  }
}

class BloodRequestModel {
  final String id;
  final String patientName;
  final String bloodGroup;
  final int unitsRequired;
  final String hospitalAddress;
  final String urgency;
  final String status;
  final RequestResponseSummary responseSummary;
  final DateTime? createdAt;

  const BloodRequestModel({
    required this.id,
    required this.patientName,
    required this.bloodGroup,
    required this.unitsRequired,
    required this.hospitalAddress,
    required this.urgency,
    required this.status,
    this.responseSummary = const RequestResponseSummary(),
    this.createdAt,
  });

  factory BloodRequestModel.fromJson(Map<String, dynamic> json) {
    final summaryRaw = json['responseSummary'];
    return BloodRequestModel(
      id: (json['_id'] ?? '').toString(),
      patientName: (json['patientName'] ?? 'Patient Request').toString(),
      bloodGroup: (json['bloodGroup'] ?? '').toString(),
      unitsRequired: (json['unitsRequired'] as num?)?.toInt() ?? 1,
      hospitalAddress: (json['hospitalAddress'] ?? '').toString(),
      urgency: (json['urgency'] ?? 'Urgent').toString(),
      status: (json['status'] ?? 'pending').toString(),
      responseSummary: summaryRaw is Map
          ? RequestResponseSummary.fromJson(Map<String, dynamic>.from(summaryRaw))
          : const RequestResponseSummary(),
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
    );
  }
}

class LiveDonorMarkerModel {
  final String id;
  final String maskedName;
  final String bloodGroup;
  final String approximateLocation;
  final double? lat;
  final double? lng;
  final bool isAvailable;

  const LiveDonorMarkerModel({
    required this.id,
    required this.maskedName,
    required this.bloodGroup,
    required this.approximateLocation,
    this.lat,
    this.lng,
    this.isAvailable = true,
  });

  factory LiveDonorMarkerModel.fromJson(Map<String, dynamic> json) {
    final coords = json['coordinates'];
    double? parsedLat;
    double? parsedLng;
    if (coords is Map) {
      parsedLat = (coords['lat'] as num?)?.toDouble();
      parsedLng = (coords['lng'] as num?)?.toDouble();
    }
    return LiveDonorMarkerModel(
      id: (json['_id'] ?? '').toString(),
      maskedName: (json['name'] ?? 'Verified Donor').toString(),
      bloodGroup: (json['bloodGroup'] ?? 'O+').toString(),
      approximateLocation: (json['location'] ?? 'Approximate Zone').toString(),
      lat: parsedLat,
      lng: parsedLng,
      isAvailable: json['isAvailable'] as bool? ?? true,
    );
  }
}

class InstitutionModel {
  final String id;
  final String name;
  final String role;
  final String location;
  final double? lat;
  final double? lng;
  final Map<String, int> availableUnits;
  final DateTime? updatedAt;

  const InstitutionModel({
    required this.id,
    required this.name,
    required this.role,
    required this.location,
    this.lat,
    this.lng,
    this.availableUnits = const {},
    this.updatedAt,
  });

  factory InstitutionModel.fromJson(Map<String, dynamic> json) {
    final coords = json['coordinates'];
    double? parsedLat;
    double? parsedLng;
    if (coords is Map) {
      parsedLat = (coords['lat'] as num?)?.toDouble();
      parsedLng = (coords['lng'] as num?)?.toDouble();
    }

    final rawUnits = json['availableUnits'];
    final units = <String, int>{};
    if (rawUnits is Map) {
      for (final e in rawUnits.entries) {
        units[e.key.toString()] = (e.value as num?)?.toInt() ?? 0;
      }
    }

    final displayName =
        (json['bloodBankName'] ?? json['hospitalName'] ?? json['name'] ?? 'Centre')
            .toString();

    return InstitutionModel(
      id: (json['_id'] ?? '').toString(),
      name: displayName,
      role: (json['role'] ?? 'bloodbank').toString(),
      location: (json['location'] ?? 'Verified Zone').toString(),
      lat: parsedLat,
      lng: parsedLng,
      availableUnits: units,
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'].toString())
          : null,
    );
  }
}

class ImpactStatsModel {
  final int registeredDonors;
  final int participatingCentres;
  final int activeRequests;
  final int fulfilledRequests;

  const ImpactStatsModel({
    required this.registeredDonors,
    required this.participatingCentres,
    required this.activeRequests,
    required this.fulfilledRequests,
  });

  factory ImpactStatsModel.fromJson(Map<String, dynamic> json) {
    return ImpactStatsModel(
      registeredDonors: (json['registeredDonors'] as num?)?.toInt() ?? 0,
      participatingCentres: (json['participatingCentres'] as num?)?.toInt() ?? 0,
      activeRequests: (json['activeRequests'] as num?)?.toInt() ?? 0,
      fulfilledRequests: (json['fulfilledRequests'] as num?)?.toInt() ?? 0,
    );
  }
}

class NotificationItemModel {
  final String id;
  final String? requestId;
  final String type;
  final String title;
  final String message;
  final String? bloodGroup;
  final int? unitsRequired;
  final String? hospitalAddress;
  final String? urgency;
  final String responseStatus;
  final bool isExpired;
  final double? distanceKm;
  final DateTime? createdAt;

  const NotificationItemModel({
    required this.id,
    this.requestId,
    this.type = 'emergency_request',
    required this.title,
    required this.message,
    this.bloodGroup,
    this.unitsRequired,
    this.hospitalAddress,
    this.urgency,
    this.responseStatus = 'pending',
    this.isExpired = false,
    this.distanceKm,
    this.createdAt,
  });

  bool get isPending => responseStatus.toLowerCase() == 'pending';
  bool get isAccepted => responseStatus.toLowerCase() == 'accepted';
  bool get canRespond => type == 'emergency_request' && isPending && !isExpired;

  factory NotificationItemModel.fromJson(Map<String, dynamic> json) {
    return NotificationItemModel(
      id: (json['_id'] ?? '').toString(),
      requestId: json['requestId']?.toString(),
      type: (json['type'] ?? 'emergency_request').toString(),
      title: (json['title'] ?? 'Emergency Blood Request').toString(),
      message: (json['message'] ?? '').toString(),
      bloodGroup: json['bloodGroup']?.toString(),
      unitsRequired: (json['unitsRequired'] as num?)?.toInt(),
      hospitalAddress: json['hospitalAddress']?.toString(),
      urgency: json['urgency']?.toString(),
      responseStatus:
          (json['responseStatus']?.toString().trim().isNotEmpty ?? false)
              ? json['responseStatus'].toString()
              : 'pending',
      isExpired: json['isExpired'] as bool? ?? false,
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
    );
  }

  NotificationItemModel copyWith({String? responseStatus}) {
    return NotificationItemModel(
      id: id,
      requestId: requestId,
      type: type,
      title: title,
      message: message,
      bloodGroup: bloodGroup,
      unitsRequired: unitsRequired,
      hospitalAddress: hospitalAddress,
      urgency: urgency,
      responseStatus: responseStatus ?? this.responseStatus,
      isExpired: isExpired,
      distanceKm: distanceKm,
      createdAt: createdAt,
    );
  }
}

class SharedDonorContactModel {
  final String donorId;
  final String name;
  final String? phone;
  final String? bloodGroup;
  final String approximateLocation;

  const SharedDonorContactModel({
    required this.donorId,
    required this.name,
    this.phone,
    this.bloodGroup,
    required this.approximateLocation,
  });

  factory SharedDonorContactModel.fromJson(Map<String, dynamic> json) {
    return SharedDonorContactModel(
      donorId: (json['donorId'] ?? '').toString(),
      name: (json['name'] ?? 'Voluntary Donor').toString(),
      phone: json['phone']?.toString(),
      bloodGroup: json['bloodGroup']?.toString(),
      approximateLocation:
          (json['approximateLocation'] ?? 'Verified Zone').toString(),
    );
  }
}

class SharedRequesterContactModel {
  final String name;
  final String? phone;
  final String? organization;
  final String location;

  const SharedRequesterContactModel({
    required this.name,
    this.phone,
    this.organization,
    required this.location,
  });

  factory SharedRequesterContactModel.fromJson(Map<String, dynamic> json) {
    return SharedRequesterContactModel(
      name: (json['name'] ?? 'Authorized Requester').toString(),
      phone: json['phone']?.toString(),
      organization: json['organization']?.toString(),
      location: (json['location'] ?? 'Hospital Location').toString(),
    );
  }
}

class SharedContactsModel {
  final String requestId;
  final String viewerRole;
  final List<SharedDonorContactModel> acceptedDonors;
  final SharedRequesterContactModel? requesterContact;

  const SharedContactsModel({
    required this.requestId,
    required this.viewerRole,
    this.acceptedDonors = const [],
    this.requesterContact,
  });

  factory SharedContactsModel.fromJson(Map<String, dynamic> json) {
    final donorsRaw = (json['acceptedDonors'] as List?) ?? [];
    final reqRaw = json['requesterContact'];
    return SharedContactsModel(
      requestId: (json['requestId'] ?? '').toString(),
      viewerRole: (json['viewerRole'] ?? 'donor').toString(),
      acceptedDonors: donorsRaw
          .map((e) =>
              SharedDonorContactModel.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      requesterContact: reqRaw is Map
          ? SharedRequesterContactModel.fromJson(Map<String, dynamic>.from(reqRaw))
          : null,
    );
  }
}
