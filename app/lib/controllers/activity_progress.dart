import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/diary.dart';

const progressStorageKey = 'jejulivelab.progress.v1';
const playLogStorageKey = 'jejulivelab.playlog.v1';

class ActivityProgress extends ChangeNotifier {
  static const missionTotal = 20;
  static const playTotal = 2;

  Map<String, String> chapter = {};
  Map<String, String> mission = {};
  Map<String, String> play = {};
  List<Map<String, String>> playLog = [];
  bool loaded = false;

  Future<void> load() async {
    if (loaded) return;
    final prefs = await SharedPreferences.getInstance();
    final progress = _decodeProgress(prefs.getString(progressStorageKey));
    chapter = progress['chapter']!;
    mission = progress['mission']!;
    play = progress['play']!;
    playLog = _decodePlayLog(prefs.getString(playLogStorageKey));
    loaded = true;
    notifyListeners();
  }

  Future<void> markChapterDone(String id, {DateTime? at}) async {
    await load();
    if (chapter.containsKey(id)) return;
    chapter = {...chapter, id: kstDate(at ?? DateTime.now())};
    await _save();
    notifyListeners();
  }

  Future<bool> mergeWebStorage({
    required String? progressJson,
    required String? playLogJson,
  }) async {
    await load();
    final remote = _decodeProgress(progressJson);
    final mergedChapter = {...chapter, ...remote['chapter']!};
    final mergedMission = {...mission, ...remote['mission']!};
    final mergedPlay = {...play, ...remote['play']!};
    final mergedLog = _mergePlayLogs(playLog, _decodePlayLog(playLogJson));
    final changed =
        !mapEquals(chapter, mergedChapter) ||
        !mapEquals(mission, mergedMission) ||
        !mapEquals(play, mergedPlay) ||
        jsonEncode(playLog) != jsonEncode(mergedLog);
    if (!changed) return false;
    chapter = mergedChapter;
    mission = mergedMission;
    play = mergedPlay;
    playLog = mergedLog;
    await _save();
    notifyListeners();
    return true;
  }

  String get progressJson =>
      jsonEncode({'chapter': chapter, 'mission': mission, 'play': play});

  String get playLogJson => jsonEncode(playLog);

  Future<void> _save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(progressStorageKey, progressJson);
    await prefs.setString(playLogStorageKey, playLogJson);
  }
}

Map<String, Map<String, String>> _decodeProgress(String? raw) {
  final empty = <String, Map<String, String>>{
    'chapter': {},
    'mission': {},
    'play': {},
  };
  if (raw == null) return empty;
  try {
    final value = jsonDecode(raw);
    if (value is! Map) return empty;
    for (final kind in empty.keys) {
      final values = value[kind];
      if (values is Map) {
        empty[kind] = {
          for (final entry in values.entries)
            if (entry.key is String &&
                entry.value is String &&
                RegExp(r'^[a-z0-9-]+$').hasMatch(entry.key as String) &&
                RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(entry.value as String))
              entry.key as String: entry.value as String,
        };
      }
    }
  } on FormatException {
    return empty;
  }
  return empty;
}

List<Map<String, String>> _decodePlayLog(String? raw) {
  if (raw == null) return [];
  try {
    final value = jsonDecode(raw);
    if (value is! List) return [];
    return [
      for (final row in value)
        if (row is Map &&
            row['date'] is String &&
            RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(row['date'] as String) &&
            const {'windmill', 'iss'}.contains(row['game']) &&
            row['result'] is String)
          {
            'date': row['date'] as String,
            'game': row['game'] as String,
            'result': row['result'] as String,
          },
    ].take(30).toList();
  } on FormatException {
    return [];
  }
}

List<Map<String, String>> _mergePlayLogs(
  List<Map<String, String>> current,
  List<Map<String, String>> incoming,
) {
  final merged = <String, Map<String, String>>{
    for (final row in [...incoming, ...current])
      '${row['date']}:${row['game']}': row,
  };
  final rows = merged.values.toList()
    ..sort((a, b) => b['date']!.compareTo(a['date']!));
  return rows.take(30).toList();
}
