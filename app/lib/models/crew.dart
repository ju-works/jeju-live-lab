// 탐구 친구 12명 — 웹 web/src/data/crew.ts 와 같은 id · 이름 · 색 · 2줄 말풍선 · 주제 매칭.
// 새 마스코트 5종(등대 · 새싹 · 동백꽃 · 우주 · 물방울)이 주제별 기본 안내, 기존 5인방도 그대로 함께 써요.
// 작은 안내 그림은 얼굴 WebP, 큰 활동 그림은 기존 전신 PNG를 써요.
import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart';
import 'package:shared_preferences/shared_preferences.dart';

class Crew {
  final String id, name, role;
  final Color color;
  final String line1, line2;
  const Crew(this.id, this.name, this.role, this.color, this.line1, this.line2);
  String get asset => 'assets/images/crew_$id.png';
  String get faceAsset => 'assets/images/crew_face_$id.webp';
}

const newCrew = ['gyul', 'lighthouse', 'camellia', 'sprout', 'sallang', 'droplet', 'sumbi', 'doldol', 'hallasan', 'cosmos', 'banjjak', 'byeori'];

/// 탐구 친구 전체 목록
const crewList = [
  Crew('lighthouse', '말등대', '바다 · 해안 · 오늘의 제주 길잡이', Color(0xFFC8372D), '반짝반짝, 내가 길을 비춰 줄게!', '오늘 제주 바다는 어떤 모습일까?'),
  Crew('sprout', '새싹', '한라산 · 오름 · 숲 · 자연 도감', Color(0xFF5A9A3C), '돋보기로 자세히 들여다보자!', '오름 숲에는 누가 살고 있을까?'),
  Crew('camellia', '동백이', '계절 · 관찰 기록 · 나의 탐구 노트', Color(0xFFC43D4B), '본 것을 쓱쓱 적어 두자!', '어제랑 오늘, 무엇이 달라졌을까?'),
  Crew('cosmos', '우주', '밤하늘 · 천문 · 오늘의 도전', Color(0xFF3B4296), '망원경으로 밤하늘을 보자!', '오늘 밤 우주 집이 지나갈까?'),
  Crew('droplet', '물방울', '에너지 · 바이오 · 미래 연구소', Color(0xFF2F86C9), '물 한 방울에도 과학이 있어!', '바람과 물로 무엇을 만들까?'),
  Crew('sumbi', '숨비', '바다 · 물때 · 용천수', Color(0xFF2B7BB9), '바닷물이 쑥 들어왔다 쏙 나가요!', '지금은 밀물일까, 썰물일까?'),
  Crew('sallang', '살랑', '바람 · 에너지 · 풍차', Color(0xFF3A9BD5), '후~ 바람 친구가 놀러 왔어!', '오늘은 살랑살랑일까, 쌩쌩일까?'),
  Crew('gyul', '뀰', '대표 안내 · 나의 탐구 노트', Color(0xFFE8621A), '안녕! 오늘 제주는 어때?', '같이 보고, 적고, 놀라 보자!'),
  Crew('banjjak', '누리', '우주 집 · 밤하늘 · 별 · 달', Color(0xFF5560C8), '저 위에 우주 집이 날아가!', '오늘 밤 달님은 어떤 모양일까?'),
  Crew('doldol', '돌돌', '한라산 · 오름 · 높이', Color(0xFF5D5D66), '영차영차, 높이 올라가 보자!', '한라산 꼭대기는 더 추울까?'),
  Crew('byeori', '별이', '별 · 밤하늘 · 우주 관찰', Color(0xFFE4B51B), '별이 반짝반짝 빛나!', '오늘 밤 하늘을 살펴볼까?'),
  Crew('hallasan', '한라', '한라산 · 오름 · 제주 자연', Color(0xFF5A9A3C), '한라산 꼭대기를 살펴보자!', '높이가 달라지면 무엇이 달라질까?'),
];

