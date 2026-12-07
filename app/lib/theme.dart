import 'package:flutter/material.dart';

/// 디자인 토큰 — 웹 새 메인 시안(/preview v3)과 같은 색. 어린이 학습 서비스처럼 한 가지 주제색(감귤)과 아이보리 바탕.
class AppColors {
  static const bg = Color(0xFFF7F2EA); // 아이보리~베이지 바탕
  static const panel = Color(0xFFFFFFFF); // 큰 판
  static const side = Color(0xFFFFFDF9); // 나의 자리
  static const orange = Color(0xFFF6B47F);
  static const orangeDeep = Color(0xFFF0A36D);
  static const coral = Color(0xFFFF6F5B);
  static const peach = Color(0xFFFFE2CC);
  static const cream = Color(0xFFFFF3E6);
  static const butter = Color(0xFFFFF4D6);
  static const tile = Color(0xFFFAF6F0); // 값 칸
  static const brown = Color(0xFF5A2E14);
  static const ink = Color(0xFF3B2B24);
  static const muted = Color(0xFF9A7B6A);
  static const line = Color(0xFFECE2D4);
  static const wind = Color(0xFF2F9A57);
  static const sun = Color(0xFFF08A1C);
  static const sea = Color(0xFF1F8AA6);
  static const mountain = Color(0xFF6B7A3A);
  static const space = Color(0xFF3B4BC8);
  static const teacher = Color(0xFF2F3A8F);

  // 예전 이름(다른 화면에서 씀)
  static const primary = orange;
  static const primaryDark = orangeDeep;
  static const surface = panel;
  static const mist = tile;
}

class AppRadius {
  static const double card = 28;
  static const double inner = 22;
  static const double pill = 999;
}

const LinearGradient orangeGradient = LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [AppColors.orange, AppColors.coral]);

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: AppColors.orange,
  ).copyWith(primary: AppColors.orange, surface: AppColors.panel, onSurface: AppColors.ink, outline: AppColors.line);
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.bg,
    fontFamily: 'GmarketSans',
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.bg,
      foregroundColor: AppColors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
      titleTextStyle: TextStyle(fontFamily: 'GmarketSans', fontSize: 18, fontWeight: FontWeight.w800, color: AppColors.ink),
    ),
    cardTheme: CardThemeData(
      color: AppColors.panel,
      elevation: 0,
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.card)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.orange,
        foregroundColor: Colors.white,
        disabledBackgroundColor: AppColors.line,
        disabledForegroundColor: AppColors.muted,
        minimumSize: const Size(0, 44),
        shape: const StadiumBorder(),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        textStyle: const TextStyle(fontFamily: 'GmarketSans', fontWeight: FontWeight.w800),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: AppColors.ink,
        disabledForegroundColor: AppColors.muted,
        minimumSize: const Size(0, 44),
        side: const BorderSide(color: AppColors.line),
        shape: const StadiumBorder(),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
        textStyle: const TextStyle(fontFamily: 'GmarketSans', fontWeight: FontWeight.w700),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: AppColors.orangeDeep,
        disabledForegroundColor: AppColors.muted,
        minimumSize: const Size(0, 40),
        shape: const StadiumBorder(),
        textStyle: const TextStyle(fontFamily: 'GmarketSans', fontWeight: FontWeight.w700),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.orange,
        foregroundColor: Colors.white,
        disabledBackgroundColor: AppColors.line,
        disabledForegroundColor: AppColors.muted,
        minimumSize: const Size(0, 44),
        shape: const StadiumBorder(),
        textStyle: const TextStyle(fontFamily: 'GmarketSans', fontWeight: FontWeight.w800),
      ),
    ),
    chipTheme: const ChipThemeData(shape: StadiumBorder(), side: BorderSide.none),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.panel,
      indicatorColor: AppColors.peach,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontFamily: 'GmarketSans',
          fontSize: 12,
          fontWeight: s.contains(WidgetState.selected) ? FontWeight.w800 : FontWeight.w500,
          color: s.contains(WidgetState.selected) ? AppColors.orangeDeep : AppColors.muted,
        ),
      ),
      iconTheme: WidgetStateProperty.resolveWith((s) => IconThemeData(color: s.contains(WidgetState.selected) ? AppColors.orangeDeep : AppColors.muted)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.tile,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
    ),
  );
}
