import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class JeevDharaColors {
  JeevDharaColors._();

  static const Color obsidian = Color(0xFF050505);
  static const Color charcoal = Color(0xFF101010);
  static const Color surface = Color(0xFF171717);
  static const Color surfaceElevated = Color(0xFF1F1F1F);
  static const Color ink = Color(0xFFF5F5F5);
  static const Color muted = Color(0xFFA1A1AA);
  static const Color subtle = Color(0xFF71717A);
  static const Color crimson = Color(0xFFC62828);
  static const Color crimsonBright = Color(0xFFE53935);
  static const Color burgundy = Color(0xFF781D2A);
  static const Color teal = Color(0xFF00695C);
  static const Color tealBright = Color(0xFF4DB6AC);
  static const Color amber = Color(0xFFF59E0B);
  static const Color borderSubtle = Color(0x14FFFFFF);
  static const Color borderStrong = Color(0x29FFFFFF);
}

class JeevDharaTheme {
  JeevDharaTheme._();

  static ThemeData get darkTheme {
    final base = ThemeData.dark(useMaterial3: true);
    final manrope = GoogleFonts.manropeTextTheme(base.textTheme).apply(
      bodyColor: JeevDharaColors.ink,
      displayColor: JeevDharaColors.ink,
    );

    return base.copyWith(
      scaffoldBackgroundColor: JeevDharaColors.obsidian,
      colorScheme: const ColorScheme.dark(
        primary: JeevDharaColors.crimson,
        secondary: JeevDharaColors.teal,
        surface: JeevDharaColors.surface,
        error: JeevDharaColors.crimsonBright,
        onPrimary: Colors.white,
        onSecondary: Colors.white,
        onSurface: JeevDharaColors.ink,
      ),
      textTheme: manrope.copyWith(
        displayLarge: GoogleFonts.spaceGrotesk(
          fontSize: 38,
          fontWeight: FontWeight.w500,
          letterSpacing: -1.2,
          color: JeevDharaColors.ink,
        ),
        displayMedium: GoogleFonts.spaceGrotesk(
          fontSize: 28,
          fontWeight: FontWeight.w500,
          letterSpacing: -0.8,
          color: JeevDharaColors.ink,
        ),
        titleLarge: GoogleFonts.spaceGrotesk(
          fontSize: 20,
          fontWeight: FontWeight.w600,
          color: JeevDharaColors.ink,
        ),
        titleMedium: GoogleFonts.manrope(
          fontSize: 16,
          fontWeight: FontWeight.w600,
          color: JeevDharaColors.ink,
        ),
        bodyMedium: GoogleFonts.manrope(
          fontSize: 14,
          color: JeevDharaColors.muted,
        ),
        labelSmall: GoogleFonts.manrope(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          letterSpacing: 1.6,
          color: JeevDharaColors.muted,
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: JeevDharaColors.obsidian,
        foregroundColor: JeevDharaColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        titleTextStyle: GoogleFonts.spaceGrotesk(
          fontSize: 18,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.3,
          color: JeevDharaColors.ink,
        ),
      ),
      cardTheme: CardThemeData(
        color: JeevDharaColors.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: JeevDharaColors.borderSubtle),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: JeevDharaColors.charcoal,
        hintStyle: const TextStyle(color: JeevDharaColors.subtle, fontSize: 13),
        labelStyle: const TextStyle(color: JeevDharaColors.muted, fontSize: 13),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: JeevDharaColors.borderStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: JeevDharaColors.borderSubtle),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: JeevDharaColors.crimsonBright),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: JeevDharaColors.crimson,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 15),
          shape: const StadiumBorder(),
          textStyle: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            letterSpacing: 1.4,
          ),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: JeevDharaColors.charcoal,
        indicatorColor: JeevDharaColors.crimson.withValues(alpha: 0.2),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.4,
            color: selected ? JeevDharaColors.ink : JeevDharaColors.subtle,
          );
        }),
      ),
    );
  }
}
