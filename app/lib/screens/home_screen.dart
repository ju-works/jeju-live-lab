import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../controllers/diary_controller.dart' show nicknameProblem;
import '../models/crew.dart';
import '../widgets/crew_card.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../config.dart';
import '../controllers/activity_progress.dart';
import '../models/chapter.dart';
import '../models/diary.dart';
import '../models/explore_interest.dart';
import '../models/now.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/web_frame.dart';
import 'treasure_screen.dart';

/// 오늘의 제주 (홈) — 웹 새 메인 시안(/preview v3)을 앱으로 옮김. 어린이 학습 서비스처럼 "나"를 중심에 둡니다.
///   서비스 막대 → 나의 자리(칭호 · 별명 · 날짜 · 모은 귤 · 이달 현황) → 지금, 제주(3D + 지금 값)
///   → 오늘의 탐구(지난 · 오늘 · 다음) → 골라서 탐구 → 이벤트 · 바람귤 말풍선
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

const topics = [
  (id: 'wind', icon: Icons.air, label: '바람', color: AppColors.wind),
  (id: 'sun', icon: Icons.wb_sunny_outlined, label: '햇빛', color: AppColors.sun),
  (id: 'sea', icon: Icons.waves, label: '바다', color: AppColors.sea),
  (
    id: 'mountain',
    icon: Icons.terrain_outlined,
    label: '한라산',
    color: AppColors.mountain,
  ),
  (
    id: 'space',
    icon: Icons.satellite_alt_outlined,
    label: '우주',
    color: AppColors.space,
  ),
];

const _interestIcons = <InterestField, IconData>{
  InterestField.wind: Icons.air,
  InterestField.sunlight: Icons.wb_sunny_outlined,
  InterestField.seaWater: Icons.waves,
  InterestField.life: Icons.eco_outlined,
  InterestField.nature: Icons.terrain_outlined,
  InterestField.space: Icons.satellite_alt_outlined,
};

/// 주제마다 지도 위 작은 칩: 제목 · 큰 값 · 작은 설명 + 바람귤 한마디. 값이 없으면 "—".
({String title, String big, String small, String say}) bubbleFor(
  String topic,
  JejuNow? d,
) {
  final c = d?.coast, h = d?.hallasan, s = d?.sea, sky = d?.sky, iss = d?.iss;
  switch (topic) {
    case 'wind':
      return (
        title: '지금 제주 바람',
        big: num1(c?.wind, ' m/s'),
        small: '${c?.windDir != null ? compassName(c!.windDir!) : '—'}쪽에서 불어와요',
        say: (c?.wind ?? 0) >= 4 ? '풍력발전기가 힘차게 돌 바람이야!' : '살랑살랑, 풍차가 쉬엄쉬엄 돌아.',
      );
    case 'sun':
      if (d?.solarMj != null) {
        return (
          title: '제주 관측소 햇빛',
          big: num1(d!.solarMj, ' MJ/㎡', 2),
          small: '${d.solarObservedAt ?? ''} · 기상청 ASOS',
          say: '최근 한 시간 동안 땅에 닿은 햇빛 에너지야!',
        );
      }
      return (
        title: '오늘의 해',
        big: sky?.sunrise ?? '—',
        small: '해 짐 ${sky?.sunset ?? '—'}',
        say: '해가 높을수록 햇빛 전기가 많이 생겨!',
      );
    case 'sea':
      return (
        title: '제주항 바다',
        big: num1(s?.tideCm, ' cm', 0),
        small: tideTrendLabel(s?.tideTrend),
        say: '바다는 하루에 두 번 숨을 쉬듯 들어왔다 나가.',
      );
    case 'mountain':
      if (d?.mountainAws?.temp != null) {
        return (
          title: '윗세오름 실측 기온',
          big: num1(d!.mountainAws!.temp, '℃'),
          small: '${d.mountainAws!.observedAt ?? ''} · 기상청 AWS',
          say: '높이 올라갈수록 왜 추워질까?',
        );
      }
      return (
        title: '한라산 꼭대기',
        big: num1(h?.temp, '℃'),
        small: '제주시는 ${num1(c?.temp, '℃')}',
        say: '높이 올라갈수록 왜 추워질까?',
      );
    default:
      return (
        title: '우주 집(ISS)',
        big: iss != null ? '${iss.altitudeKm.round()} km' : '—',
        small: '달 나이 ${num1(sky?.moonAge, '일')}',
        say: '사람이 사는 우주 집이 지금도 지구를 돌고 있어!',
      );
  }
}

