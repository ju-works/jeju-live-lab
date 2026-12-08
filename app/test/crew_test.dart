import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_live_lab/models/crew.dart';
import 'package:jeju_live_lab/widgets/crew_card.dart';

/// 탐구 친구 12명 · 좌우로 넘기는 친구 고르기 — 웹 data/crew.test.ts 와 같은 기대값.
void main() {
  test('대표 탐구 친구와 기본 닉네임은 우주', () {
    expect(crewPick.value, 'cosmos');
    expect(displayMateName(crewPick.value, mateName.value), '우주');
  });

  test('새 5종이 먼저, 그림 파일 · 이름 · 2줄이 모두 있어요', () {
    expect(orderedCrewList.map((c) => c.id), newCrew);
    expect(crewList.map((c) => c.id).toSet().length, 12);
    for (final c in crewList) {
      expect(File(c.asset).existsSync(), isTrue, reason: c.asset);
      expect(File(c.faceAsset).existsSync(), isTrue, reason: c.faceAsset);
      expect(c.line1, isNotEmpty);
      expect(c.line2, isNotEmpty);
    }
    expect(crewOfChapter.length, 12);
    expect(crewOfChapter.values.every(newCrew.contains), isTrue);
  });

  testWidgets('좌우로 밀어 넘기고, 누르면 그 친구가 골라져요', (tester) async {
    tester.view.physicalSize = const Size(400, 400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var picked = 'lighthouse';
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: StatefulBuilder(
          builder: (context, set) => CrewPicker(value: picked, onChanged: (v) => set(() => picked = v)),
        ),
      ),
    ));
    await tester.pumpAndSettle();
    // 한 화면에 다 안 들어가요(구겨 넣지 않음) → 끝 친구는 처음엔 안 보임
    final doldol = find.byKey(const ValueKey('crew-doldol'));
    expect(doldol.evaluate().isEmpty || tester.getTopLeft(doldol).dx > 400, isTrue);
    await tester.drag(find.byKey(const ValueKey('crew-picker')), const Offset(-600, 0));
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(doldol).dx, lessThan(400));
    await tester.tap(find.byKey(const ValueKey('crew-doldol')));
    await tester.pumpAndSettle();
    expect(picked, 'doldol');
  });
}
