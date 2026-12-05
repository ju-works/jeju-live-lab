import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

/// 공식 88개 별자리 중 제주시 도심(33.5°N, KST) 기준 관측 가능 데이터(웹 src/data/constellations.json 과 공용).
class JejuConstellation {
  const JejuConstellation({
    required this.id,
    required this.abbr,
    required this.name,
    required this.en,
    required this.visibility,
    required this.season,
    required this.bestMonths,
    required this.bestTime,
    required this.direction,
    required this.majorStars,
    required this.summary,
  });

  final String id, abbr, name, en, visibility, season, bestMonths, bestTime, direction, summary;
  final List<String> majorStars;

  bool get isFull => visibility == 'full';

  factory JejuConstellation.fromJson(Map<String, dynamic> j) => JejuConstellation(
    id: j['id'] as String,
    abbr: j['abbr'] as String,
    name: j['name'] as String,
    en: j['en'] as String,
    visibility: j['visibility'] as String,
    season: j['season'] as String,
    bestMonths: j['bestMonths'] as String,
    bestTime: j['bestTime'] as String,
    direction: j['direction'] as String,
    majorStars: (j['majorStars'] as List).cast<String>(),
    summary: j['summary'] as String,
  );
}

class ConstellationCatalog {
  const ConstellationCatalog({required this.iauTotal, required this.observableTotal, required this.full, required this.partial, required this.items});
  final int iauTotal, observableTotal, full, partial;
  final List<JejuConstellation> items;

  static Future<ConstellationCatalog> load() async {
    final j = jsonDecode(await rootBundle.loadString('assets/data/constellations.json')) as Map<String, dynamic>;
    final c = j['counts'] as Map<String, dynamic>;
    return ConstellationCatalog(
      iauTotal: c['iauTotal'] as int,
      observableTotal: c['observableTotal'] as int,
      full: c['full'] as int,
      partial: c['partial'] as int,
      items: [for (final item in (j['constellations'] as List)) JejuConstellation.fromJson(item as Map<String, dynamic>)],
    );
  }
}
