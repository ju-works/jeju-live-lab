import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/models/now.dart';
import 'package:jeju_live_lab/screens/home_screen.dart';

void main() {
  test('API허브 실측값과 관측 장소를 홈에 표시해요', () {
    final data = JejuNow.fromJson({
      'observations': {
        'mountain_aws': {'temp': 9.4, 'observed_at': '2026-12-04 16:00'},
        'jeju_solar': {'mj_m2': 1.28, 'observed_at': '2026-12-04 15:00'},
      },
    });
    expect(bubbleFor('mountain', data).title, '윗세오름 실측 기온');
    expect(bubbleFor('mountain', data).big, '9.4℃');
    expect(bubbleFor('sun', data).big, '1.28 MJ/㎡');
    expect(bubbleFor('sun', data).small, contains('2026-12-04 15:00'));
  });

  test('추가 관측값이 없는 이전 응답과 데모도 읽어요', () {
    final data = JejuNow.fromJson({
      'layers': {'sky': {'sunrise': '07:20'}},
    });
    expect(bubbleFor('sun', data).big, '07:20');
    expect(data.mountainAws, isNull);
    expect(bubbleFor('mountain', data).big, '—');
  });
}
