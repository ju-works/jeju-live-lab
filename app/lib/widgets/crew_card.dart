// 탐구 친구 얼굴 · 전신 카드, 두 줄 말풍선, 좌우로 넘기는 친구 고르기.
// 웹 components/CrewAvatar · CrewBubble · CrewPicker 와 같은 모양.
import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/material.dart';

import '../models/crew.dart';
import '../theme.dart';

const faceScale = <String, double>{
  'gyul': .94, 'lighthouse': .96, 'camellia': .94, 'sprout': .95, 'sallang': .96, 'droplet': .95,
  'sumbi': .95, 'doldol': .96, 'hallasan': 1, 'cosmos': .95, 'banjjak': .95, 'byeori': 1,
};

class CrewTile extends StatelessWidget {
  const CrewTile({super.key, required this.id, this.size = 56, this.fullBody = false, this.showBackground = true});
  final String id;
  final double size;
  final bool fullBody;
  final bool showBackground;

  @override
  Widget build(BuildContext context) {
    final c = crewById(id);
    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * 0.06),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.3),
        gradient: showBackground ? LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [c.color.withValues(alpha: 0.08), c.color.withValues(alpha: 0.18)],
        ) : null,
      ),
      alignment: Alignment.bottomCenter,
      child: Transform.scale(scale: fullBody ? 1 : (faceScale[id] ?? 1), child: Image.asset(fullBody ? c.asset : c.faceAsset, fit: BoxFit.contain, semanticLabel: c.name)),
    );
  }
}

class ActiveCrewTile extends StatelessWidget {
  const ActiveCrewTile({super.key, this.size = 56, this.fullBody = false, this.showBackground = true});
  final double size;
  final bool fullBody;
  final bool showBackground;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<String>(
    valueListenable: crewPick,
    builder: (_, id, _) => CrewTile(id: id, size: size, fullBody: fullBody, showBackground: showBackground),
  );
}

/// 친구 그림 + 2줄 말풍선(줄은 바꿔 줄 수 있어요)
class CrewSay extends StatelessWidget {
  const CrewSay({super.key, required this.id, this.lines, this.height = 72});
  final String id;
  final (String, String)? lines;
  final double height;

