// 궁금증 카드 상자 — 웹 components/WonderBox.tsx 와 같은 흐름.
// 카드를 고르거나(모든 나이) 짧게 물어보면(저학년 · 고학년, 40자까지) 도감 이야기 안에서 2줄로 답해요.
// 'AI로 말투 다듬기'를 켜면 답 문장만 서버 /ai/polish 로(횟수 제한 · 본인 키 없음). 안 되면 원래 문장 그대로.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show rootBundle;

import '../app_scope.dart';
import '../art.dart';
import '../models/chapter.dart';
import '../models/crew.dart';
import '../models/wonder.dart';
import 'crew_card.dart';
import 'helper_card.dart';
import '../theme.dart';
import 'common.dart';

class WonderBox extends StatefulWidget {
  const WonderBox({super.key, required this.chapters, this.first, this.wonders, this.onOpen});
  final List<Chapter> chapters;
  final String? first;

  /// 테스트용. 없으면 assets/data/wonders.json 을 읽어요.
  final Wonders? wonders;
  final void Function(Chapter c)? onOpen;

  @override
  State<WonderBox> createState() => _WonderBoxState();
}

class _WonderBoxState extends State<WonderBox> {
  Wonders? wonders;
  String band = 'low';
  WonderCard? card;
  int n = 0; // 답이 바뀔 때마다 늘려서 등장 모션
  final ask = TextEditingController();
  bool useAi = false;
  final Map<String, List<String>?> polished = {};
  String aiNote = '';

  @override
  void initState() {
    super.initState();
    wonders = widget.wonders;
    if (wonders == null) {
      rootBundle.loadString('assets/data/wonders.json').then((s) {
        if (mounted) setState(() => wonders = Wonders.fromJson(jsonDecode(s) as Map<String, dynamic>));
      });
    }
  }

  @override
  void dispose() {
    ask.dispose();
    super.dispose();
  }

  String get storyKey => bands.firstWhere((b) => b.key == band).story;
  Chapter? chapterOf(WonderCard? w) => w == null ? null : widget.chapters.where((c) => c.id == w.chapter).firstOrNull;

  void pick(WonderCard? w) {
    setState(() {
      card = w;
      n++;
    });
    _polish();
  }

  void submit() {
    final w = wonders;
    if (w == null || ask.text.trim().isEmpty) return;
    final found = askWonder(ask.text, w.cards);
    ask.clear(); // 물어본 글은 남기지 않아요
    pick(found);
  }

  Future<void> _polish() async {
    final w = card;
    final c = chapterOf(w);
    if (!useAi || w == null || c == null) return;
    final key = '${w.chapter}|$band';
    if (polished.containsKey(key)) return;
    final lines = wonderLines(c, storyKey, wonders!.fallback);
    List<String>? out;
    var note = '';
    try {
      final r = await AppScope.of(context).api.polishCards(storyKey, [for (var i = 0; i < lines.length; i++) (id: '${w.chapter}-$i', text: lines[i])]);
      if (r.mode == 'ai' && r.texts.isNotEmpty) {
        out = [for (var i = 0; i < lines.length; i++) r.texts['${w.chapter}-$i'] ?? lines[i]];
      } else {
        note = 'AI를 쓸 수 없어서 검토한 문장 그대로 보여 줘요. (${r.reason.isEmpty ? '이유 모름' : r.reason})';
      }
    } catch (e) {
      note = 'AI를 쓸 수 없어서 검토한 문장 그대로 보여 줘요. ($e)';
    }
    if (!mounted) return;
    setState(() {
      polished[key] = out;
      aiNote = note;
    });
  }

