import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../art.dart';
import '../config.dart';
import '../models/crew.dart';
import '../models/diary.dart';
import '../models/now.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/helper_card.dart';

/// 나만의 탐구 노트(데이터 일기) — 웹 /diary 를 앱으로 옮김. 오늘 값 자동 기입 → 하늘 · 느낌 · 한 줄 → 내일 바람 예측,
/// 일주일 그래프 · 자연이 채점한 예측 · 규칙 찾기 · 우리 반에 내기(학급 코드).
class DiaryScreen extends StatelessWidget {
  const DiaryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([scope.now, scope.diary, crewPick]),
      builder: (context, _) {
        final data = scope.now.data;
        final diary = scope.diary;
        final today = data != null ? diary.todayEntry(data) : null;
        final end = data != null
            ? entryDate(data, DateTime.now())
            : (diary.entries.isNotEmpty ? diary.entries.last.date : null);
        final checks = checkPredictions(diary.entries);
        final clues = findClues(diary.entries);
        return SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
            children: [
              PageHeader(
                title: '탐구 노트',
                sub: '하루에 한 번, 오늘의 제주를 적어요 (3~5학년)',
                crewId: crewPick.value,
              ),
              if (ArtManifest.path('banner-diary') != null)
                ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: const SizedBox(
                    height: 126,
                    child: ArtSlot(slot: 'banner-diary'),
                  ),
                ),
              DemoBanner(data: data),
              const SizedBox(height: 10),
              if (end != null) ...[
                _WeekStamps(
                  end: end,
                  dates: diary.entries.map((e) => e.date).toSet(),
                ),
                const SizedBox(height: 10),
              ],
              if (data == null)
                const SoftCard(
                  child: Row(
                    children: [
                      SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.2,
                          color: AppColors.orange,
                        ),
                      ),
                      SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          '오늘의 제주를 불러오는 중이에요…',
                          style: TextStyle(
                            color: AppColors.muted,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                )
              else
                _TodayForm(
                  key: ValueKey(today?.date ?? 'new'),
                  data: data,
                  initial: today,
                ),
              if (today != null) ...[
                const SizedBox(height: 12),
                SoftCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SectionTitle(title: '오늘 관찰 한마디'),
                      HelperCard(
                        kind: 'note',
                        mascot: crewPick.value,
                        topic: '${shortDate(today.date)} 관찰',
                        facts: [
                          '기온 ${_v(today.values['temp'], '℃')}, 바람 ${_v(today.values['wind'], ' m/s')}, 한라산 ${_v(today.values['hallasan_temp'], '℃')}',
                          '하늘: ${skyChoices.where((x) => x.key == today.sky).firstOrNull?.label ?? '안 적음'}, 느낌: ${feelChoices.where((x) => x.key == today.feel).firstOrNull?.label ?? '안 적음'}',
                        ],
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 12),
              _ClassBox(today: today),
              const SizedBox(height: 12),
              if (diary.entries.isNotEmpty) ...[
                _NoteCards(entries: diary.entries),
                const SizedBox(height: 12),
              ],
              const SectionTitle(title: '일주일 그래프', sub: '기록이 없는 날은 —'),
              const SizedBox(height: 8),
              if (diary.entries.isEmpty || end == null)
                const SoftCard(
                  child: Text(
                    '아직 일기가 없어요. 오늘부터 적으면 매일 막대가 하나씩 생겨요.',
                    style: TextStyle(color: AppColors.muted),
                  ),
                )
              else
                for (final m in valueMeta.where(
                  (m) => [
                    'temp',
                    'wind',
                    'hallasan_temp',
                    'moon_age',
                  ].contains(m.key),
                ))
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _WeekBars(
                      title: m.label,
                      unit: m.unit,
                      digits: m.digits,
                      points: weekSeries(diary.entries, m.key, end),
                    ),
                  ),
              if (checks.isNotEmpty)
                SoftCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SectionTitle(
                        title: '자연이 채점한 바람 예측',
                        trailing: Tag(
                          '${checks.where((c) => c.hit).length}/${checks.length} 맞힘',
                        ),
                      ),
                      const SizedBox(height: 6),
                      for (final c in checks.reversed.take(7))
                        Text(
                          '${c.hit ? '맞힘' : '아쉬움'} · ${shortDate(c.date)}: ${predictChoices.firstWhere((p) => p.key == c.predicted).label} → 실제 ${c.before.toStringAsFixed(1)} → ${c.after.toStringAsFixed(1)} m/s',
                        ),
                    ],
                  ),
                ),
              const SizedBox(height: 12),
              SoftCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SectionTitle(
                      title: '규칙 찾기',
                      sub: '3일 이상 적으면 단서가 나와요',
                    ),
                    const SizedBox(height: 6),
                    if (clues.isEmpty)
                      const Text(
                        '3일 이상 적으면 내 기록에서 찾은 단서와 질문이 나타나요.',
                        style: TextStyle(color: AppColors.muted),
                      ),
                    for (final c in clues)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Text(
                          '• $c',
                          style: const TextStyle(height: 1.5),
                        ),
                      ),
                    const SizedBox(height: 4),
                    const Text(
                      '미래 연결 · 날마다 같은 시각에 재고 기록하는 일은 기상 연구원과 에너지 연구원이 가장 먼저 하는 일이에요.',
                      style: TextStyle(fontSize: 13, color: AppColors.muted),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _TodayForm extends StatefulWidget {
  const _TodayForm({super.key, required this.data, this.initial});
  final JejuNow data;
  final DiaryEntry? initial;

  @override
  State<_TodayForm> createState() => _TodayFormState();
}

class _TodayFormState extends State<_TodayForm> {
  late String? sky = widget.initial?.sky;
  late String? feel = widget.initial?.feel;
  late String? predict = widget.initial?.predictWind;
  late final TextEditingController note = TextEditingController(
    text: widget.initial?.note ?? '',
  );

  @override
  void dispose() {
    note.dispose();
    super.dispose();
  }

  int step = 0;
  static const _valueEmoji = {
    'temp': '🌡️',
    'wind': '🌬️',
    'humidity': '💧',
    'hallasan_temp': '⛰️',
    'water_temp': '🌊',
    'moon_age': '🌙',
  };
  static const _predictEmoji = {'more': '💨', 'same': '🍃', 'less': '🪶'};

  Widget _tiles(
    List<({String key, String emoji, String label})> items,
    String? value,
    ValueChanged<String> on,
  ) => Wrap(
    spacing: 8,
    runSpacing: 8,
    children: [
      for (final c in items)
        GestureDetector(
          key: ValueKey('pick-${c.key}'),
          onTap: () => setState(() => on(c.key)),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: 96,
            padding: const EdgeInsets.symmetric(vertical: 10),
            decoration: BoxDecoration(
              color: value == c.key ? const Color(0xFFFFE9D6) : Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: value == c.key
                    ? AppColors.orangeDeep
                    : const Color(0xFFF1E6D8),
                width: 2,
              ),
            ),
            child: Column(
              children: [
                Text(
                  c.emoji.isEmpty ? (_predictEmoji[c.key] ?? '•') : c.emoji,
                  style: const TextStyle(fontSize: 30),
                ),
                const SizedBox(height: 4),
                Text(
                  c.label,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final diary = AppScope.of(context).diary;
    final values = valuesFromNow(widget.data);
    final steps = <(String, Widget)>[
      (
        '오늘 제주의 값이 자동으로 적혔어!',
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisExtent: MediaQuery.textScalerOf(context).scale(68),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          children: [
            for (final m in valueMeta)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFF1E6D8)),
                ),
                child: Row(
                  children: [
                    Text(
                      _valueEmoji[m.key] ?? '',
                      style: const TextStyle(fontSize: 22),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            m.label,
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.muted,
                            ),
                          ),
                          Text(
                            num1(values[m.key], ' ${m.unit}', m.digits),
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
      ('창밖 하늘은 어때?', _tiles(skyChoices, sky, (v) => sky = v)),
      ('바깥 공기는 어떤 느낌이야?', _tiles(feelChoices, feel, (v) => feel = v)),
      (
        '오늘 알게 된 것 한 줄',
        TextField(
          controller: note,
          maxLength: noteMax,
          decoration: InputDecoration(
            hintText: '예: 한라산 꼭대기는 영하였어요',
            helperText: '이름이나 사는 곳은 적지 않아요.',
            filled: true,
            fillColor: Colors.white,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
        ),
      ),
      (
        '내일 이맘때 바람은? (내일 실제 값으로 채점해요)',
        _tiles(predictChoices, predict, (v) => predict = v),
      ),
    ];
    final last = step == steps.length - 1;
    final saved = diary.message.isNotEmpty;
    final art = widget.initial != null && saved
        ? 'diary-complete'
        : step < 3
        ? 'diary-observe'
        : 'diary-write';
    return Container(
      // 노트 한 장: 크림색 종이 + 왼쪽 빨간 여백 줄 + 가로 줄
      decoration: BoxDecoration(
        color: const Color(0xFFFFFBF2),
        borderRadius: BorderRadius.circular(24),
        boxShadow: const [
          BoxShadow(
            color: Color(0x14000000),
            blurRadius: 18,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: CustomPaint(
        painter: _NotePaper(),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(34, 14, 16, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Transform.rotate(
                      angle: -0.06,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        color: const Color(0xCCFFD9A8),
                        child: Text(
                          '오늘 노트 · ${shortDate(entryDate(widget.data, DateTime.now()))}',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    '${step + 1} / ${steps.length}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: AppColors.orangeDeep,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  for (var i = 0; i < steps.length; i++)
                    Expanded(
                      child: Container(
                        height: 6,
                        margin: const EdgeInsets.symmetric(horizontal: 2),
                        decoration: BoxDecoration(
                          color: i <= step
                              ? const Color(0xFFFF8A3D)
                              : const Color(0xFFF1E6D8),
                          borderRadius: BorderRadius.circular(3),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 14),
              if (ArtManifest.path(art) != null) ...[
                SizedBox(height: 104, child: ArtSlot(slot: art)),
                const SizedBox(height: 10),
              ],
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                child: Column(
                  key: ValueKey(step),
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      steps[step].$1,
                      style: const TextStyle(
                        fontSize: 19,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 10),
                    steps[step].$2,
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  OutlinedButton(
                    onPressed: step == 0 ? null : () => setState(() => step--),
                    child: const Text('← 이전'),
                  ),
                  if (!last)
                    FilledButton(
                      key: const ValueKey('diary-next'),
                      onPressed: () => setState(() => step++),
                      child: const Text('다음 →'),
                    ),
                  if (last)
                    FilledButton(
                      key: const ValueKey('diary-save'),
                      onPressed: () => diary.save(
                        widget.data,
                        sky: sky,
                        feel: feel,
                        note: note.text,
                        predictWind: predict,
                      ),
                      child: Text(
                        widget.initial != null ? '오늘 노트 고쳐 쓰기' : '다 했어! 노트 붙이기',
                      ),
                    ),
                  if (saved)
                    Transform.rotate(
                      angle: -0.2,
                      child: const Text('🏅', style: TextStyle(fontSize: 34)),
                    ),
                ],
              ),
              if (saved)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(diary.message),
                ),
              if (widget.data.isDemo)
                Text(
                  '데모 데이터는 ${widget.data.demoRecorded} 날짜로 적혀요.',
                  style: const TextStyle(fontSize: 12, color: AppColors.muted),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 노트 종이 무늬: 왼쪽 여백 빨간 줄 + 옅은 가로 줄
class _NotePaper extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final line = Paint()
      ..color = const Color(0xFFF3E7D6)
      ..strokeWidth = 1;
    for (double y = 64; y < size.height - 8; y += 30) {
      canvas.drawLine(Offset(24, y), Offset(size.width - 12, y), line);
    }
    canvas.drawLine(
      const Offset(24, 10),
      Offset(24, size.height - 10),
      Paint()
        ..color = const Color(0x66E05555)
        ..strokeWidth = 1.5,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _ClassBox extends StatefulWidget {
  const _ClassBox({this.today});
  final DiaryEntry? today;

  @override
  State<_ClassBox> createState() => _ClassBoxState();
}

class _ClassBoxState extends State<_ClassBox> {
  final code = TextEditingController();
  final nick = TextEditingController();

  @override
  void dispose() {
    code.dispose();
    nick.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final diary = AppScope.of(context).diary;
    final s = diary.student;
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionTitle(title: '우리 반에 내기', sub: '별명 + 학급 코드'),
          const SizedBox(height: 8),
          if (Config.demoOnly)
            const Text(
              '데모 앱에서는 서버가 없어서 학급 코드를 쓸 수 없어요.',
              style: TextStyle(color: AppColors.muted),
            )
          else if (s != null) ...[
            Text(
              '${s.name} (${s.code.substring(0, 3)}-${s.code.substring(3)}) · 별명 ${s.nickname}',
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                FilledButton(
                  onPressed: widget.today == null || diary.busy
                      ? null
                      : () => diary.send(widget.today!),
                  child: const Text('오늘 일기 선생님께 보내기'),
                ),
                TextButton(
                  onPressed: diary.leave,
                  child: const Text('반에서 나가기'),
                ),
              ],
            ),
            if (widget.today == null)
              const Text(
                '먼저 위에서 오늘 일기를 적어 주세요.',
                style: TextStyle(fontSize: 12, color: AppColors.muted),
              ),
          ] else ...[
            TextField(
              controller: code,
              textCapitalization: TextCapitalization.characters,
              decoration: const InputDecoration(
                labelText: '학급 코드 (예: ABC-DEF)',
              ),
            ),
            TextField(
              controller: nick,
              maxLength: 10,
              decoration: const InputDecoration(labelText: '별명 (진짜 이름 말고)'),
            ),
            FilledButton(
              onPressed: diary.busy
                  ? null
                  : () => diary.join(code.text, nick.text),
              child: const Text('들어가기'),
            ),
          ],
        ],
      ),
    );
  }
}

/// 일주일 막대그래프. 기록이 없는 날은 막대 없이 "—".
/// 이번 주 달력 줄: 적은 날은 주황 도장, 오늘은 테두리. 이어서 적은 날 수.
class _WeekStamps extends StatelessWidget {
  const _WeekStamps({required this.end, required this.dates});
  final String end;
  final Set<String> dates;
  static const _wd = ['일', '월', '화', '수', '목', '금', '토'];

  @override
  Widget build(BuildContext context) {
    final streak = streakDays(dates, end);
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionTitle(
            title: '이번 주 노트',
            trailing: Tag(streak > 0 ? '$streak일 이어서 적었어요' : '오늘부터 시작!'),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (final d in weekDates(end))
                Expanded(
                  child: Semantics(
                    label:
                        '${shortDate(d)} ${dates.contains(d) ? '적었어요' : '안 적었어요'}',
                    child: Column(
                      children: [
                        Text(
                          _wd[DateTime.parse('${d}T00:00:00Z').weekday % 7],
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppColors.muted,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Container(
                          width: 34,
                          height: 34,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: dates.contains(d)
                                ? const Color(0xFFFF8A3D)
                                : Colors.white,
                            border: Border.all(
                              color: d == end
                                  ? const Color(0xFFFF8A3D)
                                  : const Color(0xFFF1E6D8),
                              width: d == end ? 2.5 : 1.5,
                            ),
                          ),
                          child: Text(
                            dates.contains(d)
                                ? '✓'
                                : '${int.parse(d.substring(8))}',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: dates.contains(d)
                                  ? Colors.white
                                  : AppColors.muted,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _WeekBars extends StatelessWidget {
  const _WeekBars({
    required this.title,
    required this.unit,
    required this.digits,
    required this.points,
  });
  final String title, unit;
  final int digits;
  final List<({String date, double? v})> points;

  @override
  Widget build(BuildContext context) {
    final vs = points.map((p) => p.v).whereType<double>().toList();
    final lo = vs.isEmpty ? 0.0 : [0.0, ...vs].reduce((a, b) => a < b ? a : b);
    final hi = vs.isEmpty
        ? 1.0
        : [...vs, lo + 1].reduce((a, b) => a > b ? a : b);
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '$title ($unit)',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 110,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (final p in points)
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          p.v == null ? '—' : p.v!.toStringAsFixed(digits),
                          style: const TextStyle(fontSize: 11),
                        ),
                        const SizedBox(height: 2),
                        Container(
                          height: p.v == null
                              ? 0
                              : 6 +
                                    64 *
                                        ((p.v! - lo) /
                                                ((hi - lo) == 0 ? 1 : hi - lo))
                                            .clamp(0.0, 1.0),
                          margin: const EdgeInsets.symmetric(horizontal: 6),
                          decoration: BoxDecoration(
                            color: AppColors.primary,
                            borderRadius: BorderRadius.circular(6),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          shortDate(p.date).split('(').first,
                          style: const TextStyle(
                            fontSize: 10,
                            color: AppColors.muted,
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 내 일기 그림 카드(웹 /diary '내 일기' 와 같은 슬롯 note-sky-<하늘>). 최근 것부터, 차례로 떠오르며 등장.
class _NoteCards extends StatelessWidget {
  const _NoteCards({required this.entries});
  final List<DiaryEntry> entries;

  @override
  Widget build(BuildContext context) {
    final list = entries.reversed.take(14).toList();
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionTitle(title: '내 일기 그림 카드', sub: '${entries.length}일'),
          if (ArtManifest.path('diary-collection') != null) ...[
            const SizedBox(height: 8),
            const SizedBox(
              height: 104,
              child: ArtSlot(slot: 'diary-collection'),
            ),
            const SizedBox(height: 8),
          ],
          SizedBox(
            height: 132,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: list.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (context, i) {
                final e = list[i];
                final sky = skyChoices.where((c) => c.key == e.sky).firstOrNull;
                final t = e.values['temp'], w = e.values['wind'];
                return PopIn(
                  index: i,
                  child: Container(
                    key: ValueKey('note-${e.date}'),
                    width: 104,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(
                      color: AppColors.cream,
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Column(
                      children: [
                        SizedBox(
                          height: 72,
                          child: ArtSlot(
                            slot: artSlot('note', 'sky-${e.sky ?? 'none'}'),
                            emoji: sky?.emoji ?? '📝',
                            emojiSize: 32,
                            bg: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          shortDate(e.date),
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          '${t == null ? '—' : '${t.toStringAsFixed(1)}℃'} · ${w == null ? '—' : '${w.toStringAsFixed(1)}m/s'}',
                          style: const TextStyle(
                            fontSize: 10,
                            color: AppColors.muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

/// 관측값 글자(없으면 —, 지어내지 않음)
String _v(double? v, String unit) =>
    v == null ? '—' : '${v.toStringAsFixed(1)}$unit';
