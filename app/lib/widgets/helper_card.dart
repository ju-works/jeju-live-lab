// AI 도우미 카드(채팅 아님) — 웹 components/HelperCard.tsx 와 같은 흐름.
// 단추를 누르면 서버 /ai/helper 가 '사실'(검토한 문장 · 오늘 관측값) 안에서 {제목 · 설명 · 팁} 카드 하나를 만들어요.
// 키는 서버에만. 서버가 실패하면 정해진 카드(rule), 서버에 못 닿으면 앱이 같은 규칙으로 정해진 카드를 만들어요.
import 'package:flutter/material.dart';

import '../api/api_client.dart';
import '../app_scope.dart';
import '../theme.dart';
import 'crew_card.dart';

const _button = {'note': '오늘 관찰 한마디 받기', 'book': '한눈에 정리 카드', 'wonder': '설명 카드 만들기'};

class HelperCard extends StatefulWidget {
  const HelperCard({super.key, required this.kind, required this.mascot, required this.topic, required this.facts});
  final String kind, mascot, topic;
  final List<String> facts;

  @override
  State<HelperCard> createState() => _HelperCardState();
}

class _HelperCardState extends State<HelperCard> {
  HelperResult? card;
  bool busy = false;

  @override
  void didUpdateWidget(HelperCard old) {
    super.didUpdateWidget(old);
    // 내용이 바뀌면 처음부터
    if (old.kind != widget.kind || old.topic != widget.topic || old.facts.join('|') != widget.facts.join('|')) card = null;
  }

  Future<void> make() async {
    setState(() => busy = true);
    HelperResult r;
    try {
      r = await AppScope.of(context).api.aiHelper(kind: widget.kind, mascot: widget.mascot, topic: widget.topic, facts: widget.facts);
    } catch (e) {
      r = helperFallback(widget.kind, widget.topic, widget.facts, '$e');
    }
    if (mounted) {
      setState(() {
        card = r;
        busy = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = card;
    if (c == null) {
      return Align(
        alignment: Alignment.centerLeft,
        child: TextButton.icon(
          key: ValueKey('helper-${widget.kind}'),
          onPressed: busy ? null : make,
          icon: const Icon(Icons.auto_awesome, size: 16),
          label: Text(busy ? '만드는 중…' : _button[widget.kind] ?? '카드 만들기'),
        ),
      );
    }
    return Container(
      key: ValueKey('helper-card-${c.mode}'),
      width: double.infinity,
      margin: const EdgeInsets.only(top: 6),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFAF2),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFF3E2CC)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CrewTile(id: widget.mascot, size: 44),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(c.title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                    Text(c.body, style: const TextStyle(fontSize: 14, height: 1.4)),
                    Text('💡 ${c.tip}', style: const TextStyle(fontSize: 13, color: AppColors.orangeDeep, height: 1.4)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            c.mode == 'ai' ? '🤖 AI가 만든 카드예요 · 내용은 앱의 사실(도감 · 관측값) 안에서만' : '정해진 카드예요 (${c.reason.isEmpty ? 'AI 없이' : c.reason})',
            style: const TextStyle(fontSize: 11, color: AppColors.muted),
          ),
        ],
      ),
    );
  }
}