/// 이 기기 기록으로 정하는 칭호(일기 일수) — 웹과 같은 규칙.
String titleOf(int days) =>
    days >= 7 ? '바람 연구원' : (days >= 3 ? '꼬마 기상캐스터' : '새싹 탐구원');

String kstToday(DateTime at) {
  final k = at.toUtc().add(const Duration(hours: 9));
  const days = '월화수목금토일';
  return '${k.month}월 ${k.day}일 ${days[k.weekday - 1]}요일';
}

class _HomeScreenState extends State<HomeScreen> {
  String topic = 'wind';

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([scope.now, scope.diary, scope.activity]),
      builder: (context, _) {
        final data = scope.now.data;
        final at = data != null
            ? DateTime.tryParse(data.updatedAt) ?? DateTime.now()
            : DateTime.now();
        return SafeArea(
          child: RefreshIndicator(
            color: AppColors.orange,
            onRefresh: scope.now.load,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 24),
              children: [
                const _TopBar(),
                const SizedBox(height: 10),
                DemoBanner(data: data, showClock: true),
                const _MySpot(),
                const SizedBox(height: 8),
                const _InterestSummary(),
                const SizedBox(height: 14),
                _NowPanel(
                  data: data,
                  topic: topic,
                  onTopic: (t) => setState(() => topic = t),
                ),
                const SizedBox(height: 14),
                ValueListenableBuilder<String>(
                  valueListenable: crewPick,
                  builder: (_, _, _) => _TodayLessons(at: at),
                ),
                const SizedBox(height: 14),
                const _ChooseGrid(),
                const SizedBox(height: 14),
                const _EventAndBubble(),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar();

  @override
  Widget build(BuildContext context) {
    final tab = AppScope.of(context).tab;
    Widget pill(IconData icon, String label, String path) => Padding(
      padding: const EdgeInsets.only(right: 6),
      child: Material(
        color: Colors.white,
        shape: const StadiumBorder(side: BorderSide(color: AppColors.line)),
        child: InkWell(
          customBorder: const StadiumBorder(),
          onTap: () => WebPageScreen.open(
            context,
            title: label,
            url: '${Config.webUrl}$path',
            hideSiteNavigation: true,
            hideAppBarTitle: true,
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 16, color: AppColors.orange),
                const SizedBox(width: 4),
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Expanded(
              child: Align(
                alignment: Alignment.centerLeft,
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        Brand.name,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                          color: AppColors.ink,
                        ),
                      ),
                      Text(
                        Brand.englishName,
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.2,
                          color: AppColors.muted,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            _RoundIcon(icon: Icons.menu_rounded, onTap: () => tab.value = 4),
          ],
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              pill(Icons.science_outlined, '미래 연구소', '/labs'),
              pill(Icons.track_changes_outlined, '오늘의 도전', '/missions'),
            ],
          ),
        ),
        const SizedBox(height: 12),
      ],
    );
  }
}

class _RoundIcon extends StatelessWidget {
  const _RoundIcon({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white.withValues(alpha: 0.8),
    shape: const CircleBorder(),
    child: InkWell(
      customBorder: const CircleBorder(),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(9),
        child: Icon(icon, color: AppColors.brown, size: 22),
      ),
    ),
  );
}

/// 나의 자리: 바람귤 프로필 · 칭호 · 별명 · 오늘 날짜 · 모은 귤 · 이달의 나의 현황.
class _MySpot extends StatelessWidget {
  const _MySpot();

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final diary = scope.diary;
    final checks = checkPredictions(diary.entries);
    final hits = checks.where((c) => c.hit).length;
    final oranges = appOranges(
      diary.entries,
      missions: scope.activity.mission.length,
    ); // 웹과 같은 귤 규칙(models/oranges.dart)
    return SoftCard(
      color: AppColors.side,
      child: Column(
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  '나의 탐구 친구',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
                ),
              ),
              TextButton.icon(
                key: const ValueKey('profile-settings'),
                onPressed: () => editMateProfile(context),
                icon: const Icon(Icons.edit_outlined, size: 15),
                label: const Text('프로필 편집', style: TextStyle(fontSize: 11)),
              ),
            ],
          ),
          Row(
            children: [
              const ActiveCrewTile(size: 56, showBackground: false),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text.rich(
                      TextSpan(
                        style: const TextStyle(
                          fontSize: 13,
                          color: AppColors.muted,
                        ),
                        children: [
                          const TextSpan(text: '오늘은 '),
                          TextSpan(
                            text: kstToday(DateTime.now()),
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: AppColors.ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 6),
                    if (diary.student != null)
                      Text(
                        diary.student!.nickname,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                        ),
                      )
                    else
                      ValueListenableBuilder<String>(
                        valueListenable: mateName,
                        builder: (context, name, _) => Text(
                          displayMateName(crewPick.value, name),
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    const SizedBox(height: 4),
                    Tag(
                      '칭호 · ${titleOf(diary.entries.length)}',
                      bg: Colors.white,
                      border: AppColors.orange,
                    ),
                  ],
                ),
              ),
              InkWell(
                key: const ValueKey('open-treasure'),
                borderRadius: BorderRadius.circular(16),
                onTap: () => TreasureScreen.open(context),
                child: Column(
                  children: [
                    const Text('🍊', style: TextStyle(fontSize: 19)),
                    const Text(
                      '모은 귤',
                      style: TextStyle(fontSize: 11, color: AppColors.muted),
                    ),
                    Text(
                      '$oranges개',
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                    const Text(
                      '보물 상자 ›',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppColors.orangeDeep,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ValueListenableBuilder<String>(
            valueListenable: crewPick,
            builder: (_, id, _) {
              final crew = crewById(id);
              return Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 9,
                ),
                decoration: BoxDecoration(
                  color: crew.color.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text.rich(
                  TextSpan(
                    style: const TextStyle(fontSize: 12, color: AppColors.ink),
                    children: [
                      TextSpan(
                        text: crew.line1,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      TextSpan(text: '\n${crew.line2}'),
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              gradient: orangeGradient,
              borderRadius: BorderRadius.circular(18),
            ),
            child: DefaultTextStyle(
              style: const TextStyle(
                fontFamily: 'GmarketSans',
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 14,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '이달의 나의 현황',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Expanded(child: Text('탐구 노트 ${diary.entries.length}일')),
                      Text('바람 예측 $hits/${checks.length} 맞힘'),
                    ],
                  ),
                  const SizedBox(height: 8),
                  for (final item in [
                    (
                      label: '자연 도감',
                      count: scope.activity.chapter.length,
                      total: scope.chapters.length,
                      color: const Color(0xFF71B84A),
                    ),
                    (
                      label: '오늘의 도전',
                      count: scope.activity.mission.length,
                      total: ActivityProgress.missionTotal,
                      color: AppColors.orangeDeep,
                    ),
                    (
                      label: '놀이터',
                      count: scope.activity.play.length,
                      total: ActivityProgress.playTotal,
                      color: const Color(0xFF9B77D4),
                    ),
                  ])
                    Padding(
                      padding: const EdgeInsets.only(top: 5),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              '${item.label} ${item.count}/${item.total}',
                              style: const TextStyle(fontSize: 12),
                            ),
                          ),
                          SizedBox(
                            width: 76,
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(99),
                              child: LinearProgressIndicator(
                                value: item.total == 0
                                    ? 0
                                    : (item.count / item.total)
                                          .clamp(0, 1)
                                          .toDouble(),
                                minHeight: 6,
                                color: item.color,
                                backgroundColor: Colors.white70,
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
        ],
      ),
    );
  }
}

class _InterestSummary extends StatelessWidget {
  const _InterestSummary();

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final scores = _interestScores(scope);
    return SoftCard(
      padding: EdgeInsets.zero,
      child: Material(
        color: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        clipBehavior: Clip.antiAlias,
        child: ExpansionTile(
          leading: const Icon(Icons.explore_outlined, color: AppColors.brown),
          title: const Text(
            '나의 탐구 성향',
            style: TextStyle(fontWeight: FontWeight.w900),
          ),
          subtitle: Padding(
            padding: const EdgeInsets.only(top: 6, bottom: 3),
            child: Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                for (final field in InterestField.values)
                  Tooltip(
                    message: interestInfo[field]!.label,
                    child: Icon(
                      _interestIcons[field],
                      size: 17,
                      color: Color(interestInfo[field]!.color),
                    ),
                  ),
              ],
            ),
          ),
          childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
          children: [
            SizedBox(
              height: 180,
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final center = Offset(
                    constraints.maxWidth / 2,
                    constraints.maxHeight / 2,
                  );
                  const iconRadius = 70.0;
                  const iconSize = 20.0;
                  return Stack(
                    children: [
                      Positioned.fill(
                        child: CustomPaint(
                          painter: _InterestRadarPainter(scores),
                        ),
                      ),
                      for (var i = 0; i < InterestField.values.length; i++)
                        Positioned(
                          left:
                              center.dx +
                              iconRadius *
                                  math.cos((-90 + i * 60) * math.pi / 180) -
                              iconSize / 2,
                          top:
                              center.dy +
                              iconRadius *
                                  math.sin((-90 + i * 60) * math.pi / 180) -
                              iconSize / 2,
                          child: Icon(
                            _interestIcons[InterestField.values[i]]!,
                            size: iconSize,
                            color: Color(
                              interestInfo[InterestField.values[i]]!.color,
                            ),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ),
            const SizedBox(height: 6),
            OutlinedButton.icon(
              onPressed: () => showDialog<void>(
                context: context,
                builder: (_) => const _InterestDialog(),
              ),
              icon: const Icon(Icons.chevron_right),
              label: const Text('자세히 보기 · 맞춤 추천'),
            ),
          ],
        ),
      ),
    );
  }
}

class _InterestDialog extends StatefulWidget {
  const _InterestDialog();

  @override
  State<_InterestDialog> createState() => _InterestDialogState();
}

class _InterestDialogState extends State<_InterestDialog> {
  int tab = 0;

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final scores = _interestScores(scope);
    final recommendations = _interestRecommendations(scope);
    return AlertDialog(
      backgroundColor: Colors.white,
      surfaceTintColor: Colors.transparent,
      title: const Text('나의 탐구 성향'),
      content: SizedBox(
        width: 420,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SegmentedButton<int>(
                segments: const [
                  ButtonSegment(value: 0, label: Text('나의 탐구 분석')),
                  ButtonSegment(value: 1, label: Text('맞춤 탐구 추천')),
                ],
                selected: {tab},
                onSelectionChanged: (value) =>
                    setState(() => tab = value.first),
              ),
              const SizedBox(height: 12),
              if (tab == 0) ...[
                for (final field in InterestField.values)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.cream,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Icon(
                                _interestIcons[field],
                                size: 18,
                                color: Color(interestInfo[field]!.color),
                              ),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  interestInfo[field]!.label,
                                  style: TextStyle(
                                    color: Color(interestInfo[field]!.color),
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ),
                              Text(
                                '${scores[field]!.normalized}%',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '시스템 ${scores[field]!.systemCount} · 자기 보고 ${scores[field]!.selfReportCount}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.muted,
                            ),
                          ),
                          Text(
                            '유효 활동 ${scores[field]!.validActivityCount} · ${scores[field]!.isRepresentative ? '기록 충분' : '기록 부족'}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                const Text(
                  '기록 기반 탐색 요약이며 심리검사나 능력 평가가 아니에요. 실제 체험 여부는 확인하지 않아요.',
                  style: TextStyle(fontSize: 12, color: AppColors.muted),
                ),
              ] else if (recommendations.isEmpty)
                const Padding(
                  padding: EdgeInsets.all(16),
                  child: Text('추천할 미완료 활동이 없어요.'),
                )
              else
                for (final recommendation in recommendations)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Icon(
                      Icons.lightbulb_outline,
                      color: Color(interestInfo[recommendation.field]!.color),
                    ),
                    title: Text('${recommendation.label} 살펴보기'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () async {
                      final navigator = Navigator.of(context);
                      navigator.pop();
                      if (recommendation.chapterId case final id?) {
                        final chapter = scope.chapters
                            .where((item) => item.id == id)
                            .firstOrNull;
                        if (chapter != null) {
                          await navigator.push<void>(
                            MaterialPageRoute<void>(
                              builder: (_) => WebPageScreen(
                                title: chapter.title,
                                url: '${Config.webUrl}/jeju/${chapter.id}',
                                hideSiteNavigation: true,
                                hideAppBarTitle: true,
                              ),
                            ),
                          );
                        }
                      } else {
                        await navigator.push<void>(
                          MaterialPageRoute<void>(
                            builder: (_) => WebPageScreen(
                              title: recommendation.label,
                              url: '${Config.webUrl}${recommendation.path}',
                            ),
                          ),
                        );
                      }
                    },
                  ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('닫기'),
        ),
      ],
    );
  }
}

Map<InterestField, InterestScore> _interestScores(AppScope scope) => {
  for (final field in InterestField.values)
    field: scoreInterest(
      field,
      chapters: scope.activity.chapter,
      missions: scope.activity.mission,
      playLog: scope.activity.playLog,
      diary: scope.diary.entries,
    ),
};

List<({InterestField field, String label, String? chapterId, String path})>
_interestRecommendations(AppScope scope) {
  final recommendations =
      <({InterestField field, String label, String? chapterId, String path})>[];
  for (final field in InterestField.values) {
    final info = interestInfo[field]!;
    final chapterId = info.chapters
        .where((id) => !scope.activity.chapter.containsKey(id))
        .firstOrNull;
    final playId = field == InterestField.wind
        ? 'windmill'
        : field == InterestField.space
        ? 'iss'
        : null;
    final done = playId != null
        ? scope.activity.play.containsKey(playId)
        : chapterId == null;
    if (done) continue;
    final label = info.label;
    recommendations.add((
      field: field,
      label: label,
      chapterId: chapterId,
      path: playId == 'iss' ? '/play/iss' : '/play/windmill',
    ));
  }
  return recommendations;
}

class _InterestRadarPainter extends CustomPainter {
  const _InterestRadarPainter(this.scores);
  final Map<InterestField, InterestScore> scores;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    const radius = 48.0;
    Offset point(int index, double r) {
      final angle = (-90 + index * 60) * 3.141592653589793 / 180;
      return center + Offset(r * math.cos(angle), r * math.sin(angle));
    }

    final outline = Paint()
      ..color = AppColors.line
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    for (final ratio in [1.0, 2 / 3, 1 / 3]) {
      final path = Path()
        ..moveTo(point(0, radius * ratio).dx, point(0, radius * ratio).dy);
      for (var i = 1; i < InterestField.values.length; i++) {
        final next = point(i, radius * ratio);
        path.lineTo(next.dx, next.dy);
      }
      path.close();
      canvas.drawPath(path, outline);
    }
    final axis = Paint()
      ..color = AppColors.line
      ..strokeWidth = 1;
    for (var i = 0; i < InterestField.values.length; i++) {
      final end = point(i, radius);
      canvas.drawLine(center, end, axis);
    }
    final path = Path();
    for (var i = 0; i < InterestField.values.length; i++) {
      final field = InterestField.values[i];
      final position = point(i, radius * scores[field]!.normalized / 100);
      if (i == 0) {
        path.moveTo(position.dx, position.dy);
      } else {
        path.lineTo(position.dx, position.dy);
      }
    }
    path.close();
    final fill = Paint()
      ..color = AppColors.orange.withValues(alpha: 0.3)
      ..style = PaintingStyle.fill;
    final stroke = Paint()
      ..color = AppColors.orangeDeep
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;
    canvas.drawPath(path, fill);
    canvas.drawPath(path, stroke);
  }

  @override
  bool shouldRepaint(_InterestRadarPainter oldDelegate) => true;
}

/// 지금, 제주: 3D 판(지도 안쪽 반투명 주제 단추 + 작은 값 칩) + 지금 제주 썸네일.
class _NowPanel extends StatelessWidget {
  const _NowPanel({
    required this.data,
    required this.topic,
    required this.onTopic,
  });
  final JejuNow? data;
  final String topic;
  final ValueChanged<String> onTopic;

  @override
  Widget build(BuildContext context) {
    final windDirection = topic == 'wind' && data?.coast?.windDir != null
        ? '${compassName(data!.coast!.windDir!)}풍'
        : null;
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  '지금, 제주',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                ),
              ),
              TextButton.icon(
                onPressed: () => WebPageScreen.open(
                  context,
                  title: '제주 지도 · 시간 여행',
                  url: '${Config.webUrl}/map',
                  hideAppBarTitle: true,
                ),
                icon: const Icon(Icons.open_in_new, size: 15),
                label: const Text('3D 지도 보기', style: TextStyle(fontSize: 12)),
              ),
            ],
          ),
          const Padding(
            padding: EdgeInsets.only(bottom: 8),
            child: Text(
              '제주 관측 자료를 3D 지도로 살펴봐요.',
              style: TextStyle(fontSize: 12, color: AppColors.muted),
            ),
          ),
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: SizedBox(
              height: 380,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: WebFrame(
                      url:
                          '${Config.webUrl}/embed/jeju3d?topic=$topic&panel=0&q=low',
                    ),
                  ),
                  Positioned(
                    top: 10,
                    left: 10,
                    right: 10,
                    child: Center(
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.35),
                          borderRadius: BorderRadius.circular(99),
                        ),
                        child: SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              for (final x in topics)
                                GestureDetector(
                                  onTap: () => onTopic(x.id),
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 180),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 4,
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: topic == x.id
                                          ? Colors.white
                                          : Colors.transparent,
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          x.icon,
                                          size: 12,
                                          color: topic == x.id
                                              ? x.color
                                              : Colors.white,
                                        ),
                                        const SizedBox(width: 2),
                                        Text(
                                          x.label,
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            color: topic == x.id
                                                ? AppColors.ink
                                                : Colors.white,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    left: 8,
                    right: 8,
                    bottom: 8,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.76),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Row(
                              children: [
                                CrewTile(
                                  id: 'gyul',
                                  size: 28,
                                  showBackground: false,
                                ),
                                SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    '바다 · 땅 · 한라산 꼭대기를 눌러 봐!',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            Wrap(
                              alignment: WrapAlignment.center,
                              spacing: 6,
                              children: [
                                for (final item in [
                                  (
                                    label: '에너지',
                                    path: '/labs/energy',
                                    color: AppColors.wind,
                                  ),
                                  (
                                    label: '우주',
                                    path: '/labs/space',
                                    color: AppColors.space,
                                  ),
                                  (
                                    label: '바이오',
                                    path: '/labs/bio',
                                    color: AppColors.sea,
                                  ),
                                ])
                                  OutlinedButton(
                                    onPressed: () => WebPageScreen.open(
                                      context,
                                      title: item.label,
                                      url: '${Config.webUrl}${item.path}',
                                      hideSiteNavigation: true,
                                      hideAppBarTitle: true,
                                    ),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: item.color,
                                      backgroundColor: AppColors.surface,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                      ),
                                      textStyle: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                      ),
                                      side: BorderSide(
                                        color: item.color.withValues(
                                          alpha: 0.5,
                                        ),
                                      ),
                                    ),
                                    child: Text(item.label),
                                  ),
                              ],
                            ),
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
          if (windDirection != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Text(
                '바람 방향 · $windDirection',
                style: const TextStyle(fontSize: 12, color: AppColors.muted),
              ),
            ),
          const Text('지금 제주는', style: TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            childAspectRatio: 2.4,
            crossAxisSpacing: 8,
            children: [
              ValueRow(
                icon: Icons.air,
                color: AppColors.wind,
                label: '바람',
                value: num1(data?.coast?.wind, ' m/s'),
              ),
              ValueRow(
                icon: Icons.thermostat,
                color: AppColors.orangeDeep,
                label: '기온',
                value: num1(data?.coast?.temp, '℃'),
              ),
              ValueRow(
                icon: Icons.cloud_outlined,
                color: const Color(0xFF5B8FB0),
                label: '하늘',
                value: data?.coast?.skyLabel ?? '—',
              ),
              ValueRow(
                icon: Icons.terrain_outlined,
                color: AppColors.mountain,
                label: '한라산',
                value: num1(data?.hallasan?.temp, '℃'),
              ),
              ValueRow(
                icon: Icons.waves,
                color: AppColors.sea,
                label: '물 높이',
                value: num1(data?.sea?.tideCm, ' cm', 0),
              ),
              ValueRow(
                icon: Icons.nightlight_outlined,
                color: AppColors.space,
                label: '달 나이',
                value: num1(data?.sky?.moonAge, '일'),
              ),
            ],
          ),
          const Text(
            Brand.sources,
            style: TextStyle(fontSize: 11, color: AppColors.muted),
          ),
        ],
      ),
    );
  }
}

