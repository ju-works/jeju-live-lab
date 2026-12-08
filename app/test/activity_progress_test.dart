import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/controllers/activity_progress.dart';
import 'package:jeju_live_lab/models/diary.dart';
import 'package:jeju_live_lab/models/explore_interest.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('웹 진행 기록을 합쳐 저장하고 같은 기록은 다시 쓰지 않아요', () async {
    final activity = ActivityProgress();
    await activity.load();
    final changed = await activity.mergeWebStorage(
      progressJson: jsonEncode({
        'chapter': {'offshore-wind': '2026-12-08'},
        'mission': {'e01': '2026-12-08'},
        'play': {'windmill': '2026-12-08'},
      }),
      playLogJson: jsonEncode([
        {'date': '2026-12-08', 'game': 'windmill', 'result': 'observed'},
      ]),
    );

    expect(changed, isTrue);
    expect(activity.chapter['offshore-wind'], '2026-12-08');
    expect(activity.mission['e01'], '2026-12-08');
    expect(activity.playLog.single['game'], 'windmill');
    expect(
      await activity.mergeWebStorage(
        progressJson: activity.progressJson,
        playLogJson: activity.playLogJson,
      ),
      isFalse,
    );
    activity.dispose();
  });

  test('탐구 성향은 활동 기록으로만 점수를 계산해요', () {
    final result = scoreInterest(
      InterestField.wind,
      chapters: {'offshore-wind': '2026-12-08'},
      missions: {'e01': '2026-12-08'},
      playLog: [
        {'date': '2026-12-08', 'game': 'windmill', 'result': 'observed'},
      ],
      diary: [
        const DiaryEntry(
          date: '2026-12-08',
          observedAt: '2026-12-08 09:00',
          demo: false,
          values: {'wind': 3.0},
          note: '나뭇잎이 움직여요',
        ),
      ],
    );

    expect(result.systemCount, 3);
    expect(result.selfReportCount, 1);
    expect(result.validActivityCount, 4);
    expect(result.normalized, greaterThan(0));
    expect(result.isRepresentative, isFalse);
  });
}
