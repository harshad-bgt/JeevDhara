import 'package:flutter/material.dart';
import '../../core/theme/jeevdhara_theme.dart';

class BloodGroupBadge extends StatelessWidget {
  final String bloodGroup;
  final double size;

  const BloodGroupBadge({
    super.key,
    required this.bloodGroup,
    this.size = 44,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: JeevDharaColors.crimson.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: JeevDharaColors.crimsonBright.withValues(alpha: 0.45),
        ),
      ),
      child: Text(
        bloodGroup.isEmpty ? '—' : bloodGroup,
        style: TextStyle(
          fontSize: size * 0.32,
          fontWeight: FontWeight.w700,
          color: JeevDharaColors.ink,
        ),
      ),
    );
  }
}

class StatusBadge extends StatelessWidget {
  final String status;
  final String? label;

  const StatusBadge({
    super.key,
    required this.status,
    this.label,
  });

  @override
  Widget build(BuildContext context) {
    final key = status.toLowerCase();
    Color fg = JeevDharaColors.muted;
    Color bg = Colors.white.withValues(alpha: 0.06);
    Color border = Colors.white.withValues(alpha: 0.14);

    if (key.contains('eligib') ||
        key.contains('avail') && !key.contains('unavail') ||
        key == 'verified' ||
        key == 'accepted' ||
        key == 'fulfilled' ||
        key == 'completed') {
      fg = JeevDharaColors.tealBright;
      bg = JeevDharaColors.teal.withValues(alpha: 0.18);
      border = JeevDharaColors.teal.withValues(alpha: 0.5);
    } else if (key == 'critical' ||
        key == 'urgent' ||
        key == 'declined' ||
        key.contains('defer')) {
      fg = const Color(0xFFFF8A80);
      bg = JeevDharaColors.crimson.withValues(alpha: 0.2);
      border = JeevDharaColors.crimsonBright.withValues(alpha: 0.45);
    } else if (key == 'pending' || key == 'stale') {
      fg = const Color(0xFFFCD34D);
      bg = JeevDharaColors.amber.withValues(alpha: 0.12);
      border = JeevDharaColors.amber.withValues(alpha: 0.35);
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: fg, shape: BoxShape.circle),
          ),
          const SizedBox(width: 6),
          Text(
            (label ?? status).toUpperCase(),
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.8,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

class ErrorStateCard extends StatelessWidget {
  final String message;
  final VoidCallback? onRetry;
  final String retryLabel;

  const ErrorStateCard({
    super.key,
    required this.message,
    this.onRetry,
    this.retryLabel = 'Retry Connection',
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: JeevDharaColors.burgundy.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: JeevDharaColors.crimsonBright.withValues(alpha: 0.35),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.wifi_off_rounded, color: JeevDharaColors.crimsonBright, size: 32),
          const SizedBox(height: 10),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(color: JeevDharaColors.ink, fontSize: 13, height: 1.5),
          ),
          if (onRetry != null) ...[
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded, size: 16),
              label: Text(retryLabel),
              style: OutlinedButton.styleFrom(
                foregroundColor: JeevDharaColors.ink,
                side: const BorderSide(color: JeevDharaColors.borderStrong),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class EmptyStateCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const EmptyStateCard({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 32),
      decoration: BoxDecoration(
        color: JeevDharaColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: JeevDharaColors.borderSubtle),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: JeevDharaColors.subtle, size: 34),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: JeevDharaColors.ink,
              fontSize: 15,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: const TextStyle(color: JeevDharaColors.muted, fontSize: 12),
          ),
        ],
      ),
    );
  }
}
