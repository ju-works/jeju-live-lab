// 궁금증 카드 — 웹 lib/wonder.ts 와 같은 규칙 · 같은 assets/data/wonders.json.
// 자유 챗봇이 아니에요: 답은 도감 장의 나이별 이야기 앞 두 문장만. 못 찾으면 "선생님께 물어보자".
// 아이가 쓴 글은 저장하지 않고, 서버 · AI 에 보내지 않아요.
import 'chapter.dart';

const maxAsk = 40;

/// 나이 구분(유아 · 저학년 · 고학년) → 도감 이야기 칸(= /ai/polish 의 age)
const bands = [(key: 'kid', label: '유아', story: 'k'), (key: 'low', label: '저학년', story: 'g12'), (key: 'high', label: '고학년', story: 'g34')];

/// 도감 장 → 안내하는 5인방(웹 data/crew.ts CREW_OF_CHAPTER 와 같음)
const crewOfChapter = {
  'haenyeo-tide': 'sumbi', 'spring-water': 'sumbi',
  'offshore-wind': 'sallang', 'solar-island': 'sallang',
  'iss-over-jeju': 'banjjak', 'small-satellite': 'banjjak', 'canopus': 'banjjak',
  'oreum': 'doldol', 'korean-fir': 'doldol', 'basalt-holes': 'doldol', 'gotjawal': 'doldol', 'stone-wall': 'doldol',
};
const crewName = {'sumbi': '숨비', 'sallang': '살랑', 'gyul': '뀰', 'banjjak': '반짝', 'doldol': '돌돌'};

class WonderCard {
  final String chapter;
  final List<String> keywords;
  const WonderCard(this.chapter, this.keywords);
}

class Wonders {
  final List<String> fallback;
  final List<WonderCard> cards;
  const Wonders(this.fallback, this.cards);

  factory Wonders.fromJson(Map<String, dynamic> j) => Wonders(
    (j['fallback'] as List).cast<String>(),
    [for (final c in (j['cards'] as List).cast<Map<String, dynamic>>()) WonderCard(c['chapter'] as String, (c['keywords'] as List).cast<String>())],
  );
}

String normalize(String s) => s.toLowerCase().replaceAll(RegExp(r'[^\p{L}\p{N}]', unicode: true), '');

List<String> sentences(String text) => text.split(RegExp(r'(?<=[.!?])\s+')).map((t) => t.trim()).where((t) => t.isNotEmpty).toList();

/// 답 2줄: 그 장의 나이별 이야기 앞 두 문장(새 사실을 만들지 않아요).
List<String> wonderLines(Chapter? c, String storyKey, List<String> fallback) =>
    c == null ? fallback : sentences(c.story[storyKey] ?? '').take(2).toList();

/// 짧은 질문 → 가장 잘 맞는 카드(맞은 낱말 길이 합이 큰 것). 없으면 null.
WonderCard? askWonder(String text, List<WonderCard> cards) {
  final q = normalize(text.length > maxAsk ? text.substring(0, maxAsk) : text);
  if (q.isEmpty) return null;
  WonderCard? best;
  var bestScore = 0;
  for (final c in cards) {
    var score = 0;
    for (final k in c.keywords) {
      final n = normalize(k);
      if (q.contains(n)) score += n.length;
    }
    if (score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}