/// 웹 CrewPicker와 같은 전체 선택 순서.
const crewPickerOrder = [
  'gyul',
  'lighthouse',
  'camellia',
  'sprout',
  'sallang',
  'droplet',
  'sumbi',
  'doldol',
  'hallasan',
  'cosmos',
  'banjjak',
  'byeori',
];
final orderedCrewList = crewPickerOrder.map(crewById).toList(growable: false);

/// 고른 탐구 친구 id. 기기에 저장해서 앱을 다시 열어도 그대로(웹과 같은 키).
const mateKey = 'jejulivelab.mate.v1';
const mateProfileUpdatedAtKey = 'jejulivelab.mate.updated-at.v1';
final crewPick = ValueNotifier<String>('cosmos');

Future<int> mateProfileUpdatedAt() async {
  try {
    return (await SharedPreferences.getInstance()).getInt(mateProfileUpdatedAtKey) ?? 0;
  } catch (_) {
    return 0;
  }
}

Future<void> applySyncedMateProfile({
  required String id,
  required String nickname,
  required int updatedAt,
}) async {
  if (!crewList.any((crew) => crew.id == id)) return;
  final customName = nickname.trim() == crewById(id).name ? '' : nickname.trim();
  crewPick.value = id;
  mateName.value = customName;
  final prefs = await SharedPreferences.getInstance();
  await prefs.setString(mateKey, id);
  if (customName.isEmpty) {
    await prefs.remove(mateNameKey);
  } else {
    await prefs.setString(mateNameKey, customName);
  }
  await prefs.setInt(mateProfileUpdatedAtKey, updatedAt);
}

void _markMateProfileUpdated() {
  final now = DateTime.now().millisecondsSinceEpoch;
  SharedPreferences.getInstance()
      .then((prefs) => prefs.setInt(mateProfileUpdatedAtKey, now))
      .catchError((_) => false);
}

Future<void> loadCrewPick() async {
  try {
    final v = (await SharedPreferences.getInstance()).getString(mateKey);
    if (v != null && crewList.any((c) => c.id == v)) crewPick.value = v;
  } catch (_) {}
}

void pickCrew(String id) {
  crewPick.value = id;
  SharedPreferences.getInstance().then((p) => p.setString(mateKey, id)).catchError((_) => false);
  _markMateProfileUpdated();
}

/// 탐구 친구(나) 닉네임 — 기기에만 저장(웹과 같은 키), AI 로 보내지 않아요.
/// 빈 문자열('')이면 현재 선택한 마스코트의 기본 이름을 표시합니다.
const mateNameKey = 'jejulivelab.mateName.v1';
const mateNameDefault = '';
final mateName = ValueNotifier<String>('');

String displayMateName(String crewId, String customName) {
  final t = customName.trim();
  return t.isNotEmpty ? t : crewById(crewId).name;
}

Future<void> loadMateName() async {
  try {
    final v = (await SharedPreferences.getInstance()).getString(mateNameKey);
    if (v != null && v.trim().isNotEmpty) mateName.value = v.trim();
  } catch (_) {}
}

void saveMateName(String v) {
  final trimmed = v.trim();
  mateName.value = trimmed;
  SharedPreferences.getInstance().then((p) => trimmed.isEmpty ? p.remove(mateNameKey) : p.setString(mateNameKey, trimmed)).catchError((_) => false);
  _markMateProfileUpdated();
}

Crew crewById(String id) => crewList.firstWhere((c) => c.id == id, orElse: () => crewList.first);

/// 도감 장 → 안내하는 친구(웹 CREW_OF_CHAPTER 와 같음)
const crewOfChapter = {
  'haenyeo-tide': 'lighthouse',
  'basalt-holes': 'camellia', 'stone-wall': 'camellia',
  'oreum': 'sprout', 'gotjawal': 'sprout', 'korean-fir': 'sprout',
  'iss-over-jeju': 'cosmos', 'small-satellite': 'cosmos', 'canopus': 'cosmos',
  'offshore-wind': 'droplet', 'solar-island': 'droplet', 'spring-water': 'droplet',
};
