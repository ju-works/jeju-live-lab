import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_live_lab/api/api_client.dart';
import 'package:jeju_live_lab/app_scope.dart';
import 'package:jeju_live_lab/art.dart';
import 'package:jeju_live_lab/controllers/activity_progress.dart';
import 'package:jeju_live_lab/controllers/diary_controller.dart';
import 'package:jeju_live_lab/controllers/now_controller.dart';
import 'package:jeju_live_lab/models/chapter.dart';
import 'package:jeju_live_lab/models/wonder.dart';
import 'package:jeju_live_lab/widgets/wonder_box.dart';

List<Chapter> chapters() {
  final json =
      jsonDecode(File('assets/data/chapters.json').readAsStringSync())
          as Map<String, dynamic>;
  return [
    for (final c in json['chapters'] as List)
      Chapter.fromJson((c as Map).cast<String, dynamic>()),
  ];
}

Wonders wonders() => Wonders.fromJson(
  jsonDecode(File('assets/data/wonders.json').readAsStringSync())
      as Map<String, dynamic>,
);

/// 궁금증 카드 · 그림 카드 슬롯 — 웹 lib/wonder.test.ts 와 같은 기대값.
void main() {
  test('12장 모두 카드가 있고, 답은 도감 문장 그대로 2줄 이내', () {
    final cs = chapters(), w = wonders();
    expect(w.cards.map((c) => c.chapter).toSet(), cs.map((c) => c.id).toSet());
    expect(w.fallback, hasLength(2));
    for (final card in w.cards) {
      final c = cs.firstWhere((x) => x.id == card.chapter);
      for (final b in bands) {
        final lines = wonderLines(c, b.story, w.fallback);
        expect(lines.length, inInclusiveRange(1, 2));
        for (final l in lines) {
          expect(c.story[b.story], contains(l));
          expect(l.length, lessThanOrEqualTo(50));
        }
      }
    }
  });

  test('짧은 질문을 낱말로 찾아요(웹과 같은 결과)', () {
    final w = wonders().cards;
    expect(askWonder('제주 돌에는 왜 구멍이 있어?', w)?.chapter, 'basalt-holes');
    expect(askWonder('돌담은 왜 안 무너져?', w)?.chapter, 'stone-wall');
    expect(askWonder('해녀는 물때를 어떻게 알아', w)?.chapter, 'haenyeo-tide');
    expect(askWonder('ISS 가 제주 위로 지나가?', w)?.chapter, 'iss-over-jeju');
    expect(askWonder('우주 집 보고 싶어', w)?.chapter, 'iss-over-jeju');
    expect(askWonder('공룡은 왜 사라졌어?', w), isNull);
    expect(askWonder('   ', w), isNull);
    expect(askWonder('${'가' * maxAsk}오름', w), isNull);
  });

  test('그림 슬롯: 준비 목록에 있을 때만 에셋 경로', () {
    ArtManifest.apply({'ext': 'webp', 'ready': []});
    expect(ArtManifest.path('chapter-oreum'), isNull);
    ArtManifest.apply({
      'ext': 'webp',
      'ready': ['chapter-oreum'],
    });
    expect(ArtManifest.path('chapter-oreum'), 'assets/art/chapter-oreum.webp');
    ArtManifest.apply(
      jsonDecode(File('assets/data/art.json').readAsStringSync())
          as Map<String, dynamic>,
    );
    for (final s in ArtManifest.ready) {
      expect(
        File('assets/art/$s.${ArtManifest.ext}').existsSync(),
        isTrue,
        reason: s,
      );
    }
  });

  Widget host(ApiClient api, Widget child) => MaterialApp(
    home: AppScope(
      api: api,
      now: NowController(api, demoOnly: true),
      diary: DiaryController(api),
      activity: ActivityProgress(),
      chapters: chapters(),
      tab: ValueNotifier(0),
      child: Scaffold(body: SingleChildScrollView(child: child)),
    ),
  );

  testWidgets('카드 고르기 · 짧게 묻기 · 모르는 질문 · 연령별 이야기', (tester) async {
    tester.view.physicalSize = const Size(420, 1400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var polishCalls = 0;
    final api = ApiClient(
      baseUrl: 'http://x',
      client: MockClient((req) async {
        if (req.url.path == '/ai/polish') polishCalls++;
        return http.Response.bytes(
          utf8.encode(
            jsonEncode({
              'mode': 'rule',
              'reason': 'Gemini 오류 (ServerError)',
              'items': [],
            }),
          ),
          200,
          headers: {'content-type': 'application/json'},
        );
      }),
    );
    final cs = chapters();
    await tester.pumpWidget(
      host(api, WonderBox(chapters: cs, wonders: wonders(), first: 'oreum')),
    );
    await tester.pumpAndSettle();

    // 카드 고르기 → 저학년 이야기 앞 문장
    await tester.tap(find.byKey(const ValueKey('wonder-oreum')));
    await tester.pumpAndSettle();
    final oreum = cs.firstWhere((c) => c.id == 'oreum');
    expect(find.text(sentences(oreum.story['g12']!).first), findsOneWidget);

    // 짧게 묻기 → 찾은 장, 입력 칸은 비워져요
    await tester.enterText(
      find.byKey(const ValueKey('wonder-ask')),
      '돌담은 왜 안 무너져?',
    );
    await tester.tap(find.byKey(const ValueKey('wonder-send')));
    await tester.pumpAndSettle();
    expect(find.textContaining('제4장'), findsOneWidget);
    expect(find.text('돌담은 왜 안 무너져?'), findsNothing);

    expect(find.text('AI로 말투 다듬기'), findsNothing);
    expect(polishCalls, 0);

    // 모르는 질문 → 선생님께
    await tester.enterText(
      find.byKey(const ValueKey('wonder-ask')),
      '공룡은 왜 사라졌어?',
    );
    await tester.tap(find.byKey(const ValueKey('wonder-send')));
    await tester.pumpAndSettle();
    expect(find.text('선생님께 같이 물어보자!'), findsOneWidget);

    // 유아: 입력 칸 없이 카드만
    await tester.tap(find.text('유아'));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('wonder-ask')), findsNothing);
  });
}
