import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../config.dart';
import '../models/chapter.dart';
import '../models/diary.dart';
import '../models/now.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/mascot.dart';
import '../widgets/web_frame.dart';
import 'chapters_screen.dart';

/// 오늘의 제주 (홈) — 웹 새 메인 시안(/preview)을 앱으로 옮김.
/// 3D 제주가 시그니처: 주제 단추를 누르면 웹의 3D(/embed/jeju3d?topic=)가 시점 · 데이터 겹을 바꾸고, 위에 말풍선 카드가 떠요.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

const topics = [
  (id: 'wind', emoji: '🌬️', label: '바람', color: AppColors.wind),
  (id: 'sun', emoji: '☀️', label: '햇빛', color: AppColors.sun),
  (id: 'sea', emoji: '🌊', label: '바다', color: AppColors.sea),
  (id: 'mountain', emoji: '🏔️', label: '한라산', color: AppColors.mountain),
  (id: 'space', emoji: '🛰️', label: '우주', color: AppColors.space),
];

/// 주제마다 말풍선: 실제 값 + 바람귤 한마디. 값이 없으면 "—".
({String title, List<String> lines, String say}) bubbleFor(String topic, JejuNow? d) {
  final c = d?.coast, h = d?.hallasan, s = d?.sea, sky = d?.sky, iss = d?.iss;
  switch (topic) {
    case 'wind':
      return (
        title: '지금 제주 바람',
        lines: ['세기 ${num1(c?.wind, ' m/s')}', '불어오는 쪽 ${c?.windDir != null ? compassName(c!.windDir!) : '—'}'],
        say: (c?.wind ?? 0) >= 4 ? '풍력발전기가 힘차게 돌 바람이야!' : '살랑살랑, 풍차가 쉬엄쉬엄 돌아.',
      );
    case 'sun':
      return (title: '오늘의 해', lines: ['해 뜸 ${sky?.sunrise ?? '—'} · 해 짐 ${sky?.sunset ?? '—'}'], say: '해가 높을수록 햇빛 전기가 많이 생겨!');
    case 'sea':
      return (
        title: '제주항 바다',
        lines: ['물 높이 ${num1(s?.tideCm, ' cm', 0)}', tideTrendLabel(s?.tideTrend), '수온 ${num1(s?.waterTemp, '℃')}'],
        say: '바다는 하루에 두 번 숨을 쉬듯 들어왔다 나가.',
      );
    case 'mountain':
      return (title: '한라산 vs 제주시', lines: ['한라산 ${num1(h?.temp, '℃')}', '제주시 ${num1(c?.temp, '℃')}'], say: '높이 올라갈수록 왜 추워질까?');
    default:
      return (
        title: '우주 집(ISS)',
        lines: [iss != null ? '높이 약 ${iss.altitudeKm.round()} km' : '—', '달 나이 ${num1(sky?.moonAge, '일')}'],
        say: '사람이 사는 우주 집이 지금도 지구를 돌고 있어!',
      );
  }
}

