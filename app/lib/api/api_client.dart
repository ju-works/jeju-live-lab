// 서버와 통하는 유일한 문(강사님 샘플과 같은 방식). 화면과 컨트롤러는 http 를 직접 부르지 않습니다.
// 우리 서버(api/)의 주소: GET /now · GET /class/{code} · POST /class/{code}/diary · POST /ai/polish · POST /ai/helper
import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;
import 'package:http/http.dart' as http;

import '../config.dart';
import '../models/diary.dart';
import '../models/now.dart';

/// AI 도우미 카드 {제목 · 설명 · 팁}. mode 가 'rule' 이면 정해진 카드.
typedef HelperResult = ({String mode, String reason, String title, String body, String tip});

const helperTip = {
  'note': '내일도 같은 시각에 재 보면 달라진 점이 보여!',
  'book': '오늘 제주 값과 이어서 한 번 더 살펴보자!',
  'wonder': '더 궁금하면 선생님께 같이 물어보자!',
};

/// 서버에도 닿지 못할 때 앱이 직접 만드는 정해진 카드(서버 helper.fallback · 웹 helperFallback 과 같은 규칙).
HelperResult helperFallback(String kind, String topic, List<String> facts, String reason) {
  var body = facts.take(2).join(' ');
  if (body.length > 120) body = '${body.substring(0, 119).trimRight()}…';
  final title = topic.isEmpty ? '오늘의 탐구' : topic;
  return (mode: 'rule', reason: reason, title: title.length > 24 ? title.substring(0, 24) : title, body: body, tip: helperTip[kind] ?? '');
}

class ApiException implements Exception {
  final String message;
  final int? statusCode;
  const ApiException(this.message, {this.statusCode});
  @override
  String toString() => message;
}

class ApiClient {
  final http.Client _client;
  final String baseUrl;
  final Future<String> Function(String path) _loadAsset;

  ApiClient({http.Client? client, String? baseUrl, Future<String> Function(String path)? loadAsset})
    : _client = client ?? http.Client(),
      baseUrl = baseUrl ?? Config.apiUrl,
      _loadAsset = loadAsset ?? rootBundle.loadString;

  /// 지금의 제주(서버가 공공데이터 7곳을 모은 값).
  Future<JejuNow> getNow() async => JejuNow.fromJson(await _send('GET', '/now') as Map<String, dynamic>);

  /// 데모: 2026-12-01 에 실제로 받은 응답(웹 public/demo/now.json 과 같은 파일).
  Future<JejuNow> getDemoNow() async => JejuNow.fromJson(jsonDecode(await _loadAsset('assets/data/demo_now.json')) as Map<String, dynamic>);

  /// 학급 코드 확인 → 학급 이름.
  Future<({String code, String name})> getClass(String code) async {
    final j = await _send('GET', '/class/${Uri.encodeComponent(code)}') as Map<String, dynamic>;
    return (code: j['code'] as String, name: j['name'] as String);
  }

  /// AI 말투 다듬기(웹 EyeLevelPanel 과 같은 서버 /ai/polish). 검토한 문장만 보내고, 아이 닉네임 등은 보내지 않아요.
  /// 키는 서버 api/.env 에만 있어요. 키가 없거나 실패하면 서버가 mode 'rule' 로 원래 문장을 그대로 돌려줘요(횟수 제한 없음).
  Future<({String mode, String reason, Map<String, String> texts})> polishCards(String age, List<({String id, String text})> items) async {
    final j = await _send('POST', '/ai/polish', body: {
      'age': age,
      'items': [for (final i in items) {'id': i.id, 'text': i.text}],
    }) as Map<String, dynamic>;
    final texts = <String, String>{
      for (final i in (j['items'] as List).cast<Map<String, dynamic>>())
        if (i['polished'] == true) i['id'] as String: i['text'] as String,
    };
    return (mode: j['mode'] as String? ?? 'rule', reason: j['reason'] as String? ?? '', texts: texts);
  }

  /// AI 도우미 카드(채팅 아님). 키는 서버에만, 보내는 것은 종류 · 친구 · 주제 · 사실 4줄뿐.
  Future<HelperResult> aiHelper({required String kind, required String mascot, required String topic, required List<String> facts}) async {
    final j = await _send('POST', '/ai/helper', body: {'kind': kind, 'mascot': mascot, 'topic': topic, 'facts': facts.take(4).toList()}) as Map<String, dynamic>;
    return (mode: j['mode'] as String? ?? 'rule', reason: j['reason'] as String? ?? '', title: j['title'] as String? ?? '', body: j['body'] as String? ?? '', tip: j['tip'] as String? ?? '');
  }

  /// 오늘 일기를 선생님께 내기(닉네임 + 일기 칸만).
  Future<void> submitDiary(String code, String nickname, DiaryEntry entry) =>
      _send('POST', '/class/${Uri.encodeComponent(code)}/diary', body: {'nickname': nickname, 'entry': entry.toJson()});

  Future<Object?> _send(String method, String path, {Object? body}) async {
    final uri = Uri.parse('$baseUrl$path');
    http.Response res;
    try {
      res = method == 'GET'
          ? await _client.get(uri).timeout(const Duration(seconds: 15))
          : await _client.post(uri, headers: {'Content-Type': 'application/json'}, body: jsonEncode(body)).timeout(const Duration(seconds: 15));
    } catch (_) {
      throw const ApiException('서버에 닿지 못했어요. 서버가 켜져 있는지 선생님께 여쭤봐요.');
    }
    Object? data;
    try {
      data = jsonDecode(utf8.decode(res.bodyBytes));
    } catch (_) {}
    if (res.statusCode >= 400) {
      final detail = data is Map ? data['detail'] : null;
      throw ApiException(detail is String ? detail : '서버가 ${res.statusCode} 로 답했어요.', statusCode: res.statusCode);
    }
    return data;
  }
}
