import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/controllers/diary_controller.dart' show nicknameProblem;
import 'package:jeju_live_lab/models/crew.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  test('바람귤 친구 닉네임: 저장 · 빈칸이면 기본 이름 · 개인정보는 막기', () async {
    SharedPreferences.setMockInitialValues({});
    saveMateName('  귤탐정 ');
    expect(mateName.value, '귤탐정');
    saveMateName('');
    expect(mateName.value, mateNameDefault);
    expect(nicknameProblem('01012345678'), isNotNull);
    expect(nicknameProblem('별빛'), isNull);
  });
}
