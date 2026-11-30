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

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  bool _loading = true;
  String? _error;
  String? _respondingId;
  List<NotificationItemModel> _items = [];

  // In-memory only: shared requester contact keyed by requestId
  final Map<String, SharedRequesterContactModel> _sharedContacts = {};
  String? _loadingContactFor;

  @override
  void initState() {
    super.initState();
    _loadNotifications();
  }

  Future<void> _loadNotifications() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res =
          await ref.read(apiClientProvider).get('/requests/donor-notifications');
      final data = res.data as Map<String, dynamic>;
      final parsed = ((data['notifications'] as List?) ?? [])
          .map((e) =>
              NotificationItemModel.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();

      if (!mounted) return;
      setState(() {
        _items = parsed;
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

  Future<void> _confirmAndRespond(
      NotificationItemModel item, String action) async {
    final isAccept = action == 'accept';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: JeevDharaColors.surface,
        title: Text(
          isAccept ? 'Accept Emergency Request?' : 'Decline Emergency Request?',
        ),
        content: Text(
          isAccept
              ? 'Accepting indicates your willingness to be contacted and consents to sharing your name and phone number with the requester. It does not confirm a completed donation.'
              : 'Declining lets the coordinator know you are unavailable. Your contact details remain hidden and the request stays active for other donors.',
          style: const TextStyle(color: JeevDharaColors.muted, fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: ElevatedButton.styleFrom(
              backgroundColor:
                  isAccept ? JeevDharaColors.crimson : JeevDharaColors.surfaceElevated,
            ),
            child: Text(isAccept ? 'CONFIRM ACCEPT' : 'CONFIRM DECLINE'),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;

    setState(() => _respondingId = item.id);
    try {
      final res = await ref.read(apiClientProvider).post(
        '/requests/respond-notification',
        data: {
          'requestId': item.id,
          'action': action,
          'consentToShareContact': isAccept,
        },
      );
      final resData = res.data as Map<String, dynamic>;
      final nextStatus = (resData['responseStatus'] ??
              (isAccept ? 'accepted' : 'declined'))
          .toString();

      if (!mounted) return;
      setState(() {
        _items = _items
            .map((n) => n.id == item.id ? n.copyWith(responseStatus: nextStatus) : n)
            .toList();
      });

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isAccept
                ? 'Response recorded as ACCEPTED.'
                : 'Response recorded as DECLINED.',
          ),
        ),
      );

      // Re-sync from backend & fetch requester contact if accepted
      await _loadNotifications();
      if (isAccept && item.requestId != null) {
        await _loadSharedContact(item.requestId!);
      }
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _respondingId = null);
    }
  }

  Future<void> _loadSharedContact(String requestId) async {
    setState(() => _loadingContactFor = requestId);
    try {
      final res = await ref
          .read(apiClientProvider)
          .get('/requests/$requestId/shared-contacts');
      final model = SharedContactsModel.fromJson(
          Map<String, dynamic>.from(res.data as Map));
      if (!mounted) return;
      if (model.requesterContact != null) {
        setState(() {
          _sharedContacts[requestId] = model.requesterContact!;
        });
      }
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _loadingContactFor = null);
    }
  }

  Future<void> _callPhone(String phone) async {
    final uri = Uri(scheme: 'tel', path: phone);
    await launchUrl(uri);
  }

  Future<void> _copyPhone(String phone) async {
    await Clipboard.setData(ClipboardData(text: phone));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Phone number copied to clipboard.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Alerts & Outreach'),
        actions: [
          IconButton(
            onPressed: _loadNotifications,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _loading
          ? const Center(
              child: JeevDharaLoader(message: 'Checking notifications...'),
            )
          : _error != null
              ? Padding(
                  padding: const EdgeInsets.all(20),
                  child: Center(
                    child: ErrorStateCard(
                      message: _error!,
                      onRetry: _loadNotifications,
                    ),
                  ),
                )
              : RefreshIndicator(
                  color: JeevDharaColors.crimsonBright,
                  onRefresh: _loadNotifications,
                  child: _items.isEmpty
                      ? ListView(
                          padding: const EdgeInsets.all(20),
                          children: const [
                            EmptyStateCard(
                              icon: Icons.notifications_none_rounded,
                              title: 'No alerts right now',
                              subtitle:
                                  'Compatible emergency blood requests and status updates will appear here.',
                            ),
                          ],
                        )
                      : ListView.builder(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                          itemCount: _items.length,
                          itemBuilder: (_, idx) {
                            final item = _items[idx];
                            final busy = _respondingId == item.id;
                            final contact = item.requestId != null
                                ? _sharedContacts[item.requestId!]
                                : null;

                            return Card(
                              margin: const EdgeInsets.only(bottom: 12),
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        if (item.bloodGroup != null) ...[
                                          BloodGroupBadge(
                                            bloodGroup: item.bloodGroup!,
                                            size: 40,
                                          ),
                                          const SizedBox(width: 12),
                                        ],
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                item.type == 'emergency_request'
                                                    ? 'EMERGENCY REQUEST'
                                                    : 'UPDATE',
                                                style: const TextStyle(
                                                  fontSize: 10,
                                                  fontWeight: FontWeight.w700,
                                                  letterSpacing: 1.4,
                                                  color:
                                                      JeevDharaColors.crimsonBright,
                                                ),
                                              ),
                                              const SizedBox(height: 2),
                                              Text(
                                                item.title,
                                                style: const TextStyle(
                                                  fontSize: 15,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                        if (item.urgency != null)
                                          StatusBadge(status: item.urgency!),
                                      ],
                                    ),
                                    const SizedBox(height: 10),
                                    if (item.hospitalAddress != null)
                                      Text(
                                        item.hospitalAddress!,
                                        style: const TextStyle(
                                          fontSize: 13,
                                          color: JeevDharaColors.ink,
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                    const SizedBox(height: 4),
                                    Text(
                                      item.message,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: JeevDharaColors.muted,
                                        height: 1.4,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Wrap(
                                      spacing: 12,
                                      children: [
                                        if (item.unitsRequired != null)
                                          Text(
                                            '${item.unitsRequired} unit(s)',
                                            style: const TextStyle(
                                              fontSize: 11,
                                              color: JeevDharaColors.subtle,
                                            ),
                                          ),
                                        if (item.distanceKm != null)
                                          Text(
                                            'Approx. ${item.distanceKm!.toStringAsFixed(1)} km',
                                            style: const TextStyle(
                                              fontSize: 11,
                                              color: JeevDharaColors.subtle,
                                            ),
                                          ),
                                      ],
                                    ),
                                    const SizedBox(height: 12),
                                    StatusBadge(
                                      status: item.isExpired && item.isPending
                                          ? 'unavailable'
                                          : item.responseStatus,
                                      label: item.isExpired && item.isPending
                                          ? 'EXPIRED'
                                          : item.responseStatus.toUpperCase(),
                                    ),

                                    if (item.canRespond) ...[
                                      const SizedBox(height: 14),
                                      Row(
                                        children: [
                                          Expanded(
                                            child: ElevatedButton(
                                              onPressed: busy
                                                  ? null
                                                  : () => _confirmAndRespond(
                                                      item, 'accept'),
                                              child: Text(busy
                                                  ? 'SENDING...'
                                                  : 'ACCEPT REQUEST'),
                                            ),
                                          ),
                                          const SizedBox(width: 10),
                                          Expanded(
                                            child: OutlinedButton(
                                              onPressed: busy
                                                  ? null
                                                  : () => _confirmAndRespond(
                                                      item, 'decline'),
                                              style: OutlinedButton.styleFrom(
                                                foregroundColor:
                                                    JeevDharaColors.muted,
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                        vertical: 15),
                                                side: const BorderSide(
                                                  color: JeevDharaColors
                                                      .borderStrong,
                                                ),
                                              ),
                                              child: const Text('DECLINE'),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],

                                    // REQUESTER CONTACT DETAILS (only after ACCEPTED)
                                    if (item.type == 'emergency_request' &&
                                        item.isAccepted &&
                                        item.requestId != null) ...[
                                      const SizedBox(height: 14),
                                      if (contact != null)
                                        Container(
                                          width: double.infinity,
                                          padding: const EdgeInsets.all(14),
                                          decoration: BoxDecoration(
                                            color: JeevDharaColors.teal
                                                .withValues(alpha: 0.14),
                                            borderRadius:
                                                BorderRadius.circular(14),
                                            border: Border.all(
                                              color: JeevDharaColors.teal
                                                  .withValues(alpha: 0.45),
                                            ),
                                          ),
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              const Text(
                                                'REQUESTER CONTACT DETAILS',
                                                style: TextStyle(
                                                  fontSize: 10,
                                                  fontWeight: FontWeight.w700,
                                                  letterSpacing: 1.4,
                                                  color: JeevDharaColors
                                                      .tealBright,
                                                ),
                                              ),
                                              const SizedBox(height: 6),
                                              Text(
                                                contact.organization != null &&
                                                        contact.organization!
                                                            .isNotEmpty
                                                    ? '${contact.name} — ${contact.organization}'
                                                    : contact.name,
                                                style: const TextStyle(
                                                  fontSize: 14,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                              const SizedBox(height: 2),
                                              Text(
                                                contact.location,
                                                style: const TextStyle(
                                                  fontSize: 12,
                                                  color: JeevDharaColors.muted,
                                                ),
                                              ),
                                              const SizedBox(height: 10),
                                              if (contact.phone != null &&
                                                  contact.phone!.isNotEmpty)
                                                Row(
                                                  children: [
                                                    Expanded(
                                                      child: ElevatedButton.icon(
                                                        onPressed: () =>
                                                            _callPhone(
                                                                contact.phone!),
                                                        icon: const Icon(
                                                            Icons.call,
                                                            size: 16),
                                                        label: const Text('CALL'),
                                                        style: ElevatedButton
                                                            .styleFrom(
                                                          backgroundColor:
                                                              JeevDharaColors
                                                                  .teal,
                                                        ),
                                                      ),
                                                    ),
                                                    const SizedBox(width: 8),
                                                    Expanded(
                                                      child: OutlinedButton.icon(
                                                        onPressed: () =>
                                                            _copyPhone(
                                                                contact.phone!),
                                                        icon: const Icon(
                                                            Icons.copy,
                                                            size: 16),
                                                        label: const Text(
                                                            'COPY NUMBER'),
                                                        style: OutlinedButton
                                                            .styleFrom(
                                                          foregroundColor:
                                                              JeevDharaColors
                                                                  .ink,
                                                          padding:
                                                              const EdgeInsets
                                                                  .symmetric(
                                                                  vertical: 14),
                                                        ),
                                                      ),
                                                    ),
                                                  ],
                                                )
                                              else
                                                const Text(
                                                  'Phone number not available.',
                                                  style: TextStyle(
                                                    fontSize: 12,
                                                    color:
                                                        JeevDharaColors.subtle,
                                                  ),
                                                ),
                                            ],
                                          ),
                                        )
                                      else
                                        TextButton.icon(
                                          onPressed:
                                              _loadingContactFor == item.requestId
                                                  ? null
                                                  : () => _loadSharedContact(
                                                      item.requestId!),
                                          icon: const Icon(Icons.phone_outlined,
                                              size: 16,
                                              color:
                                                  JeevDharaColors.tealBright),
                                          label: Text(
                                            _loadingContactFor == item.requestId
                                                ? 'Loading requester contact...'
                                                : 'View Requester Contact Details',
                                            style: const TextStyle(
                                              color: JeevDharaColors.tealBright,
                                            ),
                                          ),
                                        ),
                                    ],
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                ),
    );
  }
}