class _HomeScreenState extends State<HomeScreen> {
  String topic = 'wind';

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([scope.now, scope.diary]),
      builder: (context, _) {
        final data = scope.now.data;
        final t = topics.firstWhere((x) => x.id == topic);
        final b = bubbleFor(topic, data);
        final today = chapterOfDay(scope.chapters, data != null ? DateTime.tryParse(data.updatedAt) ?? DateTime.now() : DateTime.now());
        final checks = checkPredictions(scope.diary.entries);
        return SafeArea(
          child: RefreshIndicator(
            onRefresh: scope.now.load,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
              children: [
                Row(
                  children: [
                    const Mascot(size: 76),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(Brand.englishName, style: TextStyle(fontSize: 11, letterSpacing: 2, color: AppColors.muted)),
                          Text(
                            scope.diary.student != null ? '${scope.diary.student!.nickname}, 안녕!' : '지금, 제주는',
                            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
                          ),
                          Text(Brand.greeting.split('\n').last, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                DemoBanner(data: data),
                const SizedBox(height: 10),
                SizedBox(
                  height: 44,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      for (final x in topics)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            // 한 줄 고정 — 웹(크롬)에서 이모지 폭을 몇 픽셀 좁게 재서 이름 끝 글자가 다음 줄로 넘어가 안 보였음
                            label: Text(
                              '${x.emoji} ${x.label}',
                              maxLines: 1,
                              softWrap: false,
                              overflow: TextOverflow.visible,
                              style: TextStyle(fontWeight: FontWeight.w700, color: topic == x.id ? Colors.white : AppColors.ink),
                            ),
                            selected: topic == x.id,
                            selectedColor: x.color,
                            backgroundColor: AppColors.surface,
                            showCheckmark: false,
                            onSelected: (_) => setState(() => topic = x.id),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                ClipRRect(
                  borderRadius: BorderRadius.circular(28),
                  child: SizedBox(
                    height: 420,
                    child: Stack(
                      children: [
                        Positioned.fill(child: WebFrame(url: '${Config.webUrl}/embed/jeju3d?topic=$topic')),
                        Positioned(
                          left: 10,
                          top: 10,
                          right: 60,
                          child: IgnorePointer(
                            child: Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.92),
                                borderRadius: BorderRadius.circular(22),
                                border: Border(top: BorderSide(color: t.color, width: 5)),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    '${t.emoji} ${b.title}',
                                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: t.color),
                                  ),
                                  for (final l in b.lines) Text(l, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 4),
                                  Text('🍊 ${b.say}', style: const TextStyle(fontSize: 13)),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                SoftCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text('지금 제주는', style: TextStyle(fontWeight: FontWeight.w700)),
                          const Spacer(),
                          Text(
                            data != null ? '${data.isDemo ? '데모' : '실제 관측'} · ${data.clock}' : '불러오는 중…',
                            style: const TextStyle(fontSize: 12, color: AppColors.muted),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      ValueRow(emoji: '🌬️', label: '바람', value: num1(data?.coast?.wind, ' m/s')),
                      ValueRow(emoji: '🌡️', label: '기온', value: num1(data?.coast?.temp, '℃')),
                      ValueRow(emoji: '☁️', label: '하늘', value: data?.coast?.skyLabel ?? '—'),
                      ValueRow(emoji: '🏔️', label: '한라산', value: num1(data?.hallasan?.temp, '℃')),
                      ValueRow(emoji: '🌊', label: '물 높이', value: num1(data?.sea?.tideCm, ' cm', 0)),
                      ValueRow(emoji: '🌙', label: '달 나이', value: num1(data?.sky?.moonAge, '일')),
                      const Text(Brand.sources, style: TextStyle(fontSize: 11, color: AppColors.muted)),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                InkWell(
                  borderRadius: BorderRadius.circular(AppRadius.card),
                  onTap: () => ChapterDetailScreen.open(context, today),
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(AppRadius.card)),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                                decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(99)),
                                child: const Text(
                                  '오늘 탐구',
                                  style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700),
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '${today.emoji} 제${today.no}장 ${today.title}',
                                style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Text(today.question, style: const TextStyle(color: Colors.white)),
                              const SizedBox(height: 10),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                                decoration: BoxDecoration(color: const Color(0xFF5A2A10), borderRadius: BorderRadius.circular(99)),
                                child: const Text(
                                  '탐구하기 →',
                                  style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Mascot(size: 84, mood: MascotMood.wow),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                SoftCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('이번 달 나의 탐구', style: TextStyle(fontWeight: FontWeight.w700)),
                      const SizedBox(height: 8),
                      ValueRow(emoji: '📓', label: '데이터 일기', value: '${scope.diary.entries.length}일'),
                      ValueRow(emoji: '🎯', label: '바람 예측 맞힘', value: '${checks.where((c) => c.hit).length}/${checks.length}'),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
