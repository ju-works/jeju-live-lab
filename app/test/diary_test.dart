import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/controllers/diary_controller.dart';
import 'package:jeju_live_lab/models/diary.dart';
import 'package:jeju_live_lab/models/now.dart';

// 웹 web/src/lib/diary.test.ts 와 같은 검사(같은 결과가 나와야 웹 · 앱이 같은 일기를 씁니다).
JejuNow demo() => JejuNow.fromJson(jsonDecode(File('assets/data/demo_now.json').readAsStringSync()) as Map<String, dynamic>);

DiaryEntry entry(String date, Map<String, double?> v, {String? sky, String? predict}) =>
    DiaryEntry(date: date, observedAt: '$date 10:00', demo: false, values: {for (final m in valueMeta) m.key: v[m.key]}, sky: sky, predictWind: predict);

void main() {
  test('한국 날짜로 하루를 나눠요', () {
    expect(kstDate(DateTime.utc(2026, 12, 1, 14, 59)), '2026-12-01');
    expect(kstDate(DateTime.utc(2026, 12, 1, 15, 0)), '2026-12-02');
    expect(addDays('2026-12-31', 1), '2027-01-01');
    expect(shortDate('2026-12-02'), '12/2(수)');
  });

  test('오늘 값 자동 기입, 데모면 데모 날짜와 표시', () {
    final e = makeEntry(demo(), DateTime.utc(2026, 12, 5), sky: 'cloudy', note: '  바람이 약했어요  ', predictWind: 'more');
    expect(e.date, '2026-12-01');
    expect(e.demo, isTrue);
    expect(e.values['wind'], 1.0);
    expect(e.values['moon_age'], 22.2);
    expect(e.note, '바람이 약했어요');
  });

  test('같은 날은 하나만 · 일주일 빈칸 · 저장 글자 왕복', () {
    var list = upsertEntry([], entry('2026-12-03', {'temp': 12}));
    list = upsertEntry(list, entry('2026-12-01', {'temp': 10}));
    list = upsertEntry(list, entry('2026-12-03', {'temp': 13}));
    expect(list.map((e) => e.date), ['2026-12-01', '2026-12-03']);
    final week = weekSeries(list, 'temp', '2026-12-03');
    expect(week.length, 7);
    expect(week[6].v, 13);
    expect(week[5].v, isNull);
    expect(parseDiary(encodeDiary(list)).length, 2);
    expect(parseDiary('{망가짐'), isEmpty);
  });

  test('웹과 앱 일기를 날짜별로 합치고 최신 값과 빠진 기록을 보존해요', () {
    final Map<String, double?> appValues = {
      for (final meta in valueMeta) meta.key: null,
    };
    appValues['wind'] = 2;
    appValues['temp'] = 10;
    final Map<String, double?> webValues = {
      for (final meta in valueMeta) meta.key: null,
    };
    webValues['temp'] = 12;
    final appEntry = DiaryEntry(
      date: '2026-12-03',
      observedAt: '2026-12-03 10:00',
      demo: false,
      values: appValues,
      sky: 'clear',
      feel: '바람이 시원했어요',
      predictWind: 'same',
      note: '앱 메모',
    );
    final webEntry = DiaryEntry(
      date: '2026-12-03',
      observedAt: '2026-12-03 11:00',
      demo: false,
      values: webValues,
    );

    final merged = mergeDiaryEntries([appEntry], [webEntry]);

    expect(merged, hasLength(1));
    expect(merged.single.observedAt, '2026-12-03 11:00');
    expect(merged.single.values['temp'], 12);
    expect(merged.single.values['wind'], 2);
    expect(merged.single.sky, 'clear');
    expect(merged.single.feel, '바람이 시원했어요');
    expect(merged.single.predictWind, 'same');
    expect(merged.single.note, '앱 메모');
  });

  test('어제 바람 예측을 오늘 실제 값으로 채점', () {
    final checks = checkPredictions([
      entry('2026-12-01', {'wind': 2}, predict: 'more'),
      entry('2026-12-02', {'wind': 6}, predict: 'same'),
      entry('2026-12-03', {'wind': 6.5}),
      entry('2026-12-05', {'wind': 1}),
    ]);
    expect(checks.length, 2);
    expect(checks[0].result, 'more');
    expect(checks.every((c) => c.hit), isTrue);
  });

  test('규칙 찾기는 3일 이상, 기록에 있는 사실로만', () {
    expect(
      findClues([
        entry('2026-12-01', {'wind': 1}),
      ]),
      isEmpty,
    );
    final clues = findClues([
      entry('2026-12-01', {'wind': 2, 'temp': 15, 'hallasan_temp': 3, 'moon_age': 10, 'water_temp': 18.5}),
      entry('2026-12-02', {'wind': 9, 'temp': 11, 'hallasan_temp': -1, 'moon_age': 11, 'water_temp': 18.4}, sky: 'overcast'),
      entry('2026-12-03', {'wind': 4, 'temp': 13, 'hallasan_temp': 1, 'moon_age': 12, 'water_temp': 18.3}),
    ]).join('\n');
    expect(clues, contains('12/2(수), 9.0 m/s'));
    expect(clues, contains('3일 중 3일은 한라산이 제주시보다 추웠어요'));
    expect(clues, contains('공기 온도는 4.0℃, 바다 온도는 0.2℃'));
  });

  test('학급 코드 · 별명 검사 (서버와 같은 규칙)', () {
    expect(normalizeCode(' abc-def '), 'ABCDEF');
    expect(normalizeCode('ABC12O'), isNull);
    expect(nicknameProblem('바람돌이'), isNull);
    expect(nicknameProblem('01012345678'), isNotNull);
    expect(nicknameProblem('노형동'), isNotNull);
  });

  test('이번 주 달력 · 이어서 적은 날', () {
    expect(weekDates('2026-12-02'), ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
    expect(streakDays(['2026-11-30', '2026-12-01', '2026-12-02'], '2026-12-02'), 3);
    expect(streakDays(['2026-11-30', '2026-12-01'], '2026-12-02'), 2); // 오늘 아직 안 적음
    expect(streakDays(['2026-11-28'], '2026-12-02'), 0);
  });
}
