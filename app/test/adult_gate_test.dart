import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/widgets/adult_gate.dart';

class FakeAuth implements AdultAuth {
  FakeAuth({required this.bio, this.pass = true});
  final bool bio;
  final bool pass;
  int asked = 0;

  @override
  Future<bool> canUseBiometric() async => bio;

  @override
  Future<bool> authenticate() async {
    asked++;
    return pass;
  }
}

final testHash = sha256.convert(utf8.encode('test-only-pin')).toString();

Widget gate(AdultAuth auth, {String? hash, bool active = true, VoidCallback? onKidExit}) => MaterialApp(
      home: Scaffold(
        body: AdultGate(auth: auth, active: active, pinHash: hash ?? testHash, onKidExit: onKidExit ?? () {}, child: const Text('선생님 내용')),
      ),
    );

void main() {
  test('비밀번호는 SHA-256 값과 비교해요', () {
    expect(pinMatches('test-only-pin', testHash), isTrue);
    expect(pinMatches('test-only-pin', testHash.toUpperCase()), isTrue);
    expect(pinMatches('wrong', testHash), isFalse);
    expect(pinMatches('test-only-pin', ''), isFalse);
  });

  testWidgets('지문이 되면 들어오자마자 지문 확인 → 통과', (tester) async {
    final auth = FakeAuth(bio: true);
    await tester.pumpWidget(gate(auth));
    await tester.pumpAndSettle();
    expect(auth.asked, 1);
    expect(find.text('선생님 내용'), findsOneWidget);
  });

  testWidgets('지문이 없으면 비밀번호로 열어요', (tester) async {
    await tester.pumpWidget(gate(FakeAuth(bio: false)));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('adult-bio')), findsNothing);
    await tester.enterText(find.byKey(const Key('adult-pin')), 'nope');
    await tester.tap(find.byKey(const Key('adult-enter')));
    await tester.pump();
    expect(find.textContaining('비밀번호가 달라요'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('adult-pin')), 'test-only-pin');
    await tester.tap(find.byKey(const Key('adult-enter')));
    await tester.pump();
    expect(find.text('선생님 내용'), findsOneWidget);
  });

  testWidgets('지문 실패하면 비밀번호 칸이 남아 있어요', (tester) async {
    await tester.pumpWidget(gate(FakeAuth(bio: true, pass: false)));
    await tester.pumpAndSettle();
    expect(find.text('선생님 내용'), findsNothing);
    expect(find.byKey(const Key('adult-pin')), findsOneWidget);
    expect(find.textContaining('지문이 확인되지 않았어요'), findsOneWidget);
  });

  testWidgets('비밀번호가 설정 안 되면 막고 안내, 어린이 단추는 홈으로', (tester) async {
    var exited = false;
    await tester.pumpWidget(gate(FakeAuth(bio: false), hash: '', onKidExit: () => exited = true));
    await tester.pumpAndSettle();
    expect(find.textContaining('ADULT_PIN_SHA256'), findsOneWidget);
    await tester.tap(find.byKey(const Key('adult-kid-exit')));
    expect(exited, isTrue);
  });
}
