import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../app_scope.dart';
import '../models/chapter.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/mascot.dart';

/// 제주 자연 교과서 12장 — 웹 /jeju 를 앱으로 옮김. 바다(0m)에서 우주까지.
class ChaptersScreen extends StatelessWidget {
  const ChaptersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final chapters = AppScope.of(context).chapters;
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          const PageHeader(title: '제주 교과서', sub: '제주에서만 배울 수 있는 자연 이야기 12장', mood: MascotMood.think),
          for (final c in chapters)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.card),
                onTap: () => ChapterDetailScreen.open(context, c),
                child: SoftCard(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      Container(
                        width: 52,
                        height: 52,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(16)),
                        child: Text(
                          '${c.no}',
                          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: AppColors.orangeDeep),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(c.title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 2),
                            Text(c.question, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                          ],
                        ),
                      ),
                      const Icon(Icons.chevron_right, color: AppColors.orange),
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

/// 한 장: 큰 질문 → 내 생각 먼저 → 나이별 이야기 → 이름 붙이기 → 제주 이야기(출처) → 해 보기 → 미래 연결.
class ChapterDetailScreen extends StatefulWidget {
  const ChapterDetailScreen({super.key, required this.chapter});
  final Chapter chapter;

  static Future<void> open(BuildContext context, Chapter c) => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ChapterDetailScreen(chapter: c)));

  @override
  State<ChapterDetailScreen> createState() => _ChapterDetailScreenState();
}

class _ChapterDetailScreenState extends State<ChapterDetailScreen> {
  String age = 'g34';
  bool thought = false;

  Widget section(IconData icon, String title, Widget body) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              IconDot(icon: icon, color: AppColors.orangeDeep, size: 32),
              const SizedBox(width: 8),
              Expanded(
                child: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
          const SizedBox(height: 10),
          body,
        ],
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final c = widget.chapter;
    return Scaffold(
      appBar: AppBar(title: Text('제${c.no}장 ${c.title}')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(gradient: orangeGradient, borderRadius: BorderRadius.circular(AppRadius.card)),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Tag('제${c.no}장 · 큰 질문', bg: const Color(0x40FFFFFF), fg: Colors.white),
                      const SizedBox(height: 8),
                      Text(
                        c.question,
                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, height: 1.4, color: Colors.white),
                      ),
                    ],
                  ),
                ),
                const Mascot(size: 80, mood: MascotMood.think),
              ],
            ),
          ),
          const SizedBox(height: 12),
          if (!thought)
            section(
              Icons.lightbulb_outline,
              '먼저 내 생각',
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('정답을 보기 전에, 왜 그럴지 친구와 한 가지씩 말해 봐요.'),
                  const SizedBox(height: 10),
                  FilledButton(onPressed: () => setState(() => thought = true), child: const Text('생각했어요! 이야기 보기')),
                ],
              ),
            )
          else ...[
            section(
              Icons.auto_stories_outlined,
              '이야기',
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ChoiceChips(items: [for (final a in ages) (key: a.key, emoji: '', label: a.label)], value: age, onChanged: (v) => setState(() => age = v)),
                  const SizedBox(height: 10),
                  Text(c.story[age] ?? '', style: TextStyle(fontSize: age == 'k' ? 18 : 16, height: 1.6)),
                ],
              ),
            ),
            section(Icons.label_outline, '이름 붙이기', Text(c.science, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
            section(
              Icons.landscape_outlined,
              '제주 이야기',
              Column(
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
                          label: Text('출처 · ${s.label}', style: const TextStyle(fontSize: 12)),
                          onPressed: () => launchUrl(Uri.parse(s.url), mode: LaunchMode.externalApplication),
                        ),
                    ],
                  ),
                ],
              ),
            ),
            section(
              Icons.back_hand_outlined,
              '해 보기 · ${c.activityTitle} (${c.activityMinutes}분)',
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (final (i, s) in c.activitySteps.indexed)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text('${i + 1}. $s', style: const TextStyle(height: 1.5)),
                    ),
                ],
              ),
            ),
            section(Icons.rocket_launch_outlined, '미래 연결', Text('${c.future}\n\n이어지는 직업 · ${c.career}', style: const TextStyle(height: 1.5))),
          ],
        ],
      ),
    );
  }
}
