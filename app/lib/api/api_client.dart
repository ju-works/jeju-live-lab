// 서버와 통하는 유일한 문(강사님 샘플과 같은 방식). 화면과 컨트롤러는 http 를 직접 부르지 않습니다.
// 우리 서버(api/)의 주소: GET /now · GET /class/{code} · POST /class/{code}/diary · POST /ai/helper
import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;
import 'package:http/http.dart' as http;

import 'adult_session.dart';
import '../config.dart';
import '../models/diary.dart';
import '../models/now.dart';

/// AI 도우미 카드 {제목 · 설명 · 팁}. mode 가 'rule' 이면 정해진 카드.
typedef HelperResult = ({
  String mode,
  String reason,
  String title,
  String body,
  String tip,
});

const helperTip = {
  'note': '내일도 같은 시각에 재 보면 달라진 점이 보여!',
  'book': '오늘 제주 값과 이어서 한 번 더 살펴보자!',
  'wonder': '더 궁금하면 선생님께 같이 물어보자!',
};

/// 서버에도 닿지 못할 때 앱이 직접 만드는 정해진 카드(서버 helper.fallback · 웹 helperFallback 과 같은 규칙).
HelperResult helperFallback(
  String kind,
  String topic,
  List<String> facts,
  String reason,
) {
  var body = facts.take(2).join(' ');
  if (body.length > 120) body = '${body.substring(0, 119).trimRight()}…';
  final title = topic.isEmpty ? '오늘의 탐구' : topic;
  return (
    mode: 'rule',
    reason: reason,
    title: title.length > 24 ? title.substring(0, 24) : title,
    body: body,
    tip: helperTip[kind] ?? '',
  );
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
  final AdultSessionStore _sessions;

  ApiClient({
    http.Client? client,
    String? baseUrl,
    Future<String> Function(String path)? loadAsset,
    AdultSessionStore? sessions,
  }) : _client = client ?? http.Client(),
       baseUrl = baseUrl ?? Config.apiUrl,
       _loadAsset = loadAsset ?? rootBundle.loadString,
       _sessions = sessions ?? const SecureAdultSessionStore();

  /// 지금의 제주(서버가 공공데이터 7곳을 모은 값).
  Future<JejuNow> getNow() async =>
      JejuNow.fromJson(await _send('GET', '/now') as Map<String, dynamic>);

  /// 데모: 2026-12-01 에 실제로 받은 응답(웹 public/demo/now.json 과 같은 파일).
  Future<JejuNow> getDemoNow() async => JejuNow.fromJson(
    jsonDecode(await _loadAsset('assets/data/demo_now.json'))
        as Map<String, dynamic>,
  );

  /// 학급 코드 확인 → 학급 이름.
  Future<({String code, String name})> getClass(String code) async {
    final j =
        await _send('GET', '/class/${Uri.encodeComponent(code)}')
            as Map<String, dynamic>;
    return (code: j['code'] as String, name: j['name'] as String);
  }

  /// AI 도우미 카드(채팅 아님). 키는 서버에만, 보내는 것은 종류 · 친구 · 주제 · 사실 4줄뿐.
  Future<HelperResult> aiHelper({
    required String kind,
    required String mascot,
    required String topic,
    required List<String> facts,
  }) async {
    final j =
        await _send(
              'POST',
              '/ai/helper',
              body: {
                'kind': kind,
                'mascot': mascot,
                'topic': topic,
                'facts': facts.take(4).toList(),
              },
            )
            as Map<String, dynamic>;
    return (
      mode: j['mode'] as String? ?? 'rule',
      reason: j['reason'] as String? ?? '',
      title: j['title'] as String? ?? '',
      body: j['body'] as String? ?? '',
      tip: j['tip'] as String? ?? '',
    );
  }

  /// 오늘 일기를 선생님께 내기(닉네임 + 일기 칸만).
  Future<void> submitDiary(String code, String nickname, DiaryEntry entry) =>
      _send(
        'POST',
        '/class/${Uri.encodeComponent(code)}/diary',
        body: {'nickname': nickname, 'entry': entry.toJson()},
      );

  Future<void> loginTeacher(String code, String teacherKey) =>
      _loginSession('/auth/teacher', {'code': code, 'teacher_key': teacherKey});

  Future<void> loginGuardian(String code, String nickname, String invite) =>
      _loginSession('/auth/guardian', {
        'code': code,
        'nickname': nickname,
        'invite': invite,
      });

  Future<void> loginAdmin(String secret) =>
      _loginSession('/auth/admin', {'secret': secret});

  Future<void> _loginSession(String path, Map<String, String> body) async {
    final result = await _send(
      'POST',
      path,
      body: body,
      headers: const {'X-Session-Client': 'flutter'},
    );
    final token = result is Map<String, dynamic>
        ? result['access_token'] as String?
        : null;
    if (token == null || token.isEmpty) {
      throw const ApiException('서버가 로그인 토큰을 주지 않았어요.');
    }
    await _sessions.write(token);
  }

  Future<Map<String, dynamic>> getAdultSession() async {
    final token = await _sessions.read();
    if (token == null || token.isEmpty) {
      throw const ApiException('로그인이 필요합니다.', statusCode: 401);
    }
    final result = await _send(
      'GET',
      '/auth/me',
      headers: {'Authorization': 'Bearer $token'},
    );
    if (result is! Map<String, dynamic>) {
      throw const ApiException('로그인 정보를 확인하지 못했어요.');
    }
    return result;
  }

  Future<void> logoutAdult() async {
    final token = await _sessions.read();
    if (token == null || token.isEmpty) return;
    try {
      await _send(
        'POST',
        '/auth/logout',
        headers: {'Authorization': 'Bearer $token'},
      );
    } finally {
      await _sessions.clear();
    }
  }

  Future<Map<String, dynamic>> _adultRequest(
    String method,
    String path, {
    Object? body,
  }) async {
    final token = await _sessions.read();
    if (token == null || token.isEmpty) {
      throw const ApiException('로그인이 필요합니다.', statusCode: 401);
    }
    final result = await _send(
      method,
      path,
      body: body,
      headers: {'Authorization': 'Bearer $token'},
    );
    if (result is! Map<String, dynamic>) {
      throw const ApiException('게시판 응답을 확인하지 못했어요.');
    }
    return result;
  }

  Future<Map<String, dynamic>> fetchBoardPosts({
    String query = '',
    String category = '',
    String status = '',
    int limit = 20,
    String cursor = '',
  }) {
    final params = <String, String>{'limit': '$limit'};
    if (query.isNotEmpty) params['q'] = query;
    if (category.isNotEmpty) params['category'] = category;
    if (status.isNotEmpty) params['status'] = status;
    if (cursor.isNotEmpty) params['cursor'] = cursor;
    return _adultRequest(
      'GET',
      '/board/posts?${Uri(queryParameters: params).query}',
    );
  }

  Future<Map<String, dynamic>> getBoardPost(String postId) =>
      _adultRequest('GET', '/board/posts/${Uri.encodeComponent(postId)}');

  Future<Map<String, dynamic>> createBoardPost(
    String title,
    String body,
    String category,
    String visibility,
  ) => _adultRequest(
    'POST',
    '/board/posts',
    body: {
      'title': title,
      'body': body,
      'category': category,
      'visibility': visibility,
    },
  );

  Future<Map<String, dynamic>> updateBoardPost(
    String postId,
    String title,
    String body,
    String category,
    String visibility,
  ) => _adultRequest(
    'PATCH',
    '/board/posts/${Uri.encodeComponent(postId)}',
    body: {
      'title': title,
      'body': body,
      'category': category,
      'visibility': visibility,
    },
  );

  Future<void> deleteBoardPost(String postId) async {
    await _adultRequest(
      'DELETE',
      '/board/posts/${Uri.encodeComponent(postId)}',
    );
  }

  Future<List<dynamic>> fetchBoardComments(String postId) async =>
      (await _adultRequest(
            'GET',
            '/board/posts/${Uri.encodeComponent(postId)}/comments',
          ))['items']
          as List<dynamic>;

  Future<Map<String, dynamic>> addBoardComment(
    String postId,
    String body, {
    String parentId = '',
  }) => _adultRequest(
    'POST',
    '/board/posts/${Uri.encodeComponent(postId)}/comments',
    body: {'body': body, 'parent_id': parentId},
  );

  Future<Map<String, dynamic>> setBoardLike(String postId, bool liked) =>
      _adultRequest(
        liked ? 'POST' : 'DELETE',
        '/board/posts/${Uri.encodeComponent(postId)}/likes',
      );

  Future<Map<String, dynamic>> setBoardStatus(String postId, String status) =>
      _adultRequest(
        'POST',
        '/board/admin/posts/${Uri.encodeComponent(postId)}/status',
        body: {'status': status},
      );

  Future<Map<String, dynamic>> setBoardPostHidden(
    String postId,
    bool hidden,
  ) => _adultRequest(
    'POST',
    '/board/admin/posts/${Uri.encodeComponent(postId)}/${hidden ? 'hide' : 'restore'}',
  );

  Future<Map<String, dynamic>> setBoardCommentHidden(
    String postId,
    String commentId,
    bool hidden,
  ) => _adultRequest(
    'POST',
    '/board/admin/posts/${Uri.encodeComponent(postId)}/comments/${Uri.encodeComponent(commentId)}/${hidden ? 'hide' : 'restore'}',
  );

  Future<void> restrictBoardUser(String userId, bool restricted) async {
    await _adultRequest(
      'POST',
      '/board/admin/users/${restricted ? 'block' : 'unblock'}',
      body: {'user_id': userId},
    );
  }

  Future<Map<String, dynamic>> sendOfficialBoardAnswer(
    String postId,
    String body,
  ) => _adultRequest(
    'POST',
    '/board/admin/posts/${Uri.encodeComponent(postId)}/official-answer',
    body: {'body': body},
  );

  Future<Object?> _send(
    String method,
    String path, {
    Object? body,
    Map<String, String> headers = const {},
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    http.Response res;
    try {
      final requestHeaders = body == null
          ? headers
          : {'Content-Type': 'application/json', ...headers};
      if (method == 'GET') {
        res = await _client
            .get(uri, headers: requestHeaders)
            .timeout(const Duration(seconds: 15));
      } else if (method == 'DELETE') {
        res = await _client
            .delete(uri, headers: requestHeaders)
            .timeout(const Duration(seconds: 15));
      } else if (method == 'PATCH') {
        res = await _client
            .patch(
              uri,
              headers: requestHeaders,
              body: body == null ? null : jsonEncode(body),
            )
            .timeout(const Duration(seconds: 15));
      } else {
        res = await _client
            .post(
              uri,
              headers: requestHeaders,
              body: body == null ? null : jsonEncode(body),
            )
            .timeout(const Duration(seconds: 15));
      }
    } catch (_) {
      throw const ApiException('서버에 닿지 못했어요. 서버가 켜져 있는지 선생님께 여쭤봐요.');
    }
    Object? data;
    try {
      data = jsonDecode(utf8.decode(res.bodyBytes));
    } catch (_) {}
    if (res.statusCode >= 400) {
      final detail = data is Map ? data['detail'] : null;
      throw ApiException(
        detail is String ? detail : '서버가 ${res.statusCode} 로 답했어요.',
        statusCode: res.statusCode,
      );
    }
    return data;
  }
}