  @override
  Widget build(BuildContext context) {
    final w = wonders;
    if (w == null) return const SizedBox.shrink();
    final cards = [...w.cards]..sort((a, b) => (b.chapter == widget.first ? 1 : 0) - (a.chapter == widget.first ? 1 : 0));
    final c = chapterOf(card);
    final base = card == null ? w.fallback : wonderLines(c, storyKey, w.fallback);
    final aiLines = useAi && card != null ? polished['${card!.chapter}|$band'] : null;
    final lines = (aiLines ?? base).take(2).toList();
    final crew = (card != null ? crewOfChapter[card!.chapter] : null) ?? 'sprout';

    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionTitle(title: '궁금증 카드', sub: band == 'kid' ? '선생님과 함께 카드를 골라 봐요' : '고르거나 짧게 물어봐 · 도감 이야기로 2줄'),
          ChoiceChips(
            items: [for (final b in bands) (key: b.key, emoji: '', label: b.label)],
            value: band,
            onChanged: (v) {
              setState(() => band = v);
              _polish();
            },
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 168,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: cards.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (context, i) {
                final x = cards[i];
                final ch = chapterOf(x);
                if (ch == null) return const SizedBox.shrink();
                final on = card?.chapter == x.chapter;
                return PopIn(
                  index: i,
                  child: SizedBox(
                    width: 150,
                    child: Material(
                      color: AppColors.cream,
                      clipBehavior: Clip.antiAlias,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                        side: on ? const BorderSide(color: AppColors.orange, width: 3) : BorderSide.none,
                      ),
                      child: InkWell(
                        key: ValueKey('wonder-${x.chapter}'),
                        onTap: () => pick(x),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AspectRatio(
                              aspectRatio: 8 / 5,
                              child: ArtSlot(slot: artSlot('wonder', x.chapter), fallbackSvg: 'assets/jeju/${x.chapter}.svg', emoji: ch.emoji),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(8),
                              child: Text(ch.question, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, height: 1.35)),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          if (band != 'kid') ...[
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    key: const ValueKey('wonder-ask'),
                    controller: ask,
                    maxLength: maxAsk,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (_) => submit(),
                    decoration: const InputDecoration(hintText: '예: 제주 돌에는 왜 구멍이 있어?', counterText: '', isDense: true),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(key: const ValueKey('wonder-send'), onPressed: submit, child: const Text('물어보기')),
              ],
            ),
          ],
          AnimatedSwitcher(
            duration: MediaQuery.maybeDisableAnimationsOf(context) ?? false ? Duration.zero : const Duration(milliseconds: 280),
            transitionBuilder: (child, a) => FadeTransition(
              opacity: a,
              child: SlideTransition(position: Tween(begin: const Offset(0, 0.08), end: Offset.zero).animate(a), child: child),
            ),
            child: n == 0
                ? const SizedBox(height: 8)
                : Container(
                    key: ValueKey(n),
                    margin: const EdgeInsets.only(top: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(18)),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            _Bounce(child: CrewTile(id: crew, size: 56)),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('${crewById(crew).name}${c != null ? ' · 제${c.no}장 ${c.title}' : ''}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: AppColors.orange)),
                                  for (final l in lines) Text(l, style: TextStyle(fontSize: band == 'kid' ? 18 : 15, height: 1.45)),
                                  if (c != null && band != 'kid')
                                    Container(
                                      margin: const EdgeInsets.only(top: 6),
                                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
                                      child: Text('핵심 요약 · ${c.science}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.brown)),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        if (c != null) ...[
                          HelperCard(kind: 'wonder', mascot: crew, topic: c.question, facts: [...base, '이름 붙이기: ${c.science}']),
                          Wrap(
                            crossAxisAlignment: WrapCrossAlignment.center,
                            spacing: 8,
                            children: [
                              if (widget.onOpen != null) TextButton(onPressed: () => widget.onOpen!(c), child: const Text('도감에서 더 보기 →')),
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Switch(
                                    key: const ValueKey('wonder-ai'),
                                    value: useAi,
                                    onChanged: (v) {
                                      setState(() => useAi = v);
                                      _polish();
                                    },
                                  ),
                                  const Text('AI로 말투 다듬기', style: TextStyle(fontSize: 12)),
                                ],
                              ),
                            ],
                          ),
                          if (aiLines != null) const Text('🤖 AI가 다듬은 말이에요 · 내용은 도감 문장 그대로', style: TextStyle(fontSize: 12, color: AppColors.muted)),
                          if (useAi && aiLines == null && aiNote.isNotEmpty) Text(aiNote, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                        ],
                      ],
                    ),
                  ),
          ),
          const SizedBox(height: 6),
          const Text('물어본 글은 저장하지 않고, AI에도 보내지 않아요.', style: TextStyle(fontSize: 11, color: AppColors.muted)),
        ],
      ),
    );
  }
}

/// 답이 나올 때 친구 얼굴이 통 튀어요(웹 .boing).
class _Bounce extends StatelessWidget {
  const _Bounce({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.maybeDisableAnimationsOf(context) ?? false) return child;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 600),
      curve: Curves.elasticOut,
      builder: (context, t, child) => Transform.scale(scale: 0.7 + 0.3 * t, child: child),
      child: child,
    );
  }
}
