import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/jeevdhara_theme.dart';

/// Signature JeevDhara Blood-Drop Loader:
/// 1. Outlined drop appears
/// 2. Red liquid rises from bottom with animated surface wave
/// 3. Drop becomes fully crimson and completes with a subtle heartbeat pulse
class JeevDharaLoader extends StatefulWidget {
  final double size;
  final String? message;
  final double? progress; // null = indeterminate liquid loop

  const JeevDharaLoader({
    super.key,
    this.size = 68,
    this.message,
    this.progress,
  });

  @override
  State<JeevDharaLoader> createState() => _JeevDharaLoaderState();
}

class _JeevDharaLoaderState extends State<JeevDharaLoader>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2600),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final disableMotion = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final label = widget.message ?? 'Connecting lives...';

    return Semantics(
      label: label,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedBuilder(
            animation: _controller,
            builder: (context, _) {
              final t = disableMotion ? 0.65 : _controller.value;
              final fillLevel = widget.progress != null
                  ? widget.progress!.clamp(0.0, 1.0)
                  : (t < 0.72 ? (t / 0.72) : 1.0 - ((t - 0.72) / 0.28) * 0.08);

              // Subtle heartbeat pulse near full fill
              double scale = 1.0;
              if (!disableMotion && t > 0.68 && t < 0.92) {
                final beatPhase = (t - 0.68) / 0.24;
                scale = 1.0 + math.sin(beatPhase * math.pi * 2) * 0.055;
              }

              return Transform.scale(
                scale: scale,
                child: SizedBox(
                  width: widget.size,
                  height: widget.size * 1.25,
                  child: CustomPaint(
                    painter: _BloodDropPainter(
                      fillLevel: fillLevel,
                      wavePhase: t * math.pi * 4,
                    ),
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 14),
          Text(
            label.toUpperCase(),
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              letterSpacing: 2.0,
              color: JeevDharaColors.muted,
            ),
          ),
          if (widget.progress != null) ...[
            const SizedBox(height: 4),
            Text(
              '${(widget.progress!.clamp(0.0, 1.0) * 100).round()}%',
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: JeevDharaColors.crimsonBright,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _BloodDropPainter extends CustomPainter {
  final double fillLevel;
  final double wavePhase;

  _BloodDropPainter({required this.fillLevel, required this.wavePhase});

  Path _buildDropPath(Size size) {
    final w = size.width;
    final h = size.height;
    return Path()
      ..moveTo(w * 0.5, h * 0.05)
      ..cubicTo(w * 0.5, h * 0.05, w * 0.1, h * 0.44, w * 0.1, h * 0.66)
      ..cubicTo(w * 0.1, h * 0.86, w * 0.28, h * 0.96, w * 0.5, h * 0.96)
      ..cubicTo(w * 0.72, h * 0.96, w * 0.9, h * 0.86, w * 0.9, h * 0.66)
      ..cubicTo(w * 0.9, h * 0.44, w * 0.5, h * 0.05, w * 0.5, h * 0.05)
      ..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final dropPath = _buildDropPath(size);

    // Charcoal interior base
    canvas.drawPath(
      dropPath,
      Paint()..color = JeevDharaColors.charcoal,
    );

    // Clipped rising crimson liquid with surface wave
    canvas.save();
    canvas.clipPath(dropPath);

    final baseTop = size.height * (0.96 - fillLevel * 0.90);
    final wavePath = Path()..moveTo(0, size.height);
    for (double x = 0; x <= size.width; x += 2) {
      final y = baseTop + math.sin((x / size.width) * math.pi * 2 + wavePhase) * 3.5;
      wavePath.lineTo(x, y);
    }
    wavePath
      ..lineTo(size.width, size.height)
      ..close();

    final liquidPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          JeevDharaColors.crimsonBright,
          JeevDharaColors.crimson,
          JeevDharaColors.burgundy,
        ],
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height));

    canvas.drawPath(wavePath, liquidPaint);
    canvas.restore();

    // Crisp white editorial outline
    canvas.drawPath(
      dropPath,
      Paint()
        ..color = JeevDharaColors.ink.withValues(alpha: 0.78)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0,
    );
  }

  @override
  bool shouldRepaint(covariant _BloodDropPainter oldDelegate) =>
      oldDelegate.fillLevel != fillLevel || oldDelegate.wavePhase != wavePhase;
}
