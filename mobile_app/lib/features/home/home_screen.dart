import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/errors/app_exception.dart';
import '../../core/theme/jeevdhara_theme.dart';
import '../../core/widgets/jeevdhara_loader.dart';
import '../../shared/models/blood_models.dart';
import '../../shared/widgets/editorial_badges.dart';
import '../auth/auth_provider.dart';

class HomeScreen extends ConsumerStatefulWidget {
  final ValueChanged<int> onSwitchTab;

  const HomeScreen({super.key, required this.onSwitchTab});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  bool _loading = true;
  String? _error;
  ImpactStatsModel? _impact;
  List<BloodRequestModel> _myRequests = [];
  List<InstitutionModel> _centres = [];

  @override
  void initState() {
    super.initState();
    _loadDashboard();
  }

  Future<void> _loadDashboard() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final api = ref.read(apiClientProvider);
    try {
      final results = await Future.wait([
        api.get('/donors/impact-stats'),
        api.get('/requests/my-requests'),
        api.get('/donors/live'),
      ]);

      final impactData = results[0].data as Map<String, dynamic>;
      final reqData = results[1].data as Map<String, dynamic>;
      final liveData = results[2].data as Map<String, dynamic>;

      if (!mounted) return;
      setState(() {
        if (impactData['impact'] is Map) {
          _impact = ImpactStatsModel.fromJson(
            Map<String, dynamic>.from(impactData['impact'] as Map),
          );
        }
        _myRequests = ((reqData['requests'] as List?) ?? [])
            .map((e) => BloodRequestModel.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
        _centres = ((liveData['institutions'] as List?) ?? [])
            .map((e) => InstitutionModel.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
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

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    final user = authState.profile;

    return RefreshIndicator(
      color: JeevDharaColors.crimsonBright,
      backgroundColor: JeevDharaColors.surface,
      onRefresh: () async {
        await ref.read(authControllerProvider.notifier).refreshProfile();
        await _loadDashboard();
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          // Editorial Header
          Row(
            children: [
              Image.asset('assets/logo.png', height: 26),
              const SizedBox(width: 10),
              const Text(
                'JEEVDHARA©',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.2,
                ),
              ),
              const Spacer(),
              if (user?.bloodGroup != null)
                BloodGroupBadge(bloodGroup: user!.bloodGroup!, size: 38),
            ],
          ),
          const SizedBox(height: 22),

          const Text(
            'EVERY DROP CARRIES LIFE.',
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: 2.0,
              color: JeevDharaColors.crimsonBright,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            user != null ? 'Welcome, ${user.displayName}' : 'JeevDhara Network',
            style: Theme.of(context).textTheme.displayMedium,
          ),
          const SizedBox(height: 8),
          if (user != null)
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                StatusBadge(status: user.role.toUpperCase()),
                if (user.preliminaryStatus != null)
                  StatusBadge(status: user.preliminaryStatus!),
              ],
            ),

          const SizedBox(height: 22),

          // Donor Availability Toggle Card
          if (user?.role == 'donor') ...[
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: JeevDharaColors.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: user!.isAvailable
                      ? JeevDharaColors.teal.withValues(alpha: 0.6)
                      : JeevDharaColors.borderSubtle,
                ),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user.isAvailable
                              ? 'Available to Donate'
                              : 'Currently Unavailable',
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Synced with the live JeevDhara web & mobile network.',
                          style: TextStyle(fontSize: 12, color: JeevDharaColors.muted),
                        ),
                      ],
                    ),
                  ),
                  Switch(
                    value: user.isAvailable,
                    activeThumbColor: JeevDharaColors.tealBright,
                    onChanged: (_) async {
                      await ref.read(authControllerProvider.notifier).toggleAvailability();
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
          ],

          // Quick Actions
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => widget.onSwitchTab(2),
                  icon: const Icon(Icons.add_circle_outline, size: 18),
                  label: const Text('FIND SUPPORT'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => widget.onSwitchTab(1),
                  icon: const Icon(Icons.location_on_outlined, size: 18),
                  label: const Text('CENTRES'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: JeevDharaColors.ink,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    side: const BorderSide(color: JeevDharaColors.borderStrong),
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 26),

          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Center(child: JeevDharaLoader(message: 'Loading live network...')),
            )
          else if (_error != null)
            ErrorStateCard(message: _error!, onRetry: _loadDashboard)
          else ...[
            if (_impact != null) ...[
              const Text(
                'LIVE PLATFORM IMPACT',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.8,
                  color: JeevDharaColors.muted,
                ),
              ),
              const SizedBox(height: 12),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 1.65,
                children: [
                  _MetricTile('Donors', '${_impact!.registeredDonors}'),
                  _MetricTile('Centres', '${_impact!.participatingCentres}'),
                  _MetricTile('Active Needs', '${_impact!.activeRequests}'),
                  _MetricTile('Fulfilled', '${_impact!.fulfilledRequests}'),
                ],
              ),
              const SizedBox(height: 26),
            ],

            // Active Requests Preview
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'MY RECENT REQUESTS',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.8,
                    color: JeevDharaColors.muted,
                  ),
                ),
                TextButton(
                  onPressed: () => widget.onSwitchTab(2),
                  child: const Text('View All'),
                ),
              ],
            ),
            if (_myRequests.isEmpty)
              const EmptyStateCard(
                icon: Icons.bloodtype_outlined,
                title: 'No requests submitted',
                subtitle: 'Tap Find Support to coordinate an urgent blood requirement.',
              )
            else
              ..._myRequests.take(3).map(
                    (req) => Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      child: ListTile(
                        leading: BloodGroupBadge(bloodGroup: req.bloodGroup, size: 42),
                        title: Text(
                          req.patientName,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          req.hospitalAddress,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        trailing: StatusBadge(status: req.status),
                      ),
                    ),
                  ),

            const SizedBox(height: 20),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'PARTICIPATING CENTRES',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.8,
                    color: JeevDharaColors.muted,
                  ),
                ),
                TextButton(
                  onPressed: () => widget.onSwitchTab(1),
                  child: const Text('Explore Map'),
                ),
              ],
            ),
            if (_centres.isEmpty)
              const EmptyStateCard(
                icon: Icons.local_hospital_outlined,
                title: 'No participating centres found',
                subtitle: 'Check back soon or verify your backend connection.',
              )
            else
              ..._centres.take(3).map(
                    (c) => Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      child: ListTile(
                        leading: const Icon(
                          Icons.verified_user_outlined,
                          color: JeevDharaColors.tealBright,
                        ),
                        title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                        subtitle: Text(c.location),
                        trailing: StatusBadge(
                          status: 'verified',
                          label: c.role == 'bloodbank' ? 'Centre' : 'Hospital',
                        ),
                      ),
                    ),
                  ),
          ],
        ],
      ),
    );
  }
}

class _MetricTile extends StatelessWidget {
  final String label;
  final String value;

  const _MetricTile(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: JeevDharaColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: JeevDharaColors.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label.toUpperCase(),
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.2,
              color: JeevDharaColors.crimsonBright,
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w600,
              color: JeevDharaColors.ink,
            ),
          ),
        ],
      ),
    );
  }
}
