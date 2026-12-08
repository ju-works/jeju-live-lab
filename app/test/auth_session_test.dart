import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_live_lab/api/adult_session.dart';
import 'package:jeju_live_lab/api/api_client.dart';

class MemorySessionStore implements AdultSessionStore {
  String? token;

  @override
  Future<String?> read() async => token;

  @override
  Future<void> write(String value) async => token = value;

  @override
  Future<void> clear() async => token = null;
}

void main() {
  test('로그인 토큰을 보관하고 Bearer 인증 후 삭제한다', () async {
    final store = MemorySessionStore();
    final requests = <http.Request>[];
    final api = ApiClient(
      baseUrl: 'http://api',
      sessions: store,
      client: MockClient((request) async {
        requests.add(request);
        if (request.url.path == '/auth/teacher') {
          return http.Response.bytes(
            utf8.encode(
              '{"ok":true,"role":"teacher","access_token":"session-token"}',
            ),
            200,
          );
        }
        if (request.url.path == '/auth/me') {
          return http.Response.bytes(
            utf8.encode('{"role":"teacher","display_name":"선생님"}'),
            200,
          );
        }
        return http.Response.bytes(utf8.encode('{"ok":true}'), 200);
      }),
    );

    await api.loginTeacher('ABC123', 'teacher-key');
    expect(store.token, 'session-token');
    expect(requests[0].headers['x-session-client'], 'flutter');
    expect((await api.getAdultSession())['role'], 'teacher');
    expect(requests[1].headers['authorization'], 'Bearer session-token');
    await api.logoutAdult();
    expect(store.token, isNull);
  });

  test('게시판 커서 요청에 서버 세션 토큰을 사용한다', () async {
    final store = MemorySessionStore()..token = 'session-token';
    late http.Request request;
    final api = ApiClient(
      baseUrl: 'http://api',
      sessions: store,
      client: MockClient((value) async {
        request = value;
        return http.Response.bytes(
          utf8.encode('{"items":[],"next_cursor":null}'),
          200,
        );
      }),
    );

    final page = await api.fetchBoardPosts(
      query: '바람',
      category: 'bug',
      cursor: 'next-page',
    );
    expect(page['next_cursor'], isNull);
    expect(request.headers['authorization'], 'Bearer session-token');
    expect(request.url.queryParameters['limit'], '20');
    expect(request.url.queryParameters['q'], '바람');
    expect(request.url.queryParameters['category'], 'bug');
    expect(request.url.queryParameters['cursor'], 'next-page');
  });

  test('대댓글에 부모 댓글 ID를 전송한다', () async {
    final store = MemorySessionStore()..token = 'session-token';
    late http.Request request;
    final api = ApiClient(
      baseUrl: 'http://api',
      sessions: store,
      client: MockClient((value) async {
        request = value;
        return http.Response.bytes(utf8.encode('{"id":"reply-1"}'), 200);
      }),
    );

    await api.addBoardComment('post-1', '답글 내용', parentId: 'comment-1');
    expect(request.url.path, '/board/posts/post-1/comments');
    expect(request.headers['authorization'], 'Bearer session-token');
    expect(jsonDecode(request.body), {
      'body': '답글 내용',
      'parent_id': 'comment-1',
    });
  });

  test('게시판 상태 검색과 수정은 서버 세션 권한으로 보낸다', () async {
    final store = MemorySessionStore()..token = 'session-token';
    final requests = <http.Request>[];
    final api = ApiClient(
      baseUrl: 'http://api',
      sessions: store,
      client: MockClient((request) async {
        requests.add(request);
        return http.Response.bytes(utf8.encode('{"ok":true}'), 200);
      }),
    );

    await api.fetchBoardPosts(status: 'reviewing');
    await api.updateBoardPost('post-1', '제목', '내용', 'feature', 'private');
    await api.setBoardStatus('post-1', 'planned');

    expect(requests[0].url.queryParameters['status'], 'reviewing');
    expect(requests[0].headers['authorization'], 'Bearer session-token');
    expect(requests[1].method, 'PATCH');
    expect(requests[1].url.path, '/board/posts/post-1');
    expect(jsonDecode(requests[1].body), {
      'title': '제목',
      'body': '내용',
      'category': 'feature',
      'visibility': 'private',
    });
    expect(requests[2].url.path, '/board/admin/posts/post-1/status');
    expect(jsonDecode(requests[2].body), {'status': 'planned'});
  });
}
