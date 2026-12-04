import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/models/oranges.dart';

void main() {
  test('연속 일수', () {
    expect(longestStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05']), 3);
    expect(longestStreak([]), 0);
  });
  test('도전 + 노트 일수 + 맞힘 + 7일 연속 보너스 (웹과 같은 규칙)', () {
    final week = [for (var i = 1; i <= 7; i++) '2026-12-0$i'];
    expect(orangeCount(missions: 2, diaryDates: week, hits: 1), 2 + 7 + 1 + 3);
    expect(orangeCount(missions: 0, diaryDates: ['2026-12-01', '2026-12-01'], hits: 0), 1);
  });
  test('보상 단계', () {
    expect(opened(4), isEmpty);
    expect(opened(10).map((r) => r.at), [5, 10]);
    expect(nextReward(10)?.at, 20);
    expect(nextReward(50), isNull);
  });
}
