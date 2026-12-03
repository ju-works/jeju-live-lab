import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_live_lab/api/api_client.dart';

/// 앱의 AI 말투 다듬기 — 웹과 같은 서버 /ai/polish 를 쓰고, 횟수 제한 · 본인 키 없이 동작해요.
void main() {
  http.Response reply(Map<String, dynamic> j) =>
      http.Response.bytes(utf8.encode(jsonEncode(j)), 200, headers: {'content-type': 'application/json'});

  test('다듬은 문장만 받고, 보낸 것은 나이 · 카드 id · 문장뿐', () async {
    late Map<String, dynamic> sent;
    final api = ApiClient(
      baseUrl: 'http://x',
      client: MockClient((req) async {
        expect(req.url.path, '/ai/polish');
        expect(req.headers.keys.map((k) => k.toLowerCase()), isNot(contains('authorization')));
        sent = jsonDecode(req.body) as Map<String, dynamic>;
        return reply({
          'mode': 'ai',
          'reason': '',
          'items': [
            {'id': 'wind-g12', 'text': '바람이 4 m/s 로 불어요!', 'polished': true},
          ],
        });
      }),
    );
    final r = await api.polishCards('g12', [(id: 'wind-g12', text: '바람이 4 m/s 로 불어요.')]);
    expect(sent.keys.toSet(), {'age', 'items'});
    expect(r.mode, 'ai');
    expect(r.texts['wind-g12'], '바람이 4 m/s 로 불어요!');
  });

  test('키가 없으면 rule 로 원래 문장(다듬은 문장 없음) — 여러 번 불러도 같아요', () async {
    var calls = 0;
    final api = ApiClient(
      baseUrl: 'http://x',
      client: MockClient((_) async {
        calls++;
        return reply({
          'mode': 'rule',
          'reason': '키가 없어요',
          'items': [
            {'id': 'a', 'text': '원래 문장', 'polished': false},
          ],
        });
      }),
    );
    for (var i = 0; i < 5; i++) {
      final r = await api.polishCards('k', [(id: 'a', text: '원래 문장')]);
      expect(r.mode, 'rule');
      expect(r.reason, '키가 없어요');
      expect(r.texts, isEmpty);
    }
    expect(calls, 5);
  });

  test('서버가 꺼져 있으면 한국어 오류(화면은 원래 문장으로)', () async {
    final api = ApiClient(baseUrl: 'http://x', client: MockClient((_) async => throw Exception('끊김')));
    expect(() => api.polishCards('g34', [(id: 'a', text: '문장')]), throwsA(isA<ApiException>()));
  });
}
