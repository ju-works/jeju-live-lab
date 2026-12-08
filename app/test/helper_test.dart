import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_live_lab/api/api_client.dart';
import 'package:jeju_live_lab/app_scope.dart';
import 'package:jeju_live_lab/controllers/activity_progress.dart';
import 'package:jeju_live_lab/controllers/diary_controller.dart';
import 'package:jeju_live_lab/controllers/now_controller.dart';
import 'package:jeju_live_lab/models/chapter.dart';
import 'package:jeju_live_lab/widgets/helper_card.dart';

/// AI 도우미 카드(채팅 아님) — 웹 lib/api.test.ts 와 같은 기대값.
void main() {
  http.Response reply(Map<String, dynamic> j) => http.Response.bytes(
    utf8.encode(jsonEncode(j)),
    200,
    headers: {'content-type': 'application/json'},
  );

  test('보내는 것은 종류 · 친구 · 주제 · 사실 4줄뿐(키 없음)', () async {
    late http.Request sent;
    final api = ApiClient(
      baseUrl: 'http://x',
      client: MockClient((req) async {
        sent = req;
        return reply({
          'mode': 'ai',
          'reason': '',
          'title': '작은 화산',
          'body': '오름은 작은 화산이야.',
          'tip': '세어 보자!',
        });
      }),
    );
    final r = await api.aiHelper(
      kind: 'wonder',
      mascot: 'sprout',
      topic: '오름',
      facts: ['1', '2', '3', '4', '5'],
    );
    final body = jsonDecode(sent.body) as Map<String, dynamic>;
    expect(sent.url.path, '/ai/helper');
    expect(body.keys.toSet(), {'kind', 'mascot', 'topic', 'facts'});
    expect(body['facts'], hasLength(4));
    expect(
      '${sent.headers}${sent.body}'.toLowerCase(),
      isNot(contains('gemini')),
    );
    expect(r.mode, 'ai');
    expect(r.title, '작은 화산');
  });

  test('서버에도 못 닿으면 정해진 카드(웹 · 서버와 같은 규칙)', () {
    final c = helperFallback('wonder', '오름은 무엇일까?', [
      '오름은 작은 화산이에요.',
      '한라산 둘레에 많아요.',
      '셋째 줄',
    ], '꺼짐');
    expect(c.mode, 'rule');
    expect(c.title, '오름은 무엇일까?');
    expect(c.body, '오름은 작은 화산이에요. 한라산 둘레에 많아요.');
    expect(c.tip, helperTip['wonder']);
    expect(
      helperFallback('note', '', ['가' * 300], '').body.length,
      lessThanOrEqualTo(120),
    );
  });

  testWidgets('단추를 누르면 카드 하나 · 서버가 꺼져도 화면은 정해진 카드', (tester) async {
    final chapters = [
      for (final c
          in (jsonDecode(File('assets/data/chapters.json').readAsStringSync())
                  as Map<String, dynamic>)['chapters']
              as List)
        Chapter.fromJson((c as Map).cast<String, dynamic>()),
    ];
    final api = ApiClient(
      baseUrl: 'http://x',
      client: MockClient((_) async => throw Exception('꺼짐')),
    );
    await tester.pumpWidget(
      MaterialApp(
        home: AppScope(
          api: api,
          now: NowController(api, demoOnly: true),
          diary: DiaryController(api),
          activity: ActivityProgress(),
          chapters: chapters,
          tab: ValueNotifier(0),
          child: const Scaffold(
            body: HelperCard(
              kind: 'note',
              mascot: 'camellia',
              topic: '12/3 관찰',
              facts: ['기온 16.8℃, 바람 4.4 m/s', '하늘: 맑아요'],
            ),
          ),
        ),
      ),
    );
    expect(find.text('오늘 관찰 한마디 받기'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('helper-note')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('helper-card-rule')), findsOneWidget);
    expect(find.text('기온 16.8℃, 바람 4.4 m/s 하늘: 맑아요'), findsOneWidget);
    expect(find.textContaining(helperTip['note']!), findsOneWidget);
  });
}
