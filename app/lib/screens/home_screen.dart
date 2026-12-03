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
      listenable: Listenable.merge([scope.now, scope.diary]),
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
                DemoBanner(data: data),
                _MySpot(at: at),
                const SizedBox(height: 14),
                _NowPanel(
                  data: data,
                  topic: topic,
                  onTopic: (t) => setState(() => topic = t),
                ),
                const SizedBox(height: 14),
                _TodayLessons(at: at),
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
    Widget pill(IconData icon, String label, int to) => Padding(
      padding: const EdgeInsets.only(right: 6),
      child: Material(
        color: Colors.white,
        shape: const StadiumBorder(),
        child: InkWell(
          customBorder: const StadiumBorder(),
          onTap: () => tab.value = to,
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
            Container(
              padding: const EdgeInsets.fromLTRB(6, 4, 14, 4),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(99),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Mascot(size: 32),
                  SizedBox(width: 2),
                  Text(
                    Brand.name,
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: AppColors.orange,
                    ),
                  ),
                ],
              ),
            ),
            const Spacer(),
            _RoundIcon(icon: Icons.notifications_none_rounded, onTap: () {}),
            const SizedBox(width: 6),
            _RoundIcon(icon: Icons.menu_rounded, onTap: () => tab.value = 4),
          ],
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              pill(Icons.edit_note, '탐구 노트', 2),
              pill(Icons.menu_book_outlined, '제주 자연 도감', 1),
              pill(Icons.celebration_outlined, '바람귤 놀이터', 3),
            ],
          ),
        ),
        const SizedBox(height: 12),
        const _CrewHero(),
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
  const _MySpot({required this.at});
  final DateTime at;

  @override
  Widget build(BuildContext context) {
    final diary = AppScope.of(context).diary;
    final checks = checkPredictions(diary.entries);
    final hits = checks.where((c) => c.hit).length;
    final oranges =
        diary.entries.length * 10 + hits * 5; // 일기 하루 10개 · 예측 맞히면 5개
    return SoftCard(
      color: AppColors.side,
      child: Column(
        children: [
          Row(
            children: [
              Container(
                width: 92,
                height: 92,
                decoration: const BoxDecoration(
                  color: AppColors.peach,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                // 고른 탐구 친구 얼굴(홈 '누구랑 탐구할까?'와 연동)
                child: ValueListenableBuilder<int>(
                  valueListenable: crewPick,
                  builder: (_, i, _) =>
                      CrewFace(id: _crew[i].$1, size: 92, bg: AppColors.peach),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Tag(
                      '칭호 · ${titleOf(diary.entries.length)}',
                      bg: Colors.white,
                      border: AppColors.orange,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      diary.student?.nickname ?? '바람귤 친구',
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    Text.rich(
                      TextSpan(
                        style: const TextStyle(
                          fontSize: 13,
                          color: AppColors.muted,
                        ),
                        children: [
                          const TextSpan(text: '오늘은 '),
                          TextSpan(
                            text: kstToday(at),
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: AppColors.ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Column(
                children: [
                  const Text('🍊', style: TextStyle(fontSize: 26)),
                  const Text(
                    '모은 귤',
                    style: TextStyle(fontSize: 11, color: AppColors.muted),
                  ),
                  Text(
                    '$oranges개',
                    style: const TextStyle(fontWeight: FontWeight.w900),
                  ),
                ],
              ),
            ],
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
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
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
    final t = topics.firstWhere((x) => x.id == topic);
    final b = bubbleFor(topic, data);
    final glass = Colors.black.withValues(alpha: 0.4);
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionTitle(
            title: '지금, 제주',
            sub: '오늘의 실제 데이터로 움직이는 3D',
            trailing: Tag(
              data != null
                  ? '${data!.isDemo ? '데모' : '실제 관측'} · ${data!.clock}'
                  : '불러오는 중',
              bg: AppColors.cream,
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
                      url: '${Config.webUrl}/embed/jeju3d?topic=$topic',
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
                                      horizontal: 10,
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
                                          size: 14,
                                          color: topic == x.id
                                              ? AppColors.ink
                                              : Colors.white,
                                        ),
                                        const SizedBox(width: 3),
                                        Text(
                                          x.label,
                                          style: TextStyle(
                                            fontSize: 12,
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
                    top: 56,
                    left: 10,
                    child: IgnorePointer(
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 7,
                        ),
                        decoration: BoxDecoration(
                          color: glass,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: BoxDecoration(
                                color: t.color,
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              b.title,
                              style: const TextStyle(
                                fontSize: 11,
                                color: Colors.white70,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              b.big,
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    left: 10,
                    right: 10,
                    bottom: 10,
                    child: IgnorePointer(
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 7,
                        ),
                        decoration: BoxDecoration(
                          color: glass,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          '🍊 ${b.say}  ·  ${b.small}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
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
    Chapter day(int n) => chapterOfDay(chapters, at.add(Duration(days: n)));
    final today = day(0);
    final pct = today.no / chapters.length;
    Widget small(String tag, Chapter c) => Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.inner),
        onTap: () => ChapterDetailScreen.open(context, c),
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
          SectionTitle(
            title: '오늘의 탐구',
            sub: '다시 봐도 괜찮아요',
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                SizedBox(
                  width: 60,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(9),
                    child: LinearProgressIndicator(
                      value: pct,
                      minHeight: 8,
                      color: AppColors.orange,
                      backgroundColor: AppColors.peach,
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  '${(pct * 100).round()}%',
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    color: AppColors.orangeDeep,
                  ),
                ),
              ],
            ),
          ),
          InkWell(
            borderRadius: BorderRadius.circular(AppRadius.inner),
            onTap: () => ChapterDetailScreen.open(context, today),
            child: Container(
              height: 190,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: orangeGradient,
                borderRadius: BorderRadius.circular(AppRadius.inner),
              ),
              child: Stack(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Tag(
                            '오늘 탐구',
                            bg: Color(0x40FFFFFF),
                            fg: Colors.white,
                          ),
                          const SizedBox(width: 6),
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
                      const Spacer(),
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
                  const Positioned(
                    right: -6,
                    bottom: -10,
                    child: Mascot(size: 110, mood: MascotMood.wow),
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
        onTap: () => tab.value = 2,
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
                  Mascot(size: 70, mood: MascotMood.wow),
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
                onTap: () => tab.value = 2,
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
              const Mascot(size: 110, mood: MascotMood.think),
            ],
          ),
        ),
      ],
    );
  }
}

/// 제주 탐구 5인방(숨비 · 살랑 · 뀰 · 반짝 · 돌돌) 전신 그림(투명 배경) + 대표 뀰의 2줄 말풍선.
const _crew = [
  ('sumbi', '숨비', Color(0xFF2B7BB9), '바닷물이 쑥 들어왔다 쏙 나가요!', '지금은 밀물일까, 썰물일까?'),
  ('sallang', '살랑', Color(0xFF3A9BD5), '후~ 바람 친구가 놀러 왔어!', '오늘은 살랑살랑일까, 쌩쌩일까?'),
  ('gyul', '뀰', Color(0xFFE8621A), '안녕! 오늘 제주는 어때?', '같이 보고, 적고, 놀라 보자!'),
  ('banjjak', '반짝', Color(0xFF5560C8), '저 위에 우주 집이 날아가!', '오늘 밤 달님은 어떤 모양일까?'),
  ('doldol', '돌돌', Color(0xFF5D5D66), '영차영차, 높이 올라가 보자!', '한라산 꼭대기는 더 추울까?'),
];

/// 위: 고른 친구 한 명(전신) + 2줄 말풍선. 아래: 친구 고르기 5개(하나만 강조, 이름은 여기만).
class _CrewHero extends StatefulWidget {
  const _CrewHero();

  @override
  State<_CrewHero> createState() => _CrewHeroState();
}

class _CrewHeroState extends State<_CrewHero> {
  int get _pick => crewPick.value;

  @override
  Widget build(BuildContext context) {
    final (id, _, color, line1, line2) = _crew[_pick];
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFBF5EA),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  color.withValues(alpha: 0.14),
                  const Color(0xFFFFF6E6),
                ],
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Image.asset(
                  'assets/images/crew_$id.png',
                  key: ValueKey(id),
                  height: 140,
                  fit: BoxFit.contain,
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: 36),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            line1,
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              height: 1.3,
                            ),
                          ),
                          Text(
                            line2,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w300,
                              height: 1.3,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            '누구랑 탐구할까?',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: AppColors.muted,
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (final (i, (cid, name, c, _, _)) in _crew.indexed) ...[
                if (i > 0) const SizedBox(width: 6),
                Expanded(
                  child: Semantics(
                    selected: i == _pick,
                    button: true,
                    label: '$name 고르기',
                    child: GestureDetector(
                      onTap: () => setState(() => crewPick.value = i),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 150),
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        decoration: BoxDecoration(
                          color: i == _pick
                              ? Colors.white
                              : Colors.white.withValues(alpha: 0.6),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            color: i == _pick ? c : Colors.transparent,
                            width: 2.5,
                          ),
                        ),
                        child: Column(
                          children: [
                            // 얼굴: 원 안에 수모 꼭대기부터 턱까지(전신 그림을 작게 놓고 아래는 가림)
                            CrewFace(
                              id: cid,
                              size: 46,
                              bg: c.withValues(alpha: 0.12),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              name,
                              maxLines: 1,
                              softWrap: false,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: i == _pick ? c : AppColors.ink,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}

/// 고른 탐구 친구(0~4, 기본 뀰). 홈 친구 고르기와 프로필 얼굴이 같이 바뀌어요.
final crewPick = ValueNotifier<int>(2);

/// 원형 프로필: 전신 그림을 위(머리) 기준으로 키워 수모~턱만 꽉 차게(웹 data/crew.ts FACE 와 같은 값)
const _face = {
  'sumbi': (1.55, 0.0),
  'sallang': (1.7, 0.12),
  'gyul': (1.65, 0.0),
  'banjjak': (1.55, 0.0),
  'doldol': (1.6, 0.0),
};

class CrewFace extends StatelessWidget {
  const CrewFace({
    super.key,
    required this.id,
    required this.size,
    required this.bg,
  });
  final String id;
  final double size;
  final Color bg;

  @override
  Widget build(BuildContext context) {
    final (s, top) = _face[id] ?? (1.6, 0.0);
    return ClipOval(
      child: Container(
        width: size,
        height: size,
        color: bg,
        child: Transform.translate(
          offset: Offset(0, -top * s * size),
          child: Transform.scale(
            scale: s,
            alignment: Alignment.topCenter,
            child: Image.asset(
              'assets/images/crew_$id.png',
              width: size,
              height: size,
              fit: BoxFit.contain,
              alignment: Alignment.topCenter,
            ),
          ),
        ),
      ),
    );
  }
}
