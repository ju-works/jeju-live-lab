import 'package:flutter/material.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/mascot.dart';
import '../widgets/web_frame.dart';

/// 놀이 · 미션 — 웹에서 만든 놀이 화면을 앱 안에 그대로 띄웁니다(마이크 · 하늘 지도처럼 웹에서 이미 검증한 화면).
class PlayScreen extends StatelessWidget {
  const PlayScreen({super.key});

  static const games = [
    (path: '/play/windmill', icon: Icons.air, title: '후~ 불어서 풍차 돌리기', who: '유치원 ~ 2학년 · 5분', color: AppColors.wind),
    (path: '/play/iss', icon: Icons.rocket_launch_outlined, title: '우주 집 잡기', who: '유치원 ~ 5학년 · 5분', color: AppColors.space),
    (path: '/missions', icon: Icons.track_changes, title: '탐구 미션 20', who: '예측 → 관찰 → 놀람 → 이름 붙이기', color: Color(0xFFD64545)),
    (path: '/labs', icon: Icons.science_outlined, title: '연구소 4곳', who: '에너지 · 우주 · 지구 · 바이오', color: AppColors.sea),
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          const PageHeader(title: '놀이 · 미션', sub: '오늘의 실제 제주 데이터로 하는 짧은 놀이', mood: MascotMood.wow),
          for (final g in games)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.card),
                onTap: () => WebPageScreen.open(context, title: g.title, url: '${Config.webUrl}${g.path}'),
                child: SoftCard(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      IconDot(icon: g.icon, color: g.color, size: 52),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(g.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 2),
                            Text(g.who, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(color: g.color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(99)),
                        child: Text(
                          '시작',
                          style: TextStyle(color: g.color, fontWeight: FontWeight.w800),
                        ),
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