/// 오늘의 탐구: 지난 · 오늘 · 다음 장. 오늘 장이 크고 주황, 바람귤이 걸터앉음.
class _TodayLessons extends StatelessWidget {
  const _TodayLessons({required this.at});
  final DateTime at;

  @override
  Widget build(BuildContext context) {
    final chapters = AppScope.of(context).chapters;
    // 고른 친구 주제의 장 중에서 날마다 바뀜(없으면 전체)
    final mine = chapters
        .where((c) => crewOfChapter[c.id] == crewPick.value)
        .toList();
    Chapter day(int n) =>
        chapterOfDay(mine.isEmpty ? chapters : mine, at.add(Duration(days: n)));
    final today = day(0);
    Widget small(String tag, Chapter c) => Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.inner),
        onTap: () => WebPageScreen.open(
          context,
          title: c.title,
          url: '${Config.webUrl}/jeju/${c.id}',
          hideSiteNavigation: true,
          hideAppBarTitle: true,
        ),
        child: Container(
          height: 170,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: AppColors.cream,
            borderRadius: BorderRadius.circular(AppRadius.inner),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Tag(tag),
              const SizedBox(height: 8),
              Text(
                '제${c.no}장',
                style: const TextStyle(fontSize: 11, color: AppColors.muted),
              ),
              Text(
                c.title,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  height: 1.3,
                ),
              ),
              const Spacer(),
              Container(
                width: 30,
                height: 30,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.chevron_right, color: AppColors.orange),
              ),
            ],
          ),
        ),
      ),
    );
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionTitle(title: '오늘의 탐구', sub: '다시 봐도 괜찮아요'),
          InkWell(
            borderRadius: BorderRadius.circular(AppRadius.inner),
            onTap: () => WebPageScreen.open(
              context,
              title: today.title,
              url: '${Config.webUrl}/jeju/${today.id}',
              hideSiteNavigation: true,
              hideAppBarTitle: true,
            ),
            child: Container(
              constraints: const BoxConstraints(minHeight: 190),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: orangeGradient,
                borderRadius: BorderRadius.circular(AppRadius.inner),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          children: [
                            const Tag(
                              '오늘 탐구',
                              bg: Color(0x40FFFFFF),
                              fg: Colors.white,
                            ),
                            Tag(
                              '제${today.no}장',
                              bg: Colors.transparent,
                              fg: Colors.white,
                              border: const Color(0x99FFFFFF),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          width: 220,
                          child: Text(
                            today.question,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 13,
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          today.title,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 18,
                            vertical: 9,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.brown,
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: const Text(
                            '탐구하기',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  CrewTile(
                    id: crewOfChapter[today.id] ?? 'sprout',
                    size: 90,
                    fullBody: true,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              small('지난 탐구', day(-1)),
              const SizedBox(width: 10),
              small('다음 탐구', day(1)),
            ],
          ),
        ],
      ),
    );
  }
}

