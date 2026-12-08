import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_scope.dart';
import '../art.dart';
import '../config.dart';
import '../models/chapter.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../models/crew.dart';
import '../widgets/crew_card.dart';
import '../widgets/helper_card.dart';
import '../widgets/web_frame.dart';
import '../widgets/wonder_box.dart';

String activityArtFor(String text) {
  const mappings = <String, String>{
    '준비': 'step-assemble',
    '세워': 'step-build',
    '부채질': 'step-feel-wind',
    '바람': 'step-feel-wind',
    '물': 'step-water-experiment',
    '비교': 'step-compare',
    '예측': 'step-predict',
    '적어': 'step-record',
    '기록': 'step-draw-record',
    '그림': 'step-draw-record',
    '사진': 'step-photograph',
    '찾': 'step-locate',
    '표시': 'step-locate',
    '관찰': 'step-observe',
    '하늘 상태': 'step-observe',
    '별': 'step-stargaze',
    '우주': 'step-stargaze',
    '부어': 'step-water-experiment',
    '실험': 'step-experiment',
    '측정': 'step-measure',
    '길이': 'step-measure-leaf',
    '곤충': 'step-observe-insect',
    '소리': 'step-listen-nature',
    '모아': 'step-collect-rocks',
    '쌓': 'step-build',
    '분류': 'step-sort',
    '조사': 'step-research',
    '검색': 'step-search-online',
    '설명': 'step-explain-chart',
    '발표': 'step-present',
    '가족': 'step-share',
    '이야기': 'step-share',
  };
  for (final entry in mappings.entries) {
    if (text.contains(entry.key)) return entry.value;
  }
  return 'step-observe';
}

