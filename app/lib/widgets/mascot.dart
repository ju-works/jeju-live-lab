import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

/// 마스코트 바람귤 — 웹 components/Mascot.tsx 와 같은 그림(assets/images/mascot_*.svg).
enum MascotMood { hi, wow, think }

class Mascot extends StatelessWidget {
  const Mascot({super.key, this.size = 120, this.mood = MascotMood.hi});
  final double size;
  final MascotMood mood;

  @override
  Widget build(BuildContext context) => SvgPicture.asset('assets/images/mascot_${mood.name}.svg', width: size, height: size, semanticsLabel: '마스코트 바람귤');
}