  @override
  Widget build(BuildContext context) {
    final c = crewById(id);
    final (a, b) = lines ?? (c.line1, c.line2);
    return Row(
      children: [
        Image.asset(c.asset, height: height, fit: BoxFit.contain),
        const SizedBox(width: 10),
        Expanded(
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(c.name, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: c.color)),
                Text(a, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                Text(b, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w300)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// 좌우로 넘기며(손가락 스와이프 · 마우스 끌기) 고르는 친구 줄. 고른 친구는 테두리 · 살짝 커짐, 가운데로 옮겨요.
class CrewPicker extends StatefulWidget {
  const CrewPicker({
    super.key,
    required this.value,
    required this.onChanged,
    this.portraitCarousel = false,
  });
  final String value;
  final ValueChanged<String> onChanged;
  final bool portraitCarousel;

  static const itemWidth = 84.0, gap = 8.0, pad = 16.0;

  @override
  State<CrewPicker> createState() => _CrewPickerState();
}

class _CrewPickerState extends State<CrewPicker> {
  final ctrl = ScrollController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => _center(animate: false),
    );
  }

  @override
  void didUpdateWidget(CrewPicker old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value) _center();
  }

  @override
  void dispose() {
    ctrl.dispose();
    super.dispose();
  }

  void _center({bool animate = true}) {
    if (!mounted || !ctrl.hasClients) return;
    final i = orderedCrewList.indexWhere((c) => c.id == widget.value);
    final view = ctrl.position.viewportDimension;
    final target =
        (CrewPicker.pad +
                i * (CrewPicker.itemWidth + CrewPicker.gap) +
                CrewPicker.itemWidth / 2 -
                view / 2)
            .clamp(0.0, ctrl.position.maxScrollExtent);
    final reduce = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (animate && !reduce) {
      ctrl.animateTo(
        target,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
      );
    } else {
      ctrl.jumpTo(target);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.portraitCarousel) return _portraitCarousel(context);
    return SizedBox(
      height: 118,
      child: ScrollConfiguration(
        // 마우스 · 트랙패드로도 끌어서 넘기고, 스크롤바는 숨겨요
        behavior: ScrollConfiguration.of(context).copyWith(
          scrollbars: false,
          dragDevices: PointerDeviceKind.values.toSet(),
        ),
        child: ListView.separated(
          key: const ValueKey('crew-picker'),
          controller: ctrl,
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.symmetric(
            horizontal: CrewPicker.pad,
            vertical: 6,
          ),
          itemCount: orderedCrewList.length,
          separatorBuilder: (_, _) => const SizedBox(width: CrewPicker.gap),
          itemBuilder: (context, i) {
            final c = orderedCrewList[i];
            final on = c.id == widget.value;
            return Semantics(
              selected: on,
              button: true,
              label: '${c.name} 고르기',
              child: GestureDetector(
                key: ValueKey('crew-${c.id}'),
                onTap: () => widget.onChanged(c.id),
                child: AnimatedScale(
                  scale: on ? 1.04 : 1,
                  duration: const Duration(milliseconds: 180),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    width: CrewPicker.itemWidth,
                    padding: const EdgeInsets.fromLTRB(6, 8, 6, 6),
                    decoration: BoxDecoration(
                      color: on
                          ? Colors.white
                          : Colors.white.withValues(alpha: 0.6),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: on ? c.color : Colors.transparent,
                        width: 2.5,
                      ),
                    ),
                    child: Column(
                      children: [
                        CrewTile(id: c.id, size: 60, showBackground: false),
                        const SizedBox(height: 6),
                        Text(
                          c.name,
                          maxLines: 1,
                          softWrap: false,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: on ? c.color : AppColors.ink,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _portraitCarousel(BuildContext context) {
    final count = orderedCrewList.length;
    final index = orderedCrewList.indexWhere((crew) => crew.id == widget.value);
    Crew at(int offset) => orderedCrewList[(index + offset) % count];
    void move(int offset) => widget.onChanged(at(offset).id);
    return LayoutBuilder(
      builder: (context, constraints) {
        final reach = constraints.maxWidth >= 245 ? 2 : 1;
        return Column(
          children: [
            Row(
              children: [
                IconButton(
                  tooltip: '이전 캐릭터',
                  onPressed: () => move(-1),
                  icon: const Icon(Icons.chevron_left),
                ),
                Expanded(
                  child: GestureDetector(
                    key: const ValueKey('crew-picker'),
                    onHorizontalDragEnd: (details) {
                      final speed = details.primaryVelocity ?? 0;
                      if (speed.abs() > 40) move(speed < 0 ? 1 : -1);
                    },
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        for (var offset = -reach; offset <= reach; offset++)
                          Expanded(
                            flex: offset == 0 ? 5 : 4,
                            child: _portraitCard(
                              context,
                              at(offset),
                              offset == 0,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                IconButton(
                  tooltip: '다음 캐릭터',
                  onPressed: () => move(1),
                  icon: const Icon(Icons.chevron_right),
                ),
              ],
            ),
            Text(
              '${index + 1} / $count',
              style: const TextStyle(fontSize: 12, color: AppColors.muted),
            ),
          ],
        );
      },
    );
  }

  Widget _portraitCard(BuildContext context, Crew crew, bool selected) {
    return Semantics(
      selected: selected,
      button: true,
      child: InkWell(
        key: ValueKey('crew-${crew.id}'),
        borderRadius: BorderRadius.circular(14),
        onTap: () => widget.onChanged(crew.id),
        child: Container(
          padding: const EdgeInsets.fromLTRB(1, 4, 1, 4),
          decoration: BoxDecoration(
            color: selected ? AppColors.cream : Colors.transparent,
            border: Border.all(
              color: selected ? AppColors.orangeDeep : Colors.transparent,
              width: 1.5,
            ),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Column(
            children: [
              AspectRatio(
                aspectRatio: 0.74,
                child: Image.asset(
                  switch (crew.id) {
                    'byeori' => 'assets/images/crew_profile_byeori.png',
                    'hallasan' => 'assets/images/crew_profile_hallasan.png',
                    _ => crew.asset,
                  },
                  fit: BoxFit.contain,
                  alignment: Alignment.bottomCenter,
                  excludeFromSemantics: true,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                crew.name,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: selected ? 12 : 11,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
