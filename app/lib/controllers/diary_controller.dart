import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/api_client.dart';
import '../models/diary.dart';
import '../models/now.dart';

/// 데이터 일기와 내 학급(별명 + 코드). 이 기기에만 저장합니다(웹과 같은 저장 이름).
class DiaryController extends ChangeNotifier {
  DiaryController(this.api);
  final ApiClient api;

  static const diaryKey = 'jll-diary-v1';
  static const studentKey = 'jll-class-student-v1';
  static const profileClassPendingKey = 'jll-profile-class-pending-v1';

  List<DiaryEntry> entries = [];
  ({String code, String name, String nickname})? student;
  String message = '';
  bool busy = false;
  bool _loaded = false;

  /// Transfers only an explicit profile save to this installation's diary WebView.
  Future<void> saveProfileClass(String code, String nickname) async {
    final existing = student;
    final name = existing?.code == code
        ? existing!.name
        : (await api.getClass(code)).name;
    final prefs = await SharedPreferences.getInstance();
    final fields = [code, name, nickname];
    await prefs.setStringList(studentKey, fields);
    await prefs.setStringList(profileClassPendingKey, fields);
    student = (code: code, name: name, nickname: nickname);
    notifyListeners();
  }

  Future<List<String>?> pendingProfileClass() async =>
      (await SharedPreferences.getInstance()).getStringList(profileClassPendingKey);

  Future<void> clearPendingProfileClass(List<String> sent) async {
    final prefs = await SharedPreferences.getInstance();
    if (listEquals(prefs.getStringList(profileClassPendingKey), sent)) {
      await prefs.remove(profileClassPendingKey);
    }
  }

  Future<void> load() async {
    if (_loaded) return;
    final prefs = await SharedPreferences.getInstance();
    entries = parseDiary(prefs.getString(diaryKey));
    final s = prefs.getStringList(studentKey);
    student = s != null && s.length == 3 ? (code: s[0], name: s[1], nickname: s[2]) : null;
    _loaded = true;
    notifyListeners();
  }

  Future<String> mergeWebStorage(String? raw) async {
    await load();
    final merged = mergeDiaryEntries(entries, parseDiary(raw));
    final nextJson = encodeDiary(merged);
    if (nextJson != encodeDiary(entries)) {
      entries = merged;
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(diaryKey, nextJson);
      notifyListeners();
    }
    return nextJson;
  }

  DiaryEntry? todayEntry(JejuNow now) {
    final date = entryDate(now, DateTime.now());
    return entries.where((e) => e.date == date).firstOrNull;
  }

  Future<void> save(JejuNow now, {String? sky, String? feel, String note = '', String? predictWind}) async {
    entries = upsertEntry(entries, makeEntry(now, DateTime.now(), sky: sky, feel: feel, note: note, predictWind: predictWind));
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(diaryKey, encodeDiary(entries));
    message = '오늘 일기를 적었어요! 내일 또 만나요.';
    notifyListeners();
  }

  Future<void> remove(String date) async {
    entries = entries.where((e) => e.date != date).toList();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(diaryKey, encodeDiary(entries));
    notifyListeners();
  }

  /// 학급 들어가기. 코드는 6글자(헷갈리는 0·O·1·I·L 없음), 별명에 전화번호·이메일·주소 낱말은 막습니다.
  Future<void> join(String rawCode, String nickname) async {
    final code = normalizeCode(rawCode);
    final problem = nicknameProblem(nickname);
    if (code == null) return _say('학급 코드는 6글자예요. 칠판의 코드를 다시 확인해 주세요.');
    if (problem != null) return _say(problem);
    busy = true;
    notifyListeners();
    try {
      final info = await api.getClass(code);
      student = (code: info.code, name: info.name, nickname: nickname.trim());
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(studentKey, [info.code, info.name, nickname.trim()]);
      message = '${info.name}에 들어왔어요!';
    } catch (e) {
      message = '$e';
    }
    busy = false;
    notifyListeners();
  }

  Future<void> leave() async {
    student = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(studentKey);
    message = '';
    notifyListeners();
  }

  Future<void> send(DiaryEntry entry) async {
    final s = student;
    if (s == null) return;
    busy = true;
    notifyListeners();
    try {
      await api.submitDiary(s.code, s.nickname, entry);
      message = '선생님께 보냈어요! 고쳐 쓰고 다시 보내면 새 것으로 바뀌어요.';
    } catch (e) {
      message = '$e';
    }
    busy = false;
    notifyListeners();
  }

  void _say(String m) {
    message = m;
    notifyListeners();
  }
}

List<DiaryEntry> mergeDiaryEntries(
  List<DiaryEntry> current,
  List<DiaryEntry> incoming,
) {
  final byDate = {for (final entry in current) entry.date: entry};
  for (final entry in incoming) {
    final previous = byDate[entry.date];
    if (previous == null) {
      byDate[entry.date] = entry;
      continue;
    }
    final incomingIsNewer =
        entry.observedAt.compareTo(previous.observedAt) >= 0;
    final newer = incomingIsNewer ? entry : previous;
    final older = incomingIsNewer ? previous : entry;
    byDate[entry.date] = DiaryEntry(
      date: entry.date,
      observedAt: newer.observedAt,
      demo: newer.demo,
      values: {
        for (final meta in valueMeta)
          meta.key: newer.values[meta.key] ?? older.values[meta.key],
      },
      sky: newer.sky ?? older.sky,
      feel: newer.feel ?? older.feel,
      predictWind: newer.predictWind ?? older.predictWind,
      note: newer.note.trim().isNotEmpty ? newer.note : older.note,
    );
  }
  final merged = byDate.values.toList()
    ..sort((a, b) => a.date.compareTo(b.date));
  return merged.length > keepDays
      ? merged.sublist(merged.length - keepDays)
      : merged;
}

const codeChars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

String? normalizeCode(String text) {
  final code = text.trim().toUpperCase().replaceAll(RegExp(r'[\s-]'), '');
  return code.length == 6 && code.split('').every(codeChars.contains) ? code : null;
}

String? nicknameProblem(String nick) {
  final n = nick.trim();
  if (n.isEmpty || n.length > 10) return '닉네임은 1~10글자로 적어 주세요.';
  if (RegExp(r'\d{4,}|@|https?:|www\.').hasMatch(n) || RegExp(r'[가-힣]+(동|로|길|아파트)(\s|$)').hasMatch(n)) {
    return '닉네임에는 전화번호·주소·이메일을 적지 않아요. 별명으로 적어 주세요.';
  }
  return null;
}