/// 골라서 탐구: 둥근 아이콘 단추 6개.
class _ChooseGrid extends StatelessWidget {
  const _ChooseGrid();

  @override
  Widget build(BuildContext context) {
    final tab = AppScope.of(context).tab;
    final items = [
      (
        icon: Icons.edit_note,
        label: '탐구 노트',
        color: AppColors.orangeDeep,
        onTap: () => tab.value = 3,
      ),
      (
        icon: Icons.rocket_launch_outlined,
        label: '우주 집 잡기',
        color: AppColors.space,
        onTap: () => WebPageScreen.open(
          context,
          title: '우주 집 잡기',
          url: '${Config.webUrl}/play/iss',
        ),
      ),
      (
        icon: Icons.air,
        label: '풍차 돌리기',
        color: AppColors.wind,
        onTap: () => WebPageScreen.open(
          context,
          title: '풍차 돌리기',
          url: '${Config.webUrl}/play/windmill',
        ),
      ),
      (
        icon: Icons.track_changes,
        label: '오늘의 도전',
        color: const Color(0xFFD64545),
        onTap: () => WebPageScreen.open(
          context,
          title: '오늘의 도전',
          url: '${Config.webUrl}/missions',
        ),
      ),
      (
        icon: Icons.science_outlined,
        label: '미래 연구소',
        color: AppColors.sea,
        onTap: () => WebPageScreen.open(
          context,
          title: '미래 연구소',
          url: '${Config.webUrl}/labs',
        ),
      ),
      (
        icon: Icons.menu_book_outlined,
        label: '자연 도감',
        color: const Color(0xFFA0602A),
        onTap: () => tab.value = 1,
      ),
    ];
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionTitle(title: '골라서 탐구', sub: '더 해 보고 싶다면!'),
          GridView.count(
            crossAxisCount: 3,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            childAspectRatio: 1.05,
            children: [
              for (final it in items)
                Material(
                  color: AppColors.butter,
                  borderRadius: BorderRadius.circular(20),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(20),
                    onTap: it.onTap,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        IconDot(icon: it.icon, color: it.color, size: 44),
                        const SizedBox(height: 6),
                        Text(
                          it.label,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 이벤트 카드(오늘 밤 우주 집) + 바람귤 말풍선.
class _EventAndBubble extends StatelessWidget {
  const _EventAndBubble();

  @override
  Widget build(BuildContext context) {
    final tab = AppScope.of(context).tab;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.card),
            onTap: () => WebPageScreen.open(
              context,
              title: '우주 집 잡기',
              url: '${Config.webUrl}/play/iss',
            ),
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(AppRadius.card),
                gradient: const LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0xFFCFE3FF), Color(0xFFE9F1FF)],
                ),
              ),
              child: const Column(
                children: [
                  IconDot(icon: Icons.public, color: AppColors.space, size: 40),
                  SizedBox(height: 6),
                  Text(
                    '오늘 밤 우주 집 찾기',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF2B3A8F),
                    ),
                  ),
                  SizedBox(height: 4),
                  Text(
                    '제주 하늘을 지나가는 시각을\n알아보고 잡아 봐요!',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12, color: Color(0xFF4B5B8F)),
                  ),
                  CrewTile(id: 'banjjak', size: 70, fullBody: true),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              GestureDetector(
                onTap: () => tab.value = 3,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: const Color(0xFFF0C9AD),
                      width: 2,
                    ),
                  ),
                  child: const Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(
                          text: '내일 바람 예측',
                          style: TextStyle(
                            color: AppColors.orangeDeep,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        TextSpan(
                          text: '은\n탐구 노트에서 할 수 있어! ›',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13),
                  ),
                ),
              ),
              const ActiveCrewTile(size: 90, fullBody: true),
            ],
          ),
        ),
      ],
    );
  }
}