/// 제주 자연 도감 12장 — 장별 그림과 장 번호 · 제목 · 큰 질문.
class ChaptersScreen extends StatelessWidget {
  const ChaptersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final chapters = AppScope.of(context).chapters;
    final today = chapterOfDay(chapters, DateTime.now());
    final wide = MediaQuery.sizeOf(context).width >= 600;
    return SafeArea(
      child: CustomScrollView(
        slivers: [
          const SliverPadding(
            padding: EdgeInsets.fromLTRB(16, 12, 16, 0),
            sliver: SliverToBoxAdapter(
              child: PageHeader(
                title: '제주 자연 도감',
                sub: '바다(0m)에서 우주까지, 제주 자연 이야기 12장',
                crewId: 'sprout',
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  onPressed: () => WebPageScreen.open(
                    context,
                    title: '제주 자연 도감',
                    url: '${Config.webUrl}/jeju',
                  ),
                  icon: const Icon(Icons.open_in_new, size: 18),
                  label: const Text('최신 도감 화면 열기'),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
              child: ListenableBuilder(
                listenable: AppScope.of(context).activity,
                builder: (context, _) {
                  final activity = AppScope.of(context).activity;
                  return Text(
                    '도감 ${activity.chapter.length}/${chapters.length}장 읽었어요',
                    textAlign: TextAlign.right,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.muted,
                      fontWeight: FontWeight.w700,
                    ),
                  );
                },
              ),
            ),
          ),
          // 궁금증 카드: 고르거나 짧게 물어보면 도감 이야기로 2줄 답(웹 /jeju 와 같음)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            sliver: SliverToBoxAdapter(
              child: WonderBox(
                chapters: chapters,
                first: today.id,
                onOpen: (c) => ChapterDetailScreen.open(context, c),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
            sliver: SliverGrid.builder(
              itemCount: chapters.length,
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: wide ? 3 : 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 0.78,
              ),
              itemBuilder: (context, i) => PopIn(
                index: i,
                child: _ChapterCard(
                  chapter: chapters[i],
                  today: chapters[i].id == today.id,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChapterCard extends StatelessWidget {
  const _ChapterCard({required this.chapter, required this.today});
  final Chapter chapter;
  final bool today;

  @override
  Widget build(BuildContext context) {
    final c = chapter;
    final activity = AppScope.of(context).activity;
    return ListenableBuilder(
      listenable: activity,
      builder: (context, _) {
        final done = activity.chapter.containsKey(c.id);
        return Material(
          color: AppColors.cream,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.inner),
            side: today
                ? const BorderSide(color: AppColors.orange, width: 3)
                : BorderSide.none,
          ),
          child: InkWell(
            onTap: () => ChapterDetailScreen.open(context, c),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Stack(
                  children: [
                    AspectRatio(
                      aspectRatio: 8 / 5,
                      child: ArtSlot(
                        slot: artSlot('chapter', c.id),
                        fallbackSvg: 'assets/jeju/${c.id}.svg',
                        emoji: c.emoji,
                      ),
                    ),
                    Positioned(
                      left: 8,
                      top: 8,
                      child: Tag('제${c.no}장', bg: const Color(0xE6FFFFFF)),
                    ),
                    if (today)
                      const Positioned(
                        left: 8,
                        bottom: 8,
                        child: Tag(
                          '오늘의 한 장',
                          bg: AppColors.orange,
                          fg: Colors.white,
                        ),
                      ),
                    if (done)
                      const Positioned(
                        right: 8,
                        top: 8,
                        child: CircleAvatar(
                          radius: 14,
                          backgroundColor: AppColors.orange,
                          child: Icon(
                            Icons.check,
                            color: AppColors.brown,
                            size: 18,
                          ),
                        ),
                      ),
                  ],
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        c.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          height: 1.3,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        c.question,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.muted,
                          height: 1.4,
                        ),
                      ),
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

/// 도감 한 장: 맨 위 그림, 아래는 단계(질문 → 이야기 → 제주 이야기 → 해 보기 → 미래 연결)를 한 번에 하나씩.
class ChapterDetailScreen extends StatefulWidget {
  const ChapterDetailScreen({super.key, required this.chapter});
  final Chapter chapter;

  static Future<void> open(BuildContext context, Chapter c) => Navigator.of(
    context,
  ).push(MaterialPageRoute(builder: (_) => ChapterDetailScreen(chapter: c)));

  @override
  State<ChapterDetailScreen> createState() => _ChapterDetailScreenState();
}

const _steps = [
  (label: '질문', icon: Icons.lightbulb_outline),
  (label: '이야기', icon: Icons.auto_stories_outlined),
  (label: '제주', icon: Icons.label_outline),
  (label: '해 보기', icon: Icons.back_hand_outlined),
  (label: '미래', icon: Icons.rocket_launch_outlined),
];

/// 단계마다 바람귤 한마디(중간 응원) — 웹 ChapterView 와 같은 문장.
const _cheers = [
  '정답보다 내 생각이 먼저야. 틀려도 괜찮아!',
  '이야기를 읽었어! 잘하고 있어.',
  '벌써 절반을 넘었어. 진짜 제주 이야기야.',
  '이제 직접 해 볼 차례! 거의 다 왔어.',
  '한 장 끝! 오늘 배운 것이 제주의 미래와 이어져.',
];

class _ChapterDetailScreenState extends State<ChapterDetailScreen> {
  String age = 'g34';
  int step = 0;

  Widget _body(Chapter c) {
    switch (step) {
      case 0:
        return const Text(
          '정답을 보기 전에, 왜 그럴지 친구와 한 가지씩 말해 봐요.',
          style: TextStyle(fontSize: 16, height: 1.5),
        );
      case 1:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ChoiceChips(
              items: [
                for (final a in ages) (key: a.key, emoji: '', label: a.label),
              ],
              value: age,
              onChanged: (v) {
                setState(() => age = v);
              },
            ),
            const SizedBox(height: 4),
            Text(
              c.story[age] ?? '',
              style: TextStyle(fontSize: age == 'k' ? 20 : 16, height: 1.6),
            ),
            if (age != 'k') ...[
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.cream,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Text.rich(
                  TextSpan(
                    children: [
                      const TextSpan(
                        text: '이름 붙이기 · ',
                        style: TextStyle(color: AppColors.muted),
                      ),
                      TextSpan(
                        text: c.science,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 8),
              HelperCard(
                kind: 'book',
                mascot: crewOfChapter[c.id] ?? 'sprout',
                topic: c.title,
                facts: [
                  c.story[age] ?? '',
                  '이름 붙이기: ${c.science}',
                  if (c.jejuFacts.isNotEmpty) c.jejuFacts.first,
                ].where((f) => f.isNotEmpty).toList(),
              ),
            ],
          ],
        );
      case 2:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final f in c.jejuFacts)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Text('· $f', style: const TextStyle(height: 1.5)),
              ),
            const SizedBox(height: 4),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final s in c.sources)
                  ActionChip(
                    backgroundColor: AppColors.tile,
                    label: Text(
                      '출처 · ${s.label}',
                      style: const TextStyle(fontSize: 12),
                    ),
                    onPressed: () => launchUrl(
                      Uri.parse(s.url),
                      mode: LaunchMode.externalApplication,
                    ),
                  ),
              ],
            ),
          ],
        );
      case 3:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${c.activityTitle} (${c.activityMinutes}분)',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: c.activitySteps.length == 1
                    ? 1
                    : c.activitySteps.length == 2
                    ? 2
                    : c.activitySteps.length == 4
                    ? 2
                    : 3,
                crossAxisSpacing: 8,
                mainAxisSpacing: 8,
                childAspectRatio: 0.72,
              ),
              itemCount: c.activitySteps.length,
              itemBuilder: (context, i) {
                final art = activityArtFor(c.activitySteps[i]);
                return Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: [
                      AppColors.cream,
                      const Color(0xFFFFF3E6),
                      const Color(0xFFF0F5FF),
                    ][i % 3],
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x0F1C2327),
                        blurRadius: 10,
                        offset: Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      CircleAvatar(
                        radius: 14,
                        backgroundColor: AppColors.orange,
                        child: Text(
                          '${i + 1}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Expanded(
                        child: Image.asset(
                          'assets/images/cards/activity/step-$art.webp',
                          fit: BoxFit.contain,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        c.activitySteps[i],
                        style: const TextStyle(height: 1.35),
                      ),
                    ],
                  ),
                );
              },
            ),
            const SizedBox(height: 6),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.cream,
                borderRadius: BorderRadius.circular(16),
              ),
              child: const Text.rich(
                TextSpan(
                  children: [
                    TextSpan(
                      text: '가족과 함께 · ',
                      style: TextStyle(
                        fontWeight: FontWeight.w800,
                        color: AppColors.orangeDeep,
                      ),
                    ),
                    TextSpan(text: '집에 가서 오늘 알게 된 것을 가족에게 한 가지 말해 봐요.'),
                  ],
                ),
              ),
            ),
          ],
        );
      default:
        return Text(
          '${c.future}\n\n이어지는 일 · ${c.career}',
          style: const TextStyle(fontSize: 16, height: 1.5),
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.chapter;
    final last = step == _steps.length - 1;
    return Scaffold(
      appBar: AppBar(title: Text('제주 자연 도감 · 제${c.no}장')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        children: [
          // 맨 위: 그 장 그림 + 제목 + 큰 질문
          ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.card),
            child: ColoredBox(
              color: AppColors.panel,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AspectRatio(
                    aspectRatio: 2 / 1,
                    child: ArtSlot(
                      slot: artSlot('chapter', c.id),
                      fallbackSvg: 'assets/jeju/${c.id}.svg',
                      emoji: c.emoji,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          c.title,
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          c.question,
                          style: const TextStyle(fontSize: 16, height: 1.4),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          // 단계 탭
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: AppColors.panel,
              borderRadius: BorderRadius.circular(99),
            ),
            child: Row(
              children: [
                for (final (i, s) in _steps.indexed)
                  Expanded(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(99),
                      onTap: () => setState(() => step = i),
                      child: Container(
                        height: 44,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: step == i
                              ? AppColors.orange
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(99),
                        ),
                        child: Text(
                          s.label,
                          maxLines: 1,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: step == i
                                ? Colors.white
                                : (i < step
                                      ? AppColors.orangeDeep
                                      : AppColors.muted),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SoftCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    IconDot(
                      icon: _steps[step].icon,
                      color: AppColors.orangeDeep,
                      size: 32,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      step == 0
                          ? '먼저 내 생각'
                          : (step == 2
                                ? '제주 이야기'
                                : (step == 4 ? '미래 연결' : _steps[step].label)),
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                // 단계가 바뀔 때 부드럽게(웹 .swap-in)
                AnimatedSwitcher(
                  duration:
                      MediaQuery.maybeDisableAnimationsOf(context) ?? false
                      ? Duration.zero
                      : const Duration(milliseconds: 280),
                  transitionBuilder: (child, a) => FadeTransition(
                    opacity: a,
                    child: SlideTransition(
                      position: Tween(
                        begin: const Offset(0, 0.05),
                        end: Offset.zero,
                      ).animate(a),
                      child: child,
                    ),
                  ),
                  layoutBuilder: (cur, prev) => Stack(
                    alignment: Alignment.topLeft,
                    children: [...prev, ?cur],
                  ),
                  child: KeyedSubtree(key: ValueKey(step), child: _body(c)),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          // 장의 주제를 안내하는 친구
          Row(
            children: [
              CrewTile(id: crewOfChapter[c.id] ?? 'sprout', size: 40),
              const SizedBox(width: 8),
              Flexible(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.cream,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Text(
                    _cheers[step],
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      color: AppColors.brown,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(minimumSize: const Size(0, 48)),
                onPressed: step == 0 ? null : () => setState(() => step--),
                icon: const Icon(Icons.arrow_back),
                label: const Text('이전'),
              ),
              const Spacer(),
              Text(
                '${step + 1} / ${_steps.length}',
                style: const TextStyle(color: AppColors.muted),
              ),
              const Spacer(),
              FilledButton.icon(
                style: FilledButton.styleFrom(minimumSize: const Size(0, 48)),
                onPressed: last
                    ? () async {
                        await AppScope.of(
                          context,
                        ).activity.markChapterDone(c.id);
                        if (context.mounted) Navigator.of(context).pop();
                      }
                    : () => setState(() => step++),
                icon: Icon(last ? Icons.check : Icons.arrow_forward),
                label: Text(last ? '도감으로' : (step == 0 ? '이야기 열기' : '다음')),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
