import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'api/api_client.dart';
import 'app.dart';
import 'art.dart';
import 'models/chapter.dart';
import 'models/crew.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // 한글 글꼴을 먼저 다 불러온 뒤 그립니다(웹에서 늦게 오면 칩 글자가 잘림 — 강사님 샘플과 같은 이유).
  final loader = FontLoader('GmarketSans')
    ..addFont(rootBundle.load('assets/fonts/GmarketSansLight.otf'))
    ..addFont(rootBundle.load('assets/fonts/GmarketSansMedium.otf'))
    ..addFont(rootBundle.load('assets/fonts/GmarketSansBold.otf'));
  await loader.load();
  final chapters = await loadChapters();
  await ArtManifest.load(); // 그림 카드 슬롯(없으면 지금 그림)
  await loadCrewPick();
  await loadMateName();
  runApp(LiveLabApp(api: ApiClient(), chapters: chapters));
}

Future<List<Chapter>> loadChapters() async {
  final json = jsonDecode(await rootBundle.loadString('assets/data/chapters.json')) as Map<String, dynamic>;
  return [for (final c in json['chapters'] as List) Chapter.fromJson((c as Map).cast<String, dynamic>())];
}
