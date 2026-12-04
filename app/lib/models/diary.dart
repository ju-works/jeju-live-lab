// 나만의 데이터 일기 — 웹 web/src/lib/diary.ts 를 그대로 옮긴 순수 함수들(테스트: test/diary_test.dart).
// 원칙: 받지 못한 값은 null(지어내지 않음), 데모 데이터는 데모 날짜로, 이름·위치는 적지 않음.
import 'dart:convert';
import 'dart:math' as math;

import 'now.dart';

const skyChoices = [
  (key: 'sunny', emoji: '☀️', label: '맑아요'),
  (key: 'cloudy', emoji: '⛅', label: '구름 조금'),
  (key: 'overcast', emoji: '☁️', label: '흐려요'),
  (key: 'rain', emoji: '🌧️', label: '비가 와요'),
  (key: 'snow', emoji: '🌨️', label: '눈이 와요'),
];
const feelChoices = [
  (key: 'cold', emoji: '🥶', label: '추워요'),
  (key: 'cool', emoji: '🙂', label: '선선해요'),
  (key: 'warm', emoji: '😊', label: '따뜻해요'),
  (key: 'hot', emoji: '🥵', label: '더워요'),
];
const predictChoices = [(key: 'more', emoji: '', label: '더 셀 거예요'), (key: 'same', emoji: '', label: '비슷할 거예요'), (key: 'less', emoji: '', label: '더 약할 거예요')];

const noteMax = 60;
const keepDays = 60;
const sameWind = 1.0;

/// 일기에 자동으로 적는 오늘 값 6개.
const valueMeta = [
  (key: 'temp', label: '제주시 기온', unit: '℃', digits: 1),
  (key: 'wind', label: '바람 세기', unit: 'm/s', digits: 1),
  (key: 'humidity', label: '습도', unit: '%', digits: 0),
  (key: 'hallasan_temp', label: '한라산 기온', unit: '℃', digits: 1),
  (key: 'water_temp', label: '바다 수온', unit: '℃', digits: 1),
  (key: 'moon_age', label: '달의 나이', unit: '일', digits: 1),
];

class DiaryEntry {
  final String date; // 한국 날짜 "2026-12-02"
  final String observedAt;
  final bool demo;
  final Map<String, double?> values;
  final String? sky, feel, predictWind;
  final String note;

  const DiaryEntry({
    required this.date,
    required this.observedAt,
    required this.demo,
    required this.values,
    this.sky,
    this.feel,
    this.note = '',
    this.predictWind,
  });

  Map<String, dynamic> toJson() => {
    'date': date,
    'observed_at': observedAt,
    'demo': demo,
    'values': values,
    'sky': sky,
    'feel': feel,
    'note': note,
    'predict_wind': predictWind,
  };

  static DiaryEntry? tryParse(Object? x) {
    if (x is! Map) return null;
    final date = x['date'];
    final values = x['values'];
    if (date is! String || !RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(date) || values is! Map) return null;
    return DiaryEntry(
      date: date,
      observedAt: '${x['observed_at'] ?? ''}',
      demo: x['demo'] == true,
      values: {for (final m in valueMeta) m.key: (values[m.key] is num) ? (values[m.key] as num).toDouble() : null},
      sky: x['sky'] as String?,
      feel: x['feel'] as String?,
      note: '${x['note'] ?? ''}',
      predictWind: x['predict_wind'] as String?,
    );
  }
}

String kstDate(DateTime at) {
  final k = at.toUtc().add(const Duration(hours: 9));
  return '${k.year.toString().padLeft(4, '0')}-${k.month.toString().padLeft(2, '0')}-${k.day.toString().padLeft(2, '0')}';
}

String addDays(String date, int n) => kstDate(DateTime.parse('${date}T00:00:00Z').add(Duration(days: n)).subtract(const Duration(hours: 9)));

/// "2026-12-02" → "12/2(수)"
String shortDate(String date) {
  final d = DateTime.parse('${date}T00:00:00Z');
  const days = '월화수목금토일';
  return '${d.month}/${d.day}(${days[d.weekday - 1]})';
}

Map<String, double?> valuesFromNow(JejuNow now) => {
  'temp': now.coast?.temp,
  'wind': now.coast?.wind,
  'humidity': now.coast?.humidity,
  'hallasan_temp': now.hallasan?.temp,
  'water_temp': now.sea?.waterTemp,
  'moon_age': now.sky?.moonAge,
};

/// 진짜 데이터면 지금 한국 날짜, 데모면 그 데이터를 받은 날짜(데모 값을 오늘 값처럼 적지 않기).
String entryDate(JejuNow now, DateTime at) => now.demoRecorded ?? kstDate(at);

DiaryEntry makeEntry(JejuNow now, DateTime at, {String? sky, String? feel, String note = '', String? predictWind}) {
  final t = note.trim();
  return DiaryEntry(
    date: entryDate(now, at),
    observedAt: now.coast?.observedAt ?? now.updatedAt,
    demo: now.isDemo,
    values: valuesFromNow(now),
    sky: sky,
    feel: feel,
    note: t.length > noteMax ? t.substring(0, noteMax) : t,
    predictWind: predictWind,
  );
}

List<DiaryEntry> upsertEntry(List<DiaryEntry> list, DiaryEntry e) {
  final next = [...list.where((x) => x.date != e.date), e]..sort((a, b) => a.date.compareTo(b.date));
  return next.length > keepDays ? next.sublist(next.length - keepDays) : next;
}

