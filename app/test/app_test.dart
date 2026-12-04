import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_live_lab/api/api_client.dart';
import 'package:jeju_live_lab/app.dart';
import 'package:jeju_live_lab/models/chapter.dart';
import 'package:jeju_live_lab/screens/home_screen.dart';
import 'package:jeju_live_lab/screens/home_shell.dart';
import 'package:jeju_live_lab/screens/play_screen.dart';
import 'package:jeju_live_lab/widgets/web_frame.dart';
import 'package:shared_preferences/shared_preferences.dart';

List<Chapter> chapters() {
  final json = jsonDecode(File('assets/data/chapters.json').readAsStringSync()) as Map<String, dynamic>;
  return [for (final c in json['chapters'] as List) Chapter.fromJson((c as Map).cast<String, dynamic>())];
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final path in ['/play/tide', '/play/sat']) {
    testWidgets('놀이터에서 $path 열고 돌아와요', (tester) async {
      tester.view.physicalSize = const Size(430, 820);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final api = ApiClient(
        client: MockClient((_) async => throw Exception('꺼짐')),
        baseUrl: 'http://x',
        loadAsset: (_) async => File('assets/data/demo_now.json').readAsStringSync(),
      );
      await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
      await tester.pumpAndSettle();
      await tester.tap(find.text('놀이터').last);
      await tester.pumpAndSettle();
      final game = PlayScreen.games.singleWhere((g) => g.path == path);
      await tester.scrollUntilVisible(
        find.text(game.title), 300,
        scrollable: find.descendant(of: find.byType(PlayScreen), matching: find.byType(Scrollable)).first,
      );
      await Scrollable.ensureVisible(tester.element(find.text(game.title)), alignment: 0.5);
      await tester.pumpAndSettle();
      await tester.tap(find.text(game.title));
      await tester.pumpAndSettle();
      expect(find.byType(WebPageScreen), findsOneWidget);
      expect(Uri.parse(tester.widget<WebFrame>(find.byType(WebFrame)).url).path, path);
      expect(tester.takeException(), isNull);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(find.byType(WebPageScreen), findsNothing);
      expect(find.text(game.title), findsOneWidget);
    });
  }

  test('도감 12장을 모두 읽어요', () {
    final list = chapters();
    expect(list.length, 12);
    expect(list.first.title, '해녀와 물때');
    expect(chapterOfDay(list, DateTime.utc(2026, 12, 2)).id, isNotEmpty);
  });

  test('말풍선: 값이 없으면 지어내지 않고 —', () {
    final b = bubbleFor('sea', null);
    expect(b.big, '—');
  });

  test('서버에 닿지 못하면 api 오류가 한국어로', () async {
    final api = ApiClient(client: MockClient((_) async => throw Exception('끊김')), baseUrl: 'http://x');
    expect(api.getNow(), throwsA(isA<ApiException>()));
    final bad = ApiClient(
      client: MockClient(
        (_) async => http.Response(jsonEncode({'detail': '그런 학급 코드가 없어요.'}), 404, headers: {'content-type': 'application/json; charset=utf-8'}),
      ),
      baseUrl: 'http://x',
    );
    await expectLater(bad.getClass('ABCDEF'), throwsA(predicate((e) => '$e' == '그런 학급 코드가 없어요.')));
  });

  testWidgets('서버가 꺼져 있으면 데모로 열리고 탭 5개가 보여요', (tester) async {
    tester.view.physicalSize = const Size(420, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final demoJson = File('assets/data/demo_now.json').readAsStringSync();
    final api = ApiClient(client: MockClient((_) async => throw Exception('꺼짐')), baseUrl: 'http://x', loadAsset: (_) async => demoJson);
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();
    expect(find.textContaining('데모 화면'), findsOneWidget);
    for (final t in HomeShell.tabs.map((t) => t.label)) {
      expect(find.text(t), findsWidgets);
    }
    await tester.tap(find.text('자연 도감').last);
    await tester.pumpAndSettle();
    expect(find.text('해녀와 물때'), findsOneWidget);
  });
}
