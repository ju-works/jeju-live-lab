import 'package:flutter/material.dart';

/// 디자인 토큰. 웹의 새 메인 화면 시안(/preview)과 같은 색입니다.
class AppColors {
  static const primary = Color(0xFFFF8A3D); // 감귤: 주요 버튼, 오늘 탐구
  static const primaryDark = Color(0xFFE0701F);
  static const ink = Color(0xFF1C2327); // 본문(현무암)
  static const muted = Color(0xFF56636A);
  static const line = Color(0xFFEADFD2);
  static const cream = Color(0xFFFEF8EF); // 바탕
  static const surface = Color(0xFFFFFFFF);
  static const peach = Color(0xFFFFF1E4); // 연한 카드
  static const mist = Color(0xFFF2F7F9); // 값 칸
  static const wind = Color(0xFF2F9A57);
  static const sun = Color(0xFFF08A1C);
  static const sea = Color(0xFF1F8AA6);
  static const mountain = Color(0xFF5B6B3A);
  static const space = Color(0xFF3B4BC8);
  static const teacher = Color(0xFF2F3A8F);
}

class AppRadius {
  static const double card = 24;
  static const double pill = 999;
}

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: AppColors.primary,
  ).copyWith(primary: AppColors.primary, surface: AppColors.surface, onSurface: AppColors.ink, outline: AppColors.line);
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.cream,
    fontFamily: 'Pretendard',
    appBarTheme: const AppBarTheme(backgroundColor: AppColors.cream, foregroundColor: AppColors.ink, elevation: 0, scrolledUnderElevation: 0),
    cardTheme: CardThemeData(
      color: AppColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.card)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        shape: const StadiumBorder(),
        textStyle: const TextStyle(fontWeight: FontWeight.w700),
      ),
    ),
    chipTheme: const ChipThemeData(shape: StadiumBorder(), side: BorderSide.none),
    navigationBarTheme: NavigationBarThemeData(backgroundColor: AppColors.surface, indicatorColor: AppColors.primary.withValues(alpha: 0.18)),
  );
}
