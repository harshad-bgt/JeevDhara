import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/errors/app_exception.dart';
import '../../core/theme/jeevdhara_theme.dart';
import '../../core/widgets/jeevdhara_loader.dart';
import '../../shared/models/blood_models.dart';
import '../../shared/widgets/editorial_badges.dart';
import '../auth/auth_provider.dart';

class RequestsScreen extends ConsumerStatefulWidget {
  const RequestsScreen({super.key});

  @override
  ConsumerState<RequestsScreen> createState() => _RequestsScreenState();
}

class _RequestsScreenState extends ConsumerState<RequestsScreen> {
  final _formKey = GlobalKey<FormState>();
  final _patientCtrl = TextEditingController();
  final _hospitalCtrl = TextEditingController();
  String _bloodGroup = 'O-';
  int _units = 1;
  String _urgency = 'Urgent';

  bool _loading = true;
  bool _submitting = false;
  String? _error;
  List<BloodRequestModel> _requests = [];

  // In-memory only: accepted donor contacts keyed by requestId
  final Map<String, List<SharedDonorContactModel>> _acceptedContacts = {};
  String? _loadingContactsFor;

  static const _groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  static const _urgencies = ['Critical', 'Urgent', 'Normal'];

  @override
  void initState() {
    super.initState();
    _loadRequests();
  }

  @override
  void dispose() {
    _patientCtrl.dispose();
    _hospitalCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadRequests() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ref.read(apiClientProvider).get('/requests/my-requests');
      final data = res.data as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _requests = ((data['requests'] as List?) ?? [])
            .map((e) => BloodRequestModel.fromJson(Map<String, dynamic>.from(e as Map)))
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

  Future<void> _loadAcceptedContacts(String requestId) async {
    setState(() => _loadingContactsFor = requestId);
    try {
      final res = await ref
          .read(apiClientProvider)
          .get('/requests/$requestId/shared-contacts');
      final model = SharedContactsModel.fromJson(
          Map<String, dynamic>.from(res.data as Map));
      if (!mounted) return;
      setState(() {
        _acceptedContacts[requestId] = model.acceptedDonors;
      });
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _loadingContactsFor = null);
    }
  }

  Future<void> _submitRequest() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final res = await ref.read(apiClientProvider).post(
        '/requests/create',
        data: {
          'patientName': _patientCtrl.text.trim(),
          'bloodGroup': _bloodGroup,
          'unitsRequired': _units,
          'hospitalAddress': _hospitalCtrl.text.trim(),
          'urgency': _urgency,
        },
      );
      final data = res.data as Map<String, dynamic>;
      final matchedCount = ((data['matchedDonors'] as List?) ?? []).length;

