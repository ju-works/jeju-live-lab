// 제주 자연 교과서 12장. 내용은 웹의 web/src/data/jeju.ts 를 그대로 옮긴 assets/data/chapters.json 에서 읽습니다.
// (웹 내용을 고치면 tools/export_chapters.mjs 로 다시 만듭니다 — app/README.md)

class Chapter {
  final String id, emoji, title, question, science, future, career, layer, lab;
  final int no;
  final Map<String, String> story; // k · g12 · g34 · g5
  final List<String> jejuFacts;
  final String activityTitle;
  final int activityMinutes;
  final List<String> activitySteps;
  final List<({String label, String url})> sources;

  const Chapter({
    required this.id,
    required this.no,
    required this.emoji,
    required this.title,
    required this.question,
    required this.science,
    required this.future,
    required this.career,
    required this.layer,
    required this.lab,
    required this.story,
    required this.jejuFacts,
    required this.activityTitle,
    required this.activityMinutes,
    required this.activitySteps,
    required this.sources,
  });

  factory Chapter.fromJson(Map<String, dynamic> j) {
    final activity = (j['activity'] as Map).cast<String, dynamic>();
    return Chapter(
      id: j['id'] as String,
      no: j['no'] as int,
      emoji: j['emoji'] as String,
      title: j['title'] as String,
      question: j['question'] as String,
      science: j['science'] as String,
      future: j['future'] as String,
      career: j['career'] as String,
      layer: j['layer'] as String,
      lab: j['lab'] as String,
      story: (j['story'] as Map).map((k, v) => MapEntry(k as String, v as String)),
      jejuFacts: (j['jejuFacts'] as List).cast<String>(),
      activityTitle: activity['title'] as String,
      activityMinutes: activity['minutes'] as int,
      activitySteps: (activity['steps'] as List).cast<String>(),
      sources: [for (final s in (j['sources'] as List)) (label: s['label'] as String, url: s['url'] as String)],
    );
  }
}

/// 한국 날짜로 매일 바뀌는 "오늘의 한 장" (웹 lib/jeju.ts chapterOfDay 와 같은 계산).
Chapter chapterOfDay(List<Chapter> chapters, DateTime at) {
  final kst = at.toUtc().add(const Duration(hours: 9));
  final day = DateTime.utc(kst.year, kst.month, kst.day).millisecondsSinceEpoch ~/ 86400000;
  return chapters[day % chapters.length];
}

const ages = [(key: 'k', label: '4~6세'), (key: 'g12', label: '1~2학년'), (key: 'g34', label: '3~4학년'), (key: 'g5', label: '5학년')];
