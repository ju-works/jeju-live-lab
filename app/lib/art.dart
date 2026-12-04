// 그림 카드 슬롯 · 등장 모션 — 웹 lib/art.ts · components/ArtCard.tsx 와 같은 규칙.
// Claude 로 만든 그림을 assets/art/<슬롯>.webp 에 넣고 assets/data/art.json 의 ready 에 적으면 바뀌어요(assets/art/README.md).
// 목록에 없으면 지금 그림(svg)이나 이모지로 보여 줘요.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter_svg/flutter_svg.dart';

String artSlot(String kind, String id) => '$kind-$id';

class ArtManifest {
  static String ext = 'webp';
  static Set<String> ready = {};

  static void apply(Map<String, dynamic> j) {
    ext = j['ext'] as String? ?? 'webp';
    ready = {for (final s in (j['ready'] as List? ?? const [])) s as String};
  }

  /// 앱 시작 때 한 번. 못 읽어도 빈 목록(= 지금 그림)으로 계속해요.
  static Future<void> load() async {
    try {
      apply(jsonDecode(await rootBundle.loadString('assets/data/art.json')) as Map<String, dynamic>);
    } catch (_) {}
  }

  /// 준비된 그림의 에셋 경로. 없으면 null.
  static String? path(String slot) => ready.contains(slot) ? 'assets/art/$slot.$ext' : null;
}

/// 그림 카드 한 장: 준비된 그림 → 대신 그림(svg) → 이모지 순서.
class ArtSlot extends StatelessWidget {
  const ArtSlot({super.key, required this.slot, this.fallbackSvg, this.emoji = '🖼️', this.emojiSize = 34, this.bg = const Color(0xFFFFF3E6)});
  final String slot;
  final String? fallbackSvg;
  final String emoji;
  final double emojiSize;
  final Color bg;

  @override
  Widget build(BuildContext context) {
    Widget emojiTile() => Center(child: Text(emoji, style: TextStyle(fontSize: emojiSize)));
    Widget fallback() => fallbackSvg != null ? SvgPicture.asset(fallbackSvg!, fit: BoxFit.contain) : emojiTile();
    final p = ArtManifest.path(slot);
    return ColoredBox(
      color: bg,
      child: SizedBox.expand(
        child: p != null ? Image.asset(p, fit: BoxFit.contain, errorBuilder: (_, _, _) => fallback()) : fallback(),
      ),
    );
  }
}

/// 아래에서 살짝 떠오르며 등장(웹 .rise-in). index 로 차례차례. 기기에서 움직임 줄이기를 켜면 바로 보여요.
class PopIn extends StatelessWidget {
  const PopIn({super.key, this.index = 0, required this.child});
  final int index;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.maybeDisableAnimationsOf(context) ?? false) return child;
    final ms = 380 + 50 * index.clamp(0, 8);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: ms),
      curve: Interval((ms - 380) / ms, 1, curve: Curves.easeOutCubic),
      builder: (context, t, child) => Opacity(
        opacity: t,
        child: Transform.translate(offset: Offset(0, 14 * (1 - t)), child: child),
      ),
      child: child,
    );
  }
}