      _patientCtrl.clear();
      _hospitalCtrl.clear();
      await _loadRequests();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Request submitted. $matchedCount compatible donor(s) notified.',
          ),
        ),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Blood Requests'),
        actions: [
          IconButton(
            onPressed: _loadRequests,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: RefreshIndicator(
        color: JeevDharaColors.crimsonBright,
        onRefresh: _loadRequests,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'CREATE BLOOD REQUEST',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.8,
                          color: JeevDharaColors.crimsonBright,
                        ),
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _patientCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Patient Name / Ward Identifier',
                        ),
                        validator: (v) =>
                            (v == null || v.trim().length < 2) ? 'Required' : null,
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: DropdownButtonFormField<String>(
                              initialValue: _bloodGroup,
                              decoration: const InputDecoration(labelText: 'Blood Group'),
                              items: _groups
                                  .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                                  .toList(),
                              onChanged: (v) {
                                if (v != null) setState(() => _bloodGroup = v);
                              },
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: DropdownButtonFormField<int>(
                              initialValue: _units,
                              decoration: const InputDecoration(labelText: 'Units'),
                              items: List.generate(10, (i) => i + 1)
                                  .map((u) => DropdownMenuItem(value: u, child: Text('$u')))
                                  .toList(),
                              onChanged: (v) {
                                if (v != null) setState(() => _units = v);
                              },
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: _urgency,
                        decoration: const InputDecoration(labelText: 'Urgency'),
                        items: _urgencies
                            .map((u) => DropdownMenuItem(value: u, child: Text(u)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setState(() => _urgency = v);
                        },
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _hospitalCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Hospital Name & Address',
                        ),
                        validator: (v) =>
                            (v == null || v.trim().length < 3) ? 'Enter hospital address' : null,
                      ),
                      const SizedBox(height: 18),
                      if (_submitting)
                        const Center(
                          child: JeevDharaLoader(
                            size: 54,
                            message: 'Finding blood support...',
                          ),
                        )
                      else
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: _submitRequest,
                            child: const Text('SUBMIT REQUEST'),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),

            const SizedBox(height: 24),
            const Text(
              'REQUEST HISTORY & TRACKING',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.8,
                color: JeevDharaColors.muted,
              ),
            ),
            const SizedBox(height: 12),

            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 32),
                child: Center(child: JeevDharaLoader(message: 'Loading requests...')),
              )
            else if (_error != null)
              ErrorStateCard(message: _error!, onRetry: _loadRequests)
            else if (_requests.isEmpty)
              const EmptyStateCard(
                icon: Icons.history_rounded,
                title: 'No requests found',
                subtitle: 'Submitted blood requests will appear here with live status.',
              )
            else
              ..._requests.map((req) {
                final s = req.responseSummary;
                final contacts = _acceptedContacts[req.id];
                return Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            BloodGroupBadge(bloodGroup: req.bloodGroup, size: 46),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    req.patientName,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 14,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${req.unitsRequired} unit(s) • ${req.hospitalAddress}',
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: JeevDharaColors.muted,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Wrap(
                                    spacing: 8,
                                    children: [
                                      StatusBadge(status: req.urgency),
                                      StatusBadge(status: req.status),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        // Response Summary Row
                        Row(
                          children: [
                            _CountPill('Contacted', s.contacted, JeevDharaColors.ink),
                            const SizedBox(width: 6),
                            _CountPill('Accepted', s.accepted, JeevDharaColors.tealBright),
                            const SizedBox(width: 6),
                            _CountPill('Declined', s.declined, JeevDharaColors.muted),
                            const SizedBox(width: 6),
                            _CountPill('Pending', s.pending, const Color(0xFFFCD34D)),
                          ],
                        ),

                        if (s.accepted > 0) ...[
                          const SizedBox(height: 10),
                          if (contacts != null)
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'ACCEPTED DONOR CONTACT',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                    letterSpacing: 1.4,
                                    color: JeevDharaColors.tealBright,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                ...contacts.map(
                                  (d) => Container(
                                    margin: const EdgeInsets.only(bottom: 8),
                                    padding: const EdgeInsets.all(12),
                                    decoration: BoxDecoration(
                                      color: JeevDharaColors.charcoal,
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(
                                        color: JeevDharaColors.teal.withValues(alpha: 0.45),
                                      ),
                                    ),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          '${d.name}${d.bloodGroup != null ? ' (${d.bloodGroup})' : ''}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                            fontSize: 13,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          d.approximateLocation,
                                          style: const TextStyle(
                                            fontSize: 11,
                                            color: JeevDharaColors.muted,
                                          ),
                                        ),
                                        const SizedBox(height: 8),
                                        if (d.phone != null && d.phone!.isNotEmpty)
                                          Row(
                                            children: [
                                              Expanded(
                                                child: ElevatedButton.icon(
                                                  onPressed: () => launchUrl(
                                                    Uri(scheme: 'tel', path: d.phone!),
                                                  ),
                                                  icon: const Icon(Icons.call, size: 15),
                                                  label: const Text('CALL'),
                                                  style: ElevatedButton.styleFrom(
                                                    backgroundColor: JeevDharaColors.teal,
                                                    padding: const EdgeInsets.symmetric(vertical: 10),
                                                  ),
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              Expanded(
                                                child: OutlinedButton.icon(
                                                  onPressed: () async {
                                                    await Clipboard.setData(
                                                      ClipboardData(text: d.phone!),
                                                    );
                                                    if (!context.mounted) return;
                                                    ScaffoldMessenger.of(context).showSnackBar(
                                                      const SnackBar(
                                                        content: Text('Phone number copied.'),
                                                      ),
                                                    );
                                                  },
                                                  icon: const Icon(Icons.copy, size: 15),
                                                  label: const Text('COPY'),
                                                  style: OutlinedButton.styleFrom(
                                                    foregroundColor: JeevDharaColors.ink,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            )
                          else
                            TextButton.icon(
                              onPressed: _loadingContactsFor == req.id
                                  ? null
                                  : () => _loadAcceptedContacts(req.id),
                              icon: const Icon(Icons.phone_outlined,
                                  size: 16, color: JeevDharaColors.tealBright),
                              label: Text(
                                _loadingContactsFor == req.id
                                    ? 'Loading accepted donor contacts...'
                                    : 'View Accepted Donor Contact (${s.accepted})',
                                style: const TextStyle(color: JeevDharaColors.tealBright),
                              ),
                            ),
                        ],
                      ],
                    ),
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

class _CountPill extends StatelessWidget {
  final String label;
  final int count;
  final Color color;

  const _CountPill(this.label, this.count, this.color);

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 6),
        decoration: BoxDecoration(
          color: JeevDharaColors.charcoal,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: JeevDharaColors.borderSubtle),
        ),
        child: Column(
          children: [
            Text(
              '$count',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: color,
              ),
            ),
            Text(
              label.toUpperCase(),
              style: const TextStyle(
                fontSize: 8,
                letterSpacing: 0.6,
                color: JeevDharaColors.subtle,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
