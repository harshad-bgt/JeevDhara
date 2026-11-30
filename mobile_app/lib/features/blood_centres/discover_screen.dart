import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/errors/app_exception.dart';
import '../../core/theme/jeevdhara_theme.dart';
import '../../core/widgets/jeevdhara_loader.dart';
import '../../shared/models/blood_models.dart';
import '../../shared/widgets/editorial_badges.dart';
import '../auth/auth_provider.dart';

class _MapCluster {
  final LatLng center;
  final List<LiveDonorMarkerModel> donors;
  final List<InstitutionModel> institutions;

  const _MapCluster({
    required this.center,
    required this.donors,
    required this.institutions,
  });

  int get totalCount => donors.length + institutions.length;
  bool get isInstitutionHeavy => institutions.length >= donors.length;
}

class DiscoverCentresScreen extends ConsumerStatefulWidget {
  const DiscoverCentresScreen({super.key});

  @override
  ConsumerState<DiscoverCentresScreen> createState() =>
      _DiscoverCentresScreenState();
}

class _DiscoverCentresScreenState extends ConsumerState<DiscoverCentresScreen> {
  final MapController _mapController = MapController();

  bool _loading = true;
  String? _error;
  bool _tileError = false;
  bool _isFullscreen = false;

  List<InstitutionModel> _institutions = [];
  List<LiveDonorMarkerModel> _donors = [];
  String _search = '';
  String _bloodFilter = 'ALL';
  String _layerFilter = 'all'; // 'all' | 'donors' | 'hospitals' | 'bloodbanks'
  double _currentZoom = 5.5;

