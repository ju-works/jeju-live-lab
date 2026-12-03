import 'package:flutter/material.dart';

/// 마스코트: 제주 탐구 5인방 전신 그림(투명 PNG, assets/images/crew_*.png). 기본은 대표 친구 뀰.
/// 예전 바람귤 자리를 그대로 쓰도록 mood 는 남겨 두었어요(그림은 바뀌지 않음).
enum MascotMood { hi, wow, think }

/// 숨비(바다·용천수) · 살랑(바람·햇빛·기온) · 뀰(대표·안내·노트) · 반짝(우주·달·해 높이·낮 길이) · 돌돌(한라산·오름·지형)
enum Crew {
  sumbi('숨비'),
  sallang('살랑'),
  gyul('뀰'),
  banjjak('반짝'),
  doldol('돌돌');

  const Crew(this.label);
  final String label;
  String get asset => 'assets/images/crew_$name.png';
}

/// 도감 장 → 맡은 친구(웹 data/crew.ts 의 CREW_OF_CHAPTER 와 같음)
Crew crewOfChapter(String id) => switch (id) {
      'haenyeo-tide' || 'spring-water' => Crew.sumbi,
      'offshore-wind' || 'solar-island' => Crew.sallang,
      'iss-over-jeju' || 'small-satellite' || 'canopus' => Crew.banjjak,
      'oreum' || 'korean-fir' || 'basalt-holes' || 'gotjawal' || 'stone-wall' => Crew.doldol,
      _ => Crew.gyul,
    };

class Mascot extends StatelessWidget {
  const Mascot({super.key, this.size = 120, this.mood = MascotMood.hi, this.who = Crew.gyul});
  final double size;
  final MascotMood mood;
  final Crew who;

  /// 전신 비율 그대로: 높이만 맞추고 너비는 그림 비율대로
  @override
  Widget build(BuildContext context) => Image.asset(who.asset, height: size, fit: BoxFit.contain, semanticLabel: who.label);
}
