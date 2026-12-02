import 'package:flutter/material.dart';

import '../models/now.dart';
import '../theme.dart';

/// 둥근 흰 카드(웹 시안의 Card).
class SoftCard extends StatelessWidget {
  const SoftCard({super.key, required this.child, this.padding = const EdgeInsets.all(16), this.color = AppColors.surface});
  final Widget child;
  final EdgeInsets padding;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    padding: padding,
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(AppRadius.card),
      boxShadow: const [BoxShadow(color: Color(0x141C2327), blurRadius: 24, offset: Offset(0, 8))],
    ),
    child: child,
  );
}

/// 데모 데이터일 때 크게 알립니다(지금 값처럼 보이지 않게).
class DemoBanner extends StatelessWidget {
  const DemoBanner({super.key, required this.data});
  final JejuNow? data;

  @override
  Widget build(BuildContext context) {
    final d = data;
    if (d == null || !d.isDemo) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: const Color(0x1AC9500C),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0x66C9500C)),
      ),
      child: Text.rich(
        TextSpan(
          children: [
            const TextSpan(
              text: '데모 화면이에요. ',
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
            TextSpan(text: '서버에 닿지 못해서 ${d.demoRecorded} 에 실제로 받은 공공데이터를 다시 보여 주고 있어요. 지금 제주의 값이 아니에요.'),
          ],
        ),
        style: const TextStyle(fontSize: 13),
      ),
    );
  }
}

/// 라벨 + 값 한 줄(지금 제주 칸).
class ValueRow extends StatelessWidget {
  const ValueRow({super.key, required this.emoji, required this.label, required this.value});
  final String emoji, label, value;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 6),
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
    decoration: BoxDecoration(color: AppColors.mist, borderRadius: BorderRadius.circular(16)),
    child: Row(
      children: [
        Text('$emoji  $label', style: const TextStyle(fontSize: 14)),
        const Spacer(),
        Text(
          value,
          style: const TextStyle(fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()]),
        ),
      ],
    ),
  );
}

/// 고를 수 있는 둥근 칩 묶음.
class ChoiceChips extends StatelessWidget {
  const ChoiceChips({super.key, required this.items, required this.value, required this.onChanged});
  final List<({String key, String emoji, String label})> items;
  final String? value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 8,
    children: [
      for (final it in items)
        ChoiceChip(
          label: Text('${it.emoji.isEmpty ? '' : '${it.emoji} '}${it.label}'),
          selected: value == it.key,
          onSelected: (_) => onChanged(it.key),
          selectedColor: AppColors.ink,
          labelStyle: TextStyle(color: value == it.key ? Colors.white : AppColors.ink),
          showCheckmark: false,
        ),
    ],
  );
}
