import 'package:flutter/material.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/mascot.dart';
import '../widgets/web_frame.dart';

/// 🎈 놀이 · 미션 — 웹에서 만든 놀이 화면을 앱 안에 그대로 띄웁니다(마이크 · 하늘 지도처럼 웹에서 이미 검증한 화면).
class PlayScreen extends StatelessWidget {
  const PlayScreen({super.key});

  static const games = [
    (path: '/play/windmill', emoji: '🌬️', title: '후~ 불어서 풍차 돌리기', who: '유치원 ~ 2학년 · 5분', color: AppColors.wind),
    (path: '/play/iss', emoji: '🛰️', title: '우주 집 잡기', who: '유치원 ~ 5학년 · 5분', color: AppColors.space),
    (path: '/missions', emoji: '🎯', title: '탐구 미션 20', who: '예측 → 관찰 → 놀람 → 이름 붙이기', color: AppColors.primary),
    (path: '/labs', emoji: '🔬', title: '연구소 4곳', who: '에너지 · 우주 · 지구 · 바이오', color: AppColors.sea),
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          const Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('🎈 놀이 · 미션', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                    Text('오늘의 실제 제주 데이터로 하는 짧은 놀이예요.', style: TextStyle(color: AppColors.muted)),
                  ],
                ),
              ),
              Mascot(size: 64, mood: MascotMood.wow),
            ],
          ),
          const SizedBox(height: 12),
          for (final g in games)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.card),
                onTap: () => WebPageScreen.open(context, title: g.title, url: '${Config.webUrl}${g.path}'),
                child: SoftCard(
                  child: Row(
                    children: [
                      Container(
                        width: 56,
                        height: 56,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: g.color.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(18)),
                        child: Text(g.emoji, style: const TextStyle(fontSize: 28)),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(g.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                            Text(g.who, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                          ],
                        ),
                      ),
                      Text(
                        '시작 →',
                        style: TextStyle(color: g.color, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