  static const _filters = ['ALL', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  static const _defaultCenter = LatLng(20.5937, 78.9629);

  @override
  void initState() {
    super.initState();
    _loadLiveNetwork();
  }

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _loadLiveNetwork() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ref.read(apiClientProvider).get('/donors/live');
      final data = res.data as Map<String, dynamic>;
      final insts = ((data['institutions'] as List?) ?? [])
          .map((e) => InstitutionModel.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();
      final donors = ((data['donors'] as List?) ?? [])
          .map((e) =>
              LiveDonorMarkerModel.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();

      if (!mounted) return;
      setState(() {
        _institutions = insts;
        _donors = donors;
        _loading = false;
      });
    } on AppException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  List<InstitutionModel> get _filteredInstitutions {
    if (_layerFilter == 'donors') return const [];
    final q = _search.trim().toLowerCase();
    return _institutions.where((inst) {
      if (_layerFilter == 'hospitals' && inst.role != 'hospital') return false;
      if (_layerFilter == 'bloodbanks' && inst.role != 'bloodbank') return false;
      final matchesText = q.isEmpty ||
          inst.name.toLowerCase().contains(q) ||
          inst.location.toLowerCase().contains(q);
      final matchesBlood = _bloodFilter == 'ALL' ||
          (inst.availableUnits[_bloodFilter] ?? 0) > 0;
      return matchesText && matchesBlood;
    }).toList();
  }

  List<LiveDonorMarkerModel> get _filteredDonors {
    if (_layerFilter == 'hospitals' || _layerFilter == 'bloodbanks') return const [];
    final q = _search.trim().toLowerCase();
    return _donors.where((d) {
      if (_layerFilter == 'donors' && !d.isAvailable) return false;
      final matchesText = q.isEmpty ||
          d.approximateLocation.toLowerCase().contains(q);
      final matchesBlood = _bloodFilter == 'ALL' || d.bloodGroup == _bloodFilter;
      return matchesText && matchesBlood;
    }).toList();
  }

  /// Zoom-aware spatial grid clustering so nearby markers group cleanly and expand on zoom.
  List<_MapCluster> _buildClusters(
    List<LiveDonorMarkerModel> donors,
    List<InstitutionModel> insts,
    double zoom,
  ) {
    if (zoom >= 12.5) {
      return [
        ...donors
            .where((d) => d.lat != null && d.lng != null)
            .map((d) => _MapCluster(
                  center: LatLng(d.lat!, d.lng!),
                  donors: [d],
                  institutions: const [],
                )),
        ...insts
            .where((i) => i.lat != null && i.lng != null)
            .map((i) => _MapCluster(
                  center: LatLng(i.lat!, i.lng!),
                  donors: const [],
                  institutions: [i],
                )),
      ];
    }

    final cellDeg = zoom < 6
        ? 3.0
        : zoom < 8
            ? 1.2
            : zoom < 10
                ? 0.45
                : 0.14;

    final buckets = <String, List<dynamic>>{};
    for (final d in donors) {
      if (d.lat == null || d.lng == null) continue;
      final key = '${(d.lat! / cellDeg).floor()}_${(d.lng! / cellDeg).floor()}';
      buckets.putIfAbsent(key, () => []).add(d);
    }
    for (final i in insts) {
      if (i.lat == null || i.lng == null) continue;
      final key = '${(i.lat! / cellDeg).floor()}_${(i.lng! / cellDeg).floor()}';
      buckets.putIfAbsent(key, () => []).add(i);
    }

    final clusters = <_MapCluster>[];
    for (final entries in buckets.values) {
      double sumLat = 0;
      double sumLng = 0;
      final cDonors = <LiveDonorMarkerModel>[];
      final cInsts = <InstitutionModel>[];
      for (final item in entries) {
        if (item is LiveDonorMarkerModel) {
          cDonors.add(item);
          sumLat += item.lat!;
          sumLng += item.lng!;
        } else if (item is InstitutionModel) {
          cInsts.add(item);
          sumLat += item.lat!;
          sumLng += item.lng!;
        }
      }
      clusters.add(_MapCluster(
        center: LatLng(sumLat / entries.length, sumLng / entries.length),
        donors: cDonors,
        institutions: cInsts,
      ));
    }
    return clusters;
  }

  void _showDonorSheet(LiveDonorMarkerModel donor) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: JeevDharaColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                BloodGroupBadge(bloodGroup: donor.bloodGroup, size: 46),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        donor.maskedName,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      StatusBadge(
                        status: donor.isAvailable ? 'available' : 'unavailable',
                        label: donor.isAvailable ? 'Available' : 'Unavailable',
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Text(
              'Approximate Zone: ${donor.approximateLocation}',
              style: const TextStyle(color: JeevDharaColors.muted, fontSize: 13),
            ),
            const SizedBox(height: 8),
            const Text(
              'Donor phone numbers and exact addresses are protected. Submit a blood request to coordinate safely.',
              style: TextStyle(color: JeevDharaColors.subtle, fontSize: 11),
            ),
          ],
        ),
      ),
    );
  }

  void _showCentreSheet(InstitutionModel inst) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: JeevDharaColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            StatusBadge(
              status: 'verified',
              label: inst.role == 'bloodbank' ? 'Blood Bank' : 'Hospital',
            ),
            const SizedBox(height: 10),
            Text(
              inst.name,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(
              inst.location,
              style: const TextStyle(color: JeevDharaColors.muted, fontSize: 13),
            ),
            if (inst.availableUnits.isNotEmpty) ...[
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: inst.availableUnits.entries
                    .where((e) => e.value > 0)
                    .map(
                      (e) => Chip(
                        backgroundColor: JeevDharaColors.charcoal,
                        label: Text('${e.key}: ${e.value} units'),
                      ),
                    )
                    .toList(),
              ),
            ],
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () => _openDirections(inst),
                icon: const Icon(Icons.directions, size: 18),
                label: const Text('OPEN DIRECTIONS'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: JeevDharaColors.teal,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openDirections(InstitutionModel inst) async {
    final uri = (inst.lat != null && inst.lng != null)
        ? Uri.parse(
            'https://www.google.com/maps/search/?api=1&query=${inst.lat},${inst.lng}')
        : Uri.parse(
            'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${inst.name} ${inst.location}')}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  void _resetMap() {
    setState(() {
      _search = '';
      _bloodFilter = 'ALL';
      _layerFilter = 'all';
      _currentZoom = 5.5;
    });
    _mapController.move(_defaultCenter, 5.5);
  }

  Widget _buildMapWidget({required double height}) {
    final insts = _filteredInstitutions;
    final donors = _filteredDonors;
    final clusters = _buildClusters(donors, insts, _currentZoom);

    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: SizedBox(
        height: height,
        child: Stack(
          children: [
            FlutterMap(
              mapController: _mapController,
              options: MapOptions(
                initialCenter: _defaultCenter,
                initialZoom: _currentZoom,
                onPositionChanged: (pos, _) {
                  if ((pos.zoom - _currentZoom).abs() > 0.35) {
                    setState(() => _currentZoom = pos.zoom);
                  }
                },
              ),
              children: [
                // Free watermark-free dark raster tile provider (Esri Dark Gray Canvas)
                TileLayer(
                  urlTemplate:
                      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
                  userAgentPackageName: 'com.jeevdhara.jeevdhara',
                  errorTileCallback: (_, _, _) {
                    if (!_tileError && mounted) {
                      setState(() => _tileError = true);
                    }
                  },
                ),
                MarkerLayer(
                  markers: clusters.map((cluster) {
                    if (cluster.totalCount > 1) {
                      final accent = cluster.isInstitutionHeavy
                          ? JeevDharaColors.tealBright
                          : const Color(0xFFE32636);
                      return Marker(
                        point: cluster.center,
                        width: 40,
                        height: 40,
                        child: GestureDetector(
                          onTap: () {
                            final nextZoom = (_currentZoom + 2.5).clamp(4.0, 15.0);
                            setState(() => _currentZoom = nextZoom);
                            _mapController.move(cluster.center, nextZoom);
                          },
                          child: Container(
                            decoration: BoxDecoration(
                              color: const Color(0xFF111114),
                              shape: BoxShape.circle,
                              border: Border.all(color: accent, width: 2),
                              boxShadow: [
                                BoxShadow(
                                  color: accent.withValues(alpha: 0.35),
                                  blurRadius: 10,
                                ),
                              ],
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              '${cluster.totalCount}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ),
                      );
                    }

                    if (cluster.donors.isNotEmpty) {
                      final donor = cluster.donors.first;
                      return Marker(
                        point: cluster.center,
                        width: 34,
                        height: 34,
                        child: GestureDetector(
                          onTap: () => _showDonorSheet(donor),
                          child: Container(
                            decoration: BoxDecoration(
                              color: donor.isAvailable
                                  ? const Color(0xFFE32636)
                                  : const Color(0xFF27272A),
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: donor.isAvailable
                                    ? const Color(0xFFFF6B78)
                                    : JeevDharaColors.subtle,
                                width: 1.5,
                              ),
                              boxShadow: donor.isAvailable
                                  ? [
                                      BoxShadow(
                                        color: const Color(0xFFE32636)
                                            .withValues(alpha: 0.5),
                                        blurRadius: 10,
                                      ),
                                    ]
                                  : null,
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              donor.bloodGroup,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ),
                      );
                    }

                    final inst = cluster.institutions.first;
                    final isHospital = inst.role == 'hospital';
                    return Marker(
                      point: cluster.center,
                      width: 32,
                      height: 32,
                      child: GestureDetector(
                        onTap: () => _showCentreSheet(inst),
                        child: Container(
                          decoration: BoxDecoration(
                            color: isHospital
                                ? const Color(0xFF20B8A5)
                                : const Color(0xFF26B879),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: Colors.white, width: 1.5),
                          ),
                          child: Icon(
                            isHospital ? Icons.local_hospital : Icons.water_drop,
                            color: JeevDharaColors.obsidian,
                            size: 16,
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ],
            ),

            // Floating Layer Selector (Top-Left)
            Positioned(
              top: 10,
              left: 10,
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: const Color(0xE6121215),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFF303030)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _LayerOption(
                      label: 'Show All',
                      dot: Colors.white,
                      selected: _layerFilter == 'all',
                      onTap: () => setState(() => _layerFilter = 'all'),
                    ),
                    _LayerOption(
                      label: 'Available Donors',
                      dot: const Color(0xFFE32636),
                      selected: _layerFilter == 'donors',
                      onTap: () => setState(() => _layerFilter = 'donors'),
                    ),
                    _LayerOption(
                      label: 'Hospitals',
                      dot: const Color(0xFF20B8A5),
                      selected: _layerFilter == 'hospitals',
                      onTap: () => setState(() => _layerFilter = 'hospitals'),
                    ),
                    _LayerOption(
                      label: 'Blood Banks',
                      dot: const Color(0xFF26B879),
                      selected: _layerFilter == 'bloodbanks',
                      onTap: () => setState(() => _layerFilter = 'bloodbanks'),
                    ),
                  ],
                ),
              ),
            ),

            // Map Controls (Top-Right)
            Positioned(
              top: 10,
              right: 10,
              child: Column(
                children: [
                  _MapControlBtn(
                    icon: Icons.add,
                    onTap: () {
                      final next = (_currentZoom + 1.5).clamp(3.0, 17.0);
                      setState(() => _currentZoom = next);
                      _mapController.move(_mapController.camera.center, next);
                    },
                  ),
                  const SizedBox(height: 6),
                  _MapControlBtn(
                    icon: Icons.remove,
                    onTap: () {
                      final next = (_currentZoom - 1.5).clamp(3.0, 17.0);
                      setState(() => _currentZoom = next);
                      _mapController.move(_mapController.camera.center, next);
                    },
                  ),
                  const SizedBox(height: 6),
                  _MapControlBtn(
                    icon: Icons.refresh,
                    onTap: _resetMap,
                  ),
                  const SizedBox(height: 6),
                  _MapControlBtn(
                    icon: _isFullscreen ? Icons.fullscreen_exit : Icons.fullscreen,
                    onTap: () => setState(() => _isFullscreen = !_isFullscreen),
                  ),
                ],
              ),
            ),

            if (_tileError)
              Positioned(
                bottom: 10,
                left: 10,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: JeevDharaColors.surface,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: JeevDharaColors.crimsonBright),
                  ),
                  child: const Text(
                    'Map tiles are temporarily unavailable.',
                    style: TextStyle(fontSize: 11, color: Color(0xFFFCA5A5)),
                  ),
                ),
              ),

            // Attribution (Bottom-Right)
            const Positioned(
              bottom: 6,
              right: 8,
              child: Text(
                '© OpenStreetMap contributors © Esri',
                style: TextStyle(fontSize: 9, color: JeevDharaColors.muted),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filteredInstitutions;

    if (_isFullscreen) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('Live Network Map'),
          leading: IconButton(
            icon: const Icon(Icons.close),
            onPressed: () => setState(() => _isFullscreen = false),
          ),
        ),
        body: Padding(
          padding: const EdgeInsets.all(12),
          child: _buildMapWidget(height: double.infinity),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Find Blood Support'),
        actions: [
          IconButton(
            onPressed: _loadLiveNetwork,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: JeevDharaLoader(message: 'Loading blood centres...'))
          : _error != null
              ? Padding(
                  padding: const EdgeInsets.all(20),
                  child: Center(
                    child: ErrorStateCard(message: _error!, onRetry: _loadLiveNetwork),
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
                  children: [
                    TextField(
                      onChanged: (v) => setState(() => _search = v),
                      decoration: const InputDecoration(
                        hintText: 'Search blood centre, hospital, or city...',
                        prefixIcon: Icon(Icons.search),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      height: 36,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _filters.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 8),
                        itemBuilder: (_, idx) {
                          final bg = _filters[idx];
                          final selected = _bloodFilter == bg;
                          return ChoiceChip(
                            label: Text(bg),
                            selected: selected,
                            selectedColor: const Color(0xFFE32636),
                            backgroundColor: JeevDharaColors.surface,
                            labelStyle: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: selected ? Colors.white : JeevDharaColors.muted,
                            ),
                            onSelected: (_) => setState(() => _bloodFilter = bg),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 14),
                    _buildMapWidget(height: 300),
                    const SizedBox(height: 18),
                    if (filtered.isEmpty && _filteredDonors.isEmpty)
                      const EmptyStateCard(
                        icon: Icons.location_off_outlined,
                        title: 'No locations found for this filter.',
                        subtitle: 'Try clearing your search or selecting Show All.',
                      )
                    else
                      ...filtered.map(
                        (inst) => Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(18),
                            onTap: () {
                              if (inst.lat != null && inst.lng != null) {
                                setState(() => _currentZoom = 13.5);
                                _mapController.move(LatLng(inst.lat!, inst.lng!), 13.5);
                              }
                              _showCentreSheet(inst);
                            },
                            child: Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          inst.name,
                                          style: const TextStyle(
                                            fontSize: 15,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                      StatusBadge(
                                        status: 'verified',
                                        label: inst.role == 'bloodbank'
                                            ? 'Blood Bank'
                                            : 'Hospital',
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    inst.location,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: JeevDharaColors.muted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
    );
  }
}

class _LayerOption extends StatelessWidget {
  final String label;
  final Color dot;
  final bool selected;
  final VoidCallback onTap;

  const _LayerOption({
    required this.label,
    required this.dot,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: selected ? Colors.white.withValues(alpha: 0.14) : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 7,
              height: 7,
              decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w600,
                color: selected ? Colors.white : JeevDharaColors.muted,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MapControlBtn extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;

  const _MapControlBtn({required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xE6121215),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: const BorderSide(color: Color(0xFF303030)),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: SizedBox(
          width: 34,
          height: 34,
          child: Icon(icon, size: 18, color: Colors.white),
        ),
      ),
    );
  }
}
