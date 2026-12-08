import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/widgets/adult_gate.dart';

class FakeAuth implements AdultAuth {
  FakeAuth({required this.bio, this.result = BioResult.ok});
  final bool bio;
  final BioResult result;
  int asked = 0;

  @override
  Future<bool> canUseBiometric() async => bio;

  @override
  Future<BioResult> authenticate() async {
    asked++;
    return result;
  }
}

final testHash = sha256.convert(utf8.encode('test-only-pin')).toString();

Widget gate(
  AdultAuth auth, {
  String? hash,
  bool active = true,
  VoidCallback? onKidExit,
}) => MaterialApp(
  home: Scaffold(
    body: AdultGate(
      auth: auth,
      active: active,
      pinHash: hash ?? testHash,
      onKidExit: onKidExit ?? () {},
      child: const Text('선생님 내용'),
    ),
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

  testWidgets('지문 미등록이면 지문 창 없이 바로 비밀번호', (tester) async {
    final auth = FakeAuth(bio: false);
    await tester.pumpWidget(gate(auth));
    await tester.pumpAndSettle();
    expect(auth.asked, 0);
    expect(find.byKey(const Key('adult-bio')), findsNothing);
    expect(find.byKey(const Key('adult-pin')), findsOneWidget);
  });

  testWidgets('지문 취소 · 실패면 안내 없이 비밀번호 칸으로', (tester) async {
    await tester.pumpWidget(
      gate(FakeAuth(bio: true, result: BioResult.failed)),
    );
    await tester.pumpAndSettle();
    expect(find.text('선생님 내용'), findsNothing);
    expect(find.textContaining('지문이 확인되지'), findsNothing);
    final field = tester.widget<TextField>(find.byKey(const Key('adult-pin')));
    expect(field.focusNode!.hasFocus, isTrue);
    expect(find.byKey(const Key('adult-bio')), findsOneWidget); // 원하면 다시 시도
  });

  testWidgets('지문을 쓸 수 없다고 나오면 지문 단추를 숨겨요', (tester) async {
    await tester.pumpWidget(
      gate(FakeAuth(bio: true, result: BioResult.unavailable)),
    );
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('adult-bio')), findsNothing);
    expect(find.byKey(const Key('adult-pin')), findsOneWidget);
  });

  test('설정이 없거나 해시가 잘못되면 PIN을 차단해요', () {
    expect(effectivePinHash(''), isNull);
    expect(effectivePinHash('invalid'), isNull);
    expect(pinMatches('0000', effectivePinHash('') ?? ''), isFalse);
    expect(effectivePinHash(testHash), testHash);
    expect(pinMatches('test-only-pin', effectivePinHash(testHash)!), isTrue);
  });

  testWidgets('빈 설정은 입력과 시연 안내를 차단해요', (tester) async {
    await tester.pumpWidget(gate(FakeAuth(bio: false), hash: ''));
    await tester.pumpAndSettle();
    final pin = find.byKey(const Key('adult-pin'));
    expect(tester.widget<TextField>(pin).enabled, isFalse);
    expect(find.text('시연용 PIN : 0000'), findsNothing);
    expect(
      tester
          .widget<OutlinedButton>(find.byKey(const Key('adult-enter')))
          .onPressed,
      isNull,
    );
  });

  testWidgets('명시한 0000 해시만 안내하고 숫자 입력으로 열어요', (tester) async {
    final hash = sha256.convert(utf8.encode('0000')).toString();
    await tester.pumpWidget(gate(FakeAuth(bio: false), hash: hash));
    await tester.pumpAndSettle();
    expect(find.text('시연용 PIN : 0000'), findsOneWidget);
    final pin = find.byKey(const Key('adult-pin'));
    await tester.tap(pin);
    await tester.pump();
    final field = tester.widget<TextField>(pin);
    expect(field.focusNode!.hasFocus, isTrue);
    expect(field.keyboardType, TextInputType.number);
    await tester.enterText(pin, '0000');
    await tester.tap(find.byKey(const Key('adult-enter')));
    await tester.pump();
    expect(find.text('선생님 내용'), findsOneWidget);
  });

  testWidgets('어린이 단추는 홈으로', (tester) async {
    var exited = false;
    await tester.pumpWidget(
      gate(FakeAuth(bio: false), onKidExit: () => exited = true),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('adult-kid-exit')));
    expect(exited, isTrue);
  });
}
