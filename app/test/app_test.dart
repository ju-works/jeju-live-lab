import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_live_lab/api/api_client.dart';
import 'package:jeju_live_lab/app.dart';
import 'package:jeju_live_lab/brand.dart';
import 'package:jeju_live_lab/models/chapter.dart';
import 'package:jeju_live_lab/models/crew.dart';
import 'package:jeju_live_lab/screens/home_screen.dart';
import 'package:jeju_live_lab/screens/home_shell.dart';
import 'package:jeju_live_lab/widgets/web_frame.dart';
import 'package:shared_preferences/shared_preferences.dart';

List<Chapter> chapters() {
  final json =
      jsonDecode(File('assets/data/chapters.json').readAsStringSync())
          as Map<String, dynamic>;
  return [
    for (final c in json['chapters'] as List)
      Chapter.fromJson((c as Map).cast<String, dynamic>()),
  ];
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  testWidgets('고른 탐구 친구를 유지하고 최신 탐구 노트 화면을 열어요', (tester) async {
    tester.view.physicalSize = const Size(375, 667);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final previous = crewPick.value;
    addTearDown(() {
      crewPick.value = previous;
    });
    crewPick.value = 'lighthouse';
    final demoJson = File('assets/data/demo_now.json').readAsStringSync();
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('꺼짐')),
      baseUrl: 'http://x',
      loadAsset: (_) async => demoJson,
    );
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();
    pickCrew('camellia');
    await tester.pumpAndSettle();
    final selectedMascot = find.byWidgetPredicate(
      (widget) =>
          widget is Image &&
          widget.image is AssetImage &&
          (widget.image as AssetImage).assetName ==
              crewById('camellia').faceAsset &&
          widget.semanticLabel == crewById('camellia').name,
    );
    expect(selectedMascot, findsWidgets);
    await tester.tap(find.text('탐구 노트').last);
    await tester.pumpAndSettle();
    final diary = tester.widget<WebFrame>(
      find.byKey(const ValueKey('diary-webview')),
    );
    expect(Uri.parse(diary.url).path, '/diary');
    expect(crewPick.value, 'camellia');
    expect(tester.takeException(), isNull);
  });

  testWidgets('놀이터와 탐구 노트는 각각 최신 전체 화면만 연결해요', (tester) async {
    tester.view.physicalSize = const Size(430, 820);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('꺼짐')),
      baseUrl: 'http://x',
      loadAsset: (_) async =>
          File('assets/data/demo_now.json').readAsStringSync(),
    );
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('놀이터').last);
    await tester.pumpAndSettle();
    final playground = tester.widget<WebFrame>(
      find.byKey(const ValueKey('playground-webview')),
    );
    expect(Uri.parse(playground.url).path, '/play');
    expect(find.byType(WebPageScreen), findsNothing);

    await tester.tap(find.text('탐구 노트').last);
    await tester.pumpAndSettle();
    final diary = tester.widget<WebFrame>(
      find.byKey(const ValueKey('diary-webview')),
    );
    expect(Uri.parse(diary.url).path, '/diary');
    expect(tester.takeException(), isNull);
  });

  test('도감 12장을 모두 읽어요', () {
    final list = chapters();
    expect(list.length, 12);
    expect(list.first.title, '해녀와 물때');
    expect(chapterOfDay(list, DateTime.utc(2026, 12, 2)).id, isNotEmpty);
  });

  testWidgets('홈 지도 바로가기는 같은 화면의 전체 웹 지도로 이동해요', (tester) async {
    tester.view.physicalSize = const Size(375, 667);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('꺼짐')),
      baseUrl: 'http://x',
      loadAsset: (_) async =>
          File('assets/data/demo_now.json').readAsStringSync(),
    );
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();
    expect(find.text('자세히 보기 · 맞춤 추천'), findsNothing);
    final shortcut = find.widgetWithText(OutlinedButton, '지금, 제주');
    await tester.tap(shortcut);
    await tester.pumpAndSettle();
    final frame = tester.widget<WebFrame>(find.byType(WebFrame));
    expect(Uri.parse(frame.url).path, '/map');
    expect(find.byType(WebPageScreen), findsNothing);
    final title = find.text('오늘의 실제 데이터');
    expect(tester.getTopLeft(title).dy, inInclusiveRange(0, 150));
    expect(tester.takeException(), isNull);
  });

  test('말풍선: 값이 없으면 지어내지 않고 —', () {
    final b = bubbleFor('sea', null);
    expect(b.big, '—');
  });

  test('서버에 닿지 못하면 api 오류가 한국어로', () async {
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('끊김')),
      baseUrl: 'http://x',
    );
    expect(api.getNow(), throwsA(isA<ApiException>()));
    final bad = ApiClient(
      client: MockClient(
        (_) async => http.Response(
          jsonEncode({'detail': '그런 학급 코드가 없어요.'}),
          404,
          headers: {'content-type': 'application/json; charset=utf-8'},
        ),
      ),
      baseUrl: 'http://x',
    );
    await expectLater(
      bad.getClass('ABCDEF'),
      throwsA(predicate((e) => '$e' == '그런 학급 코드가 없어요.')),
    );
  });

  testWidgets('서버가 꺼져 있으면 데모로 열리고 탭 5개가 보여요', (tester) async {
    tester.view.physicalSize = const Size(420, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final demoJson = File('assets/data/demo_now.json').readAsStringSync();
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('꺼짐')),
      baseUrl: 'http://x',
      loadAsset: (_) async => demoJson,
    );
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();
    expect(find.textContaining('데모 화면'), findsOneWidget);
    expect(find.byKey(const ValueKey('playground-webview')), findsNothing);
    expect(find.byKey(const ValueKey('diary-webview')), findsNothing);
    expect(HomeShell.tabs.map((t) => t.label).toList(), [
      '오늘 제주',
      '자연 도감',
      '놀이터',
      '탐구 노트',
      '어른 메뉴',
    ]);
    for (final t in HomeShell.tabs.map((t) => t.label)) {
      expect(find.text(t), findsWidgets);
    }
    await tester.tap(find.text('자연 도감').last);
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('catalog-webview')), findsOneWidget);
  });

  testWidgets('홈 프로필은 연필 없이 설정 단추에서 편집해요', (tester) async {
    tester.view.physicalSize = const Size(420, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final demoJson = File('assets/data/demo_now.json').readAsStringSync();
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('꺼짐')),
      baseUrl: 'http://x',
      loadAsset: (_) async => demoJson,
    );
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();

    final englishLogo = find.text(Brand.englishName);
    final koreanLogo = find.text(Brand.name);
    expect(
      tester.getTopLeft(koreanLogo).dy,
      lessThan(tester.getTopLeft(englishLogo).dy),
    );
    expect(
      tester.widget<Text>(englishLogo).style!.fontSize!,
      greaterThan(tester.widget<Text>(koreanLogo).style!.fontSize!),
    );
    expect(find.byKey(const ValueKey('mate-profile-edit')), findsNothing);
    expect(find.byKey(const ValueKey('profile-settings')), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('profile-settings')));
    await tester.pumpAndSettle();
    expect(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.text('프로필 편집'),
      ),
      findsOneWidget,
    );
    expect(find.byKey(const ValueKey('crew-picker')), findsOneWidget);
    expect(find.byKey(const ValueKey('crew-byeori')), findsOneWidget);
  });

  testWidgets('프로필에서 탐구 친구를 바꿔도 사용자 닉네임은 유지해요', (tester) async {
    tester.view.physicalSize = const Size(420, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final previousCrew = crewPick.value;
    final previousName = mateName.value;
    addTearDown(() {
      crewPick.value = previousCrew;
      mateName.value = previousName;
    });
    crewPick.value = 'cosmos';
    mateName.value = '내 별명';
    final demoJson = File('assets/data/demo_now.json').readAsStringSync();
    final api = ApiClient(
      client: MockClient((_) async => throw Exception('꺼짐')),
      baseUrl: 'http://x',
      loadAsset: (_) async => demoJson,
    );
    await tester.pumpWidget(LiveLabApp(api: api, chapters: chapters()));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('profile-settings')));
    await tester.pumpAndSettle();

    final crew = find.byKey(const ValueKey('crew-byeori'));
    await Scrollable.ensureVisible(tester.element(crew));
    await tester.pumpAndSettle();
    await tester.tap(crew);
    await tester.pumpAndSettle();

    final profileName = tester.widget<TextField>(
      find.byKey(const ValueKey('profile-name-field')),
    );
    expect(profileName.controller!.text, '내 별명');
    final dialog = find.byType(AlertDialog);
    expect(
      find.descendant(of: dialog, matching: find.text('12 / 12')),
      findsOneWidget,
    );
    await tester.tap(find.byTooltip('다음 캐릭터'));
    await tester.pumpAndSettle();
    expect(
      find.descendant(of: dialog, matching: find.text('1 / 12')),
      findsOneWidget,
    );
    await tester.tap(find.widgetWithText(TextButton, '닫기'));
    await tester.pumpAndSettle();
    expect(crewPick.value, 'cosmos');
    expect(mateName.value, '내 별명');
  });
}
