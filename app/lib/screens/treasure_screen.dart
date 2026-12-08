import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../config.dart';
import '../models/crew.dart';
import '../models/diary.dart';
import '../models/oranges.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/web_frame.dart';

/// 앱 귤 수: 도전은 웹 화면 안에서 하므로 앱 기록에는 없어요(0). 노트 · 예측 맞힘으로 셈.
int appOranges(List<DiaryEntry> entries, {int missions = 0}) => orangeCount(
  missions: missions,
  diaryDates: [for (final e in entries) e.date],
  hits: checkPredictions(entries).where((c) => c.hit).length,
);

/// 내 보물 상자: 모은 귤과 열린 보상(이 기기 기록만, 상점 · 순위 없음). 웹 /treasure 와 같은 구성.
class TreasureScreen extends StatelessWidget {
  const TreasureScreen({super.key});

  static Future<void> open(BuildContext context) => Navigator.of(
    context,
  ).push(MaterialPageRoute(builder: (_) => const TreasureScreen()));

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final diary = scope.diary;
    return Scaffold(
      appBar: AppBar(title: const Text('내 보물 상자')),
      body: ListenableBuilder(
        listenable: Listenable.merge([diary, scope.activity]),
        builder: (context, _) {
          final n = appOranges(
            diary.entries,
            missions: scope.activity.mission.length,
          );
          final next = nextReward(n);
          final prevAt =
              rewards.reversed.where((r) => n >= r.at).firstOrNull?.at ?? 0;
          final pct = next == null ? 1.0 : (n - prevAt) / (next.at - prevAt);
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
            children: [
              ValueListenableBuilder<String>(
                valueListenable: crewPick,
                builder: (_, id, _) => PageHeader(
                  title: '내 보물 상자',
                  sub: '이 앱에서 적은 탐구 노트로 귤을 모아요.',
                  crewId: id,
                  icon: Icons.inventory_2_outlined,
                ),
              ),
              SoftCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Text('🍊', style: TextStyle(fontSize: 44)),
                        const SizedBox(width: 12),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              '내가 모은 귤',
                              style: TextStyle(
                                fontSize: 13,
                                color: AppColors.muted,
                              ),
                            ),
                            Text(
                              '$n개',
                              key: const ValueKey('orange-count'),
                              style: const TextStyle(
                                fontSize: 28,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(99),
                      child: LinearProgressIndicator(
                        value: pct.clamp(0, 1).toDouble(),
                        minHeight: 12,
                        color: AppColors.orange,
                        backgroundColor: const Color(0xFFF1E6D8),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      next != null
                          ? '다음 선물 ${next.emoji} ${next.title}까지 귤 ${next.at - n}개!'
                          : '모든 선물을 열었어요! 🎉',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      '탐구 노트 하루 = 1개 · 예측 맞힘 = +1개 · 7일 연속 노트 = +3개',
                      style: TextStyle(fontSize: 12, color: AppColors.muted),
                    ),
                    const Text(
                      '도전에서 모은 귤은 웹 보물 상자에서 볼 수 있어요.',
                      style: TextStyle(fontSize: 12, color: AppColors.muted),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              for (final r in rewards) ...[
                Opacity(
                  opacity: n >= r.at ? 1 : 0.55,
                  child: SoftCard(
                    child: Row(
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: n >= r.at
                                ? AppColors.cream
                                : const Color(0xFFEEEEEE),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: Text(
                            n >= r.at ? r.emoji : '🔒',
                            style: const TextStyle(fontSize: 28),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      r.title,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                  ),
                                  Tag(
                                    n >= r.at ? '달성!' : '앞으로 ${r.at - n}개',
                                    bg: n >= r.at
                                        ? AppColors.peach
                                        : AppColors.tile,
                                    fg: n >= r.at
                                        ? AppColors.orangeDeep
                                        : AppColors.muted,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text(
                                n >= r.at ? r.text : '귤 ${r.at}개가 모이면 열려요',
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: AppColors.muted,
                                ),
                              ),
                              if (n >= r.at && r.path != null)
                                TextButton(
                                  style: TextButton.styleFrom(
                                    padding: EdgeInsets.zero,
                                    foregroundColor: AppColors.orangeDeep,
                                  ),
                                  onPressed: () => WebPageScreen.open(
                                    context,
                                    title: r.title,
                                    url: '${Config.webUrl}${r.path}',
                                  ),
                                  child: const Text(
                                    '보러 가기 →',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 10),
              ],
            ],
          );
        },
      ),
    );
  }
}