/// end 날짜까지 7일(오래된 날 → end). 웹 weekDates 와 같음
List<String> weekDates(String end) => [for (var i = 0; i < 7; i++) addDays(end, i - 6)];

/// end 부터 거꾸로 이어서 적은 날 수(end 에 기록이 없으면 그 전날부터 셈). 웹 streakDays 와 같음
int streakDays(Iterable<String> dates, String end) {
  final set = dates.toSet();
  var d = set.contains(end) ? end : addDays(end, -1);
  var n = 0;
  while (set.contains(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

List<({String date, double? v})> weekSeries(List<DiaryEntry> list, String key, String endDate) {
  final byDate = {for (final e in list) e.date: e};
  return [for (var i = 0; i < 7; i++) (date: addDays(endDate, i - 6), v: byDate[addDays(endDate, i - 6)]?.values[key])];
}

typedef PredictCheck = ({String date, String predicted, String result, double before, double after, bool hit});

/// 어제 한 "내일 바람" 예측을 다음 날 실제 값으로 채점(자연이 채점).
List<PredictCheck> checkPredictions(List<DiaryEntry> list) {
  final byDate = {for (final e in list) e.date: e};
  final out = <PredictCheck>[];
  for (final e in list) {
    final next = byDate[addDays(e.date, 1)];
    final a = e.values['wind'];
    final b = next?.values['wind'];
    if (e.predictWind == null || next == null || a == null || b == null) continue;
    final diff = b - a;
    final result = diff.abs() < sameWind ? 'same' : (diff > 0 ? 'more' : 'less');
    out.add((date: next.date, predicted: e.predictWind!, result: result, before: a, after: b, hit: result == e.predictWind));
  }
  return out;
}

/// 규칙 찾기 단서: 기록에 있는 사실로만 질문(3일 이상).
List<String> findClues(List<DiaryEntry> list) {
  final clues = <String>[];
  if (list.length < 3) return clues;
  DiaryEntry? extreme(String key, bool max) {
    final w = list.where((e) => e.values[key] != null).toList();
    if (w.length < 3) return null;
    return w.reduce((best, e) => (max ? e.values[key]! > best.values[key]! : e.values[key]! < best.values[key]!) ? e : best);
  }

  final windy = extreme('wind', true);
  if (windy != null) {
    final s = skyChoices.where((c) => c.key == windy.sky).firstOrNull;
    clues.add(
      '바람이 가장 셌던 날은 ${shortDate(windy.date)}, ${windy.values['wind']!.toStringAsFixed(1)} m/s 였어요.'
      '${s != null ? ' 그날 하늘은 ${s.emoji} ${s.label}라고 적었어요. 바람이 센 날 하늘은 늘 그럴까요?' : ' 그날 하늘은 어땠나요?'}',
    );
  }
  final warm = extreme('temp', true);
  final cold = extreme('temp', false);
  if (warm != null && cold != null && warm.date != cold.date) {
    final w = warm.values['temp']!, c = cold.values['temp']!;
    clues.add(
      '가장 따뜻한 날(${shortDate(warm.date)}, ${w.toStringAsFixed(1)}℃)과 가장 추운 날(${shortDate(cold.date)}, ${c.toStringAsFixed(1)}℃)은 ${(w - c).toStringAsFixed(1)}℃ 차이가 나요. 내 느낌 기록과 맞나요?',
    );
  }
  final both = list.where((e) => e.values['temp'] != null && e.values['hallasan_temp'] != null).toList();
  if (both.length >= 3) {
    final colder = both.where((e) => e.values['hallasan_temp']! < e.values['temp']!).length;
    clues.add('${both.length}일 중 $colder일은 한라산이 제주시보다 추웠어요. 왜 높은 곳이 더 추울까요?');
  }
  final moons = list.where((e) => e.values['moon_age'] != null).toList();
  if (moons.length >= 3) {
    final days = DateTime.parse(moons.last.date).difference(DateTime.parse(moons.first.date)).inDays;
    if (days > 0) {
      clues.add(
        '달의 나이는 $days일 동안 ${moons.first.values['moon_age']!.toStringAsFixed(1)}일에서 ${moons.last.values['moon_age']!.toStringAsFixed(1)}일로 바뀌었어요. 하루에 얼마씩 바뀌나요? 다음 보름달은 언제일까요?',
      );
    }
  }
  final water = list.where((e) => e.values['water_temp'] != null && e.values['temp'] != null).toList();
  if (water.length >= 3) {
    double range(Iterable<double> xs) => xs.reduce(math.max) - xs.reduce(math.min);
    final air = range(water.map((e) => e.values['temp']!));
    final sea = range(water.map((e) => e.values['water_temp']!));
    clues.add('기록한 날들 동안 공기 온도는 ${air.toStringAsFixed(1)}℃, 바다 온도는 ${sea.toStringAsFixed(1)}℃ 오르내렸어요. 어느 쪽이 더 천천히 변하나요?');
  }
  return clues;
}

List<DiaryEntry> parseDiary(String? raw) {
  if (raw == null || raw.isEmpty) return [];
  try {
    final data = jsonDecode(raw);
    if (data is! List) return [];
    return data.map(DiaryEntry.tryParse).whereType<DiaryEntry>().toList()..sort((a, b) => a.date.compareTo(b.date));
  } catch (_) {
    return [];
  }
}

String encodeDiary(List<DiaryEntry> list) => jsonEncode([for (final e in list) e.toJson()]);
