import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/jeevdhara_theme.dart';
import '../../core/widgets/jeevdhara_loader.dart';
import '../../shared/widgets/editorial_badges.dart';
import '../auth/auth_provider.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _locationCtrl = TextEditingController();
  String _bloodGroup = 'O+';
  bool _isPublicOnMap = true;
  bool _consentToContact = true;
  bool _initialized = false;

  static const _groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _locationCtrl.dispose();
    super.dispose();
  }

  void _syncFromProfile() {
    final user = ref.read(authControllerProvider).profile;
    if (user != null && !_initialized) {
      _nameCtrl.text = user.name;
      _phoneCtrl.text = user.phone;
      _locationCtrl.text = user.location;
      _bloodGroup = user.bloodGroup ?? 'O+';
      _isPublicOnMap = user.isPublicOnMap;
      _consentToContact = user.consentToContact;
      _initialized = true;
    }
  }

  Future<void> _saveProfile() async {
    final user = ref.read(authControllerProvider).profile;
    final payload = <String, dynamic>{
      'name': _nameCtrl.text.trim(),
      'phone': _phoneCtrl.text.trim(),
      'location': _locationCtrl.text.trim(),
      if (user?.role == 'donor') ...{
        'bloodGroup': _bloodGroup,
        'isPublicOnMap': _isPublicOnMap,
        'consentToContact': _consentToContact,
      },
    };
    final ok =
        await ref.read(authControllerProvider.notifier).updateProfile(payload);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ok
              ? 'Profile updated across website and app.'
              : (ref.read(authControllerProvider).error ?? 'Update failed')),
        ),
      );
    }
  }

  Future<void> _showInventoryEditor() async {
    final user = ref.read(authControllerProvider).profile;
    if (user == null) return;
    final controllers = {
      for (final g in _groups)
        g: TextEditingController(text: '${user.availableUnits[g] ?? 0}')
    };

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: JeevDharaColors.surface,
        title: const Text('Update Blood Inventory'),
        content: SizedBox(
          width: double.maxFinite,
          child: GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            childAspectRatio: 2.2,
            children: _groups
                .map(
                  (g) => TextField(
                    controller: controllers[g],
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(labelText: g),
                  ),
                )
                .toList(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              final units = <String, int>{};
              for (final g in _groups) {
                units[g] = int.tryParse(controllers[g]!.text) ?? 0;
              }
              final ok = await ref
                  .read(authControllerProvider.notifier)
                  .updateBloodBankInventory(units);
              if (ctx.mounted) Navigator.of(ctx).pop();
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(ok
                        ? 'Inventory synced with live backend.'
                        : 'Inventory update failed.'),
                  ),
                );
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  Future<void> _showServerSettings() async {
    final api = ref.read(apiClientProvider);
    final ctrl = TextEditingController(text: api.baseUrl);
    String? healthMsg;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: JeevDharaColors.surface,
          title: const Text('LAN Backend Server'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: ctrl,
                decoration: const InputDecoration(labelText: 'API Base URL'),
              ),
              if (healthMsg != null) ...[
                const SizedBox(height: 10),
                Text(healthMsg!, style: const TextStyle(fontSize: 12)),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () async {
                await api.setBaseUrl(ctrl.text);
                try {
                  final h = await api.getHealth();
                  setDialogState(() => healthMsg =
                      'Healthy: ${h['status']} (DB: ${h['database']})');
                } catch (e) {
                  setDialogState(() => healthMsg = e.toString());
                }
              },
              child: const Text('Save & Test'),
            ),
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    final user = authState.profile;
    _syncFromProfile();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile & Settings'),
        actions: [
          IconButton(
            tooltip: 'Server Settings',
            onPressed: _showServerSettings,
            icon: const Icon(Icons.dns_outlined),
          ),
        ],
      ),
      body: user == null
          ? const Center(child: JeevDharaLoader(message: 'Loading profile...'))
          : ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        BloodGroupBadge(
                          bloodGroup: user.bloodGroup ?? user.role.substring(0, 2).toUpperCase(),
                          size: 52,
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                user.displayName,
                                style: const TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                user.email,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: JeevDharaColors.muted,
                                ),
                              ),
                              const SizedBox(height: 6),
                              StatusBadge(status: user.role),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                if (user.role == 'bloodbank' || user.role == 'hospital') ...[
                  const SizedBox(height: 14),
                  OutlinedButton.icon(
                    onPressed: _showInventoryEditor,
                    icon: const Icon(Icons.inventory_2_outlined),
                    label: const Text('UPDATE BLOOD INVENTORY'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: JeevDharaColors.tealBright,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      side: const BorderSide(color: JeevDharaColors.teal),
                    ),
                  ),
                ],

                const SizedBox(height: 20),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'ACCOUNT DETAILS',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.8,
                            color: JeevDharaColors.crimsonBright,
                          ),
                        ),
                        const SizedBox(height: 14),
                        TextField(
                          controller: _nameCtrl,
                          decoration: const InputDecoration(labelText: 'Name'),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _phoneCtrl,
                          keyboardType: TextInputType.phone,
                          decoration: const InputDecoration(labelText: 'Phone'),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _locationCtrl,
                          decoration: const InputDecoration(labelText: 'City / Locality'),
                        ),
                        if (user.role == 'donor') ...[
                          const SizedBox(height: 12),
                          DropdownButtonFormField<String>(
                            initialValue: _groups.contains(_bloodGroup) ? _bloodGroup : 'O+',
                            decoration: const InputDecoration(labelText: 'Blood Group'),
                            items: _groups
                                .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                                .toList(),
                            onChanged: (v) {
                              if (v != null) setState(() => _bloodGroup = v);
                            },
                          ),
                          const SizedBox(height: 10),
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Show approximate zone on map',
                                style: TextStyle(fontSize: 13)),
                            value: _isPublicOnMap,
                            onChanged: (v) => setState(() => _isPublicOnMap = v),
                          ),
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Consent to emergency outreach',
                                style: TextStyle(fontSize: 13)),
                            value: _consentToContact,
                            onChanged: (v) => setState(() => _consentToContact = v),
                          ),
                        ],
                        const SizedBox(height: 14),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: authState.busy ? null : _saveProfile,
                            child: const Text('SAVE PROFILE'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 20),
                OutlinedButton.icon(
                  onPressed: () async {
                    await ref.read(authControllerProvider.notifier).logout();
                  },
                  icon: const Icon(Icons.logout_rounded),
                  label: const Text('SIGN OUT'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: JeevDharaColors.crimsonBright,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    side: BorderSide(
                      color: JeevDharaColors.crimsonBright.withValues(alpha: 0.45),
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
