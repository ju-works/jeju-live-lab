import 'package:flutter/material.dart';

import '../models/now.dart';
import '../theme.dart';
import 'crew_card.dart';
import 'mascot.dart';

/// 흰 큰 판(웹 시안의 Panel). 아래쪽에 옅은 주황 그림자로 살짝 떠 보이게.
class SoftCard extends StatelessWidget {
  const SoftCard({super.key, required this.child, this.padding = const EdgeInsets.all(18), this.color = AppColors.panel});
  final Widget child;
  final EdgeInsets padding;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    padding: padding,
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(AppRadius.card),
      border: Border.all(color: const Color(0x80F3E4CF)),
      boxShadow: const [BoxShadow(color: Color(0x14E8621A), offset: Offset(0, 6))],
    ),
    child: child,
  );
}

/// 판 제목 + 세로줄 + 작은 설명 + 오른쪽 칸(웹 시안의 SectionTitle).
class SectionTitle extends StatelessWidget {
  const SectionTitle({super.key, required this.title, this.sub, this.trailing});
  final String title;
  final String? sub;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: AppColors.ink),
        ),
        if (sub != null) ...[
          Container(width: 1, height: 14, margin: const EdgeInsets.symmetric(horizontal: 10), color: AppColors.line),
          Flexible(
            child: Text(
              sub!,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 13, color: AppColors.muted),
            ),
          ),
        ],
        if (trailing != null) ...[const Spacer(), trailing!],
      ],
    ),
  );
}

/// 색 동그라미 안의 선 아이콘(이모지 대신).
class IconDot extends StatelessWidget {
  const IconDot({super.key, required this.icon, required this.color, this.size = 40});
  final IconData icon;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(color: color.withValues(alpha: 0.12), shape: BoxShape.circle),
    child: Icon(icon, color: color, size: size * 0.52),
  );
}

/// 둥근 작은 꼬리표(칭호 · 장 번호 등).
class Tag extends StatelessWidget {
  const Tag(this.text, {super.key, this.bg = AppColors.peach, this.fg = AppColors.orangeDeep, this.border});
  final String text;
  final Color bg, fg;
  final Color? border;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
    decoration: BoxDecoration(
      color: bg,
      borderRadius: BorderRadius.circular(99),
      border: border != null ? Border.all(color: border!, width: 1.5) : null,
    ),
    child: Text(
      text,
      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: fg),
    ),
  );
}

/// 화면 맨 위: 안내 친구 + 제목 + 설명.
class PageHeader extends StatelessWidget {
  const PageHeader({super.key, required this.title, required this.sub, this.mood = MascotMood.hi, this.crewId});
  final String title, sub;
  final MascotMood mood;
  final String? crewId;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: AppColors.ink),
              ),
              const SizedBox(height: 2),
              Text(sub, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
            ],
          ),
        ),
        if (crewId case final id?)
          CrewTile(id: id, size: 64)
        else
          Container(
            width: 64,
            height: 64,
            decoration: const BoxDecoration(color: AppColors.peach, shape: BoxShape.circle),
            alignment: Alignment.center,
            child: const CrewTile(id: 'cosmos', size: 60),
          ),
      ],
    ),
  );
}

/// 데모 데이터일 때 작게 알립니다(지금 값처럼 보이지 않게).
class DemoBanner extends StatelessWidget {
  const DemoBanner({super.key, required this.data});
  final JejuNow? data;

  @override
  Widget build(BuildContext context) {
    final d = data;
    if (d == null || !d.isDemo) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.butter,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0x66E8621A)),
      ),
      child: Text('※ 데모 화면: ${d.demoRecorded} 에 실제로 받은 공공데이터를 다시 보여 주고 있어요. 지금 제주의 값이 아니에요.', style: const TextStyle(fontSize: 12, color: AppColors.brown, fontWeight: FontWeight.w600)),
    );
  }
}

/// 아이콘 + 라벨 + 값 한 줄(지금 제주 썸네일).
class ValueRow extends StatelessWidget {
  const ValueRow({super.key, required this.icon, required this.color, required this.label, required this.value});
  final IconData icon;
  final Color color;
  final String label, value;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 8),
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(color: AppColors.tile, borderRadius: BorderRadius.circular(18)),
    child: Row(
      children: [
        IconDot(icon: icon, color: color, size: 34),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.center,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(label, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: AppColors.ink),
              ),
            ],
          ),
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
          selectedColor: AppColors.orange,
          backgroundColor: AppColors.tile,
          labelStyle: TextStyle(fontWeight: FontWeight.w700, color: value == it.key ? Colors.white : AppColors.ink),
          showCheckmark: false,
        ),
    ],
  );
}