class CrewFace extends StatelessWidget {
  const CrewFace({super.key, required this.id, required this.size, this.bg});
  final String id;
  final double size;
  final Color? bg;

  @override
  Widget build(BuildContext context) => CrewTile(id: id, size: size);
}

/// 닉네임 바꾸기 창(학급 닉네임과 같은 검사)
Future<void> editMateProfile(BuildContext context) async {
  final ctrl = TextEditingController(
    text: mateName.value == mateNameDefault ? '' : mateName.value,
  );
  var draft = crewPick.value;
  String? err;
  await showDialog<void>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, setLocal) => AlertDialog(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        title: const Text('프로필 편집'),
        content: SizedBox(
          width: math.min(MediaQuery.sizeOf(context).width - 48, 420),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextField(
                  key: const ValueKey('profile-name-field'),
                  controller: ctrl,
                  maxLength: 10,
                  decoration: InputDecoration(
                    labelText: '프로필명',
                    errorText: err,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  '탐구 친구',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                CrewPicker(
                  value: draft,
                  onChanged: (id) => setLocal(() {
                    final previousName = crewById(draft).name;
                    final usesDefaultName =
                        ctrl.text.trim().isEmpty ||
                        ctrl.text.trim() == previousName;
                    draft = id;
                    if (usesDefaultName) ctrl.text = crewById(id).name;
                  }),
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('취소'),
          ),
          FilledButton(
            onPressed: () {
              final v = ctrl.text.trim();
              final problem = v.isEmpty ? null : nicknameProblem(v);
              if (problem != null) return setLocal(() => err = problem);
              pickCrew(draft);
              saveMateName(v);
              Navigator.pop(context);
            },
            child: const Text('저장'),
          ),
        ],
      ),
    ),
  );
  ctrl.dispose();
}

Future<void> editMateName(BuildContext context) async {
  final ctrl = TextEditingController(
    text: mateName.value == mateNameDefault ? '' : mateName.value,
  );
  String? err;
  await showDialog<void>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, setLocal) => AlertDialog(
        title: const Text('바람귤 친구 닉네임'),
        content: TextField(
          key: const ValueKey('mate-name-field'),
          controller: ctrl,
          autofocus: true,
          maxLength: 10,
          decoration: InputDecoration(
            hintText: '새 닉네임',
            errorText: err,
            helperText: '이름 · 사는 곳은 적지 않아요.',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('취소'),
          ),
          FilledButton(
            key: const ValueKey('mate-name-save'),
            onPressed: () {
              final v = ctrl.text.trim();
              final problem = v.isEmpty ? null : nicknameProblem(v);
              if (problem != null) return setLocal(() => err = problem);
              saveMateName(v.isEmpty ? crewById(crewPick.value).name : v);
              Navigator.pop(context);
            },
            child: const Text('저장'),
          ),
        ],
      ),
    ),
  );
  ctrl.dispose();
}
