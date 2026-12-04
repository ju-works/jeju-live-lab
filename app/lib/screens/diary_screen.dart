import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../art.dart';
import '../config.dart';
import '../models/crew.dart';
import '../models/diary.dart';
import '../models/now.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/crew_card.dart';
import '../widgets/helper_card.dart';
import '../widgets/mascot.dart';

/// 나만의 탐구 노트(데이터 일기) — 웹 /diary 를 앱으로 옮김. 오늘 값 자동 기입 → 하늘 · 느낌 · 한 줄 → 내일 바람 예측,
/// 일주일 그래프 · 자연이 채점한 예측 · 규칙 찾기 · 우리 반에 내기(학급 코드).
class DiaryScreen extends StatelessWidget {
  const DiaryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([scope.now, scope.diary]),
      builder: (context, _) {
        final data = scope.now.data;
        final diary = scope.diary;
        final today = data != null ? diary.todayEntry(data) : null;
        final end = data != null ? entryDate(data, DateTime.now()) : (diary.entries.isNotEmpty ? diary.entries.last.date : null);
        final checks = checkPredictions(diary.entries);
        final clues = findClues(diary.entries);
        return SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
            children: [
              const PageHeader(title: '탐구 노트', sub: '하루에 한 번, 오늘의 제주를 적어요 (3~5학년)', mood: MascotMood.think),

              const SizedBox(height: 6),
              ValueListenableBuilder<String>(valueListenable: crewPick, builder: (_, id, _) => CrewSay(id: id, height: 76)), // 내가 고른 친구가 안내
              const SizedBox(height: 10),
              DemoBanner(data: data),
              const SizedBox(height: 10),
              if (data == null)
                const SoftCard(child: Text('오늘의 제주를 불러오는 중이에요…'))
              else
                _TodayForm(key: ValueKey(today?.date ?? 'new'), data: data, initial: today),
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
                  child: Text('아직 일기가 없어요. 오늘부터 적으면 매일 막대가 하나씩 생겨요.', style: TextStyle(color: AppColors.muted)),
                )
              else
                for (final m in valueMeta.where((m) => ['temp', 'wind', 'hallasan_temp', 'moon_age'].contains(m.key)))
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _WeekBars(title: m.label, unit: m.unit, digits: m.digits, points: weekSeries(diary.entries, m.key, end)),
                  ),
              if (checks.isNotEmpty)
                SoftCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SectionTitle(title: '자연이 채점한 바람 예측', trailing: Tag('${checks.where((c) => c.hit).length}/${checks.length} 맞힘')),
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
                    const SectionTitle(title: '규칙 찾기', sub: '3일 이상 적으면 단서가 나와요'),
                    const SizedBox(height: 6),
                    if (clues.isEmpty) const Text('3일 이상 적으면 내 기록에서 찾은 단서와 질문이 나타나요.', style: TextStyle(color: AppColors.muted)),
                    for (final c in clues)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Text('• $c', style: const TextStyle(height: 1.5)),
                      ),
                    const SizedBox(height: 4),
                    const Text('미래 연결 · 날마다 같은 시각에 재고 기록하는 일은 기상 연구원과 에너지 연구원이 가장 먼저 하는 일이에요.', style: TextStyle(fontSize: 13, color: AppColors.muted)),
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
  late final TextEditingController note = TextEditingController(text: widget.initial?.note ?? '');

  @override
  void dispose() {
    note.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final diary = AppScope.of(context).diary;
    final values = valuesFromNow(widget.data);
    Widget label(String t) => Padding(
      padding: const EdgeInsets.only(top: 12, bottom: 6),
      child: Text(t, style: const TextStyle(fontWeight: FontWeight.w700)),
    );
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionTitle(title: '오늘 노트', sub: shortDate(entryDate(widget.data, DateTime.now()))),
          label('1. 오늘 제주의 값 (자동으로 적혀요)'),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            childAspectRatio: 2.8,
            mainAxisSpacing: 6,
            crossAxisSpacing: 6,
            children: [
              for (final m in valueMeta)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(color: AppColors.mist, borderRadius: BorderRadius.circular(14)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(m.label, style: const TextStyle(fontSize: 11, color: AppColors.muted)),
                      Text(num1(values[m.key], ' ${m.unit}', m.digits), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                    ],
                  ),
                ),
            ],
          ),
          label('2. 창밖 하늘은 어때요?'),
          ChoiceChips(items: [for (final c in skyChoices) (key: c.key, emoji: '', label: c.label)], value: sky, onChanged: (v) => setState(() => sky = v)),
          label('3. 바깥 공기는 어떤 느낌이에요?'),
          ChoiceChips(items: [for (final c in feelChoices) (key: c.key, emoji: '', label: c.label)], value: feel, onChanged: (v) => setState(() => feel = v)),
          label('4. 오늘 알게 된 것 한 줄'),
          TextField(
            controller: note,
            maxLength: noteMax,
            decoration: InputDecoration(
              hintText: '예: 한라산 꼭대기는 영하였어요',
              helperText: '이름이나 사는 곳은 적지 않아요.',
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
            ),
          ),
          label('5. 내일 이맘때 바람은? (내일 실제 값으로 채점해요)'),
          ChoiceChips(items: predictChoices, value: predict, onChanged: (v) => setState(() => predict = v)),
          const SizedBox(height: 14),
          Row(
            children: [
              FilledButton(
                onPressed: () => diary.save(widget.data, sky: sky, feel: feel, note: note.text, predictWind: predict),
                child: Text(widget.initial != null ? '오늘 일기 고쳐 쓰기' : '오늘 일기 적기'),
              ),
              const SizedBox(width: 8),
              if (diary.message.isNotEmpty) const Mascot(size: 40, mood: MascotMood.wow),
            ],
          ),
          if (diary.message.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(diary.message)),
          if (widget.data.isDemo) Text('데모 데이터는 ${widget.data.demoRecorded} 날짜로 적혀요.', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
        ],
      ),
    );
  }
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
            const Text('데모 앱에서는 서버가 없어서 학급 코드를 쓸 수 없어요.', style: TextStyle(color: AppColors.muted))
          else if (s != null) ...[
            Text('${s.name} (${s.code.substring(0, 3)}-${s.code.substring(3)}) · 별명 ${s.nickname}'),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                FilledButton(onPressed: widget.today == null || diary.busy ? null : () => diary.send(widget.today!), child: const Text('오늘 일기 선생님께 보내기')),
                TextButton(onPressed: diary.leave, child: const Text('반에서 나가기')),
              ],
            ),
            if (widget.today == null) const Text('먼저 위에서 오늘 일기를 적어 주세요.', style: TextStyle(fontSize: 12, color: AppColors.muted)),
          ] else ...[
            TextField(
              controller: code,
              textCapitalization: TextCapitalization.characters,
              decoration: const InputDecoration(labelText: '학급 코드 (예: ABC-DEF)'),
            ),
            TextField(
              controller: nick,
              maxLength: 10,
              decoration: const InputDecoration(labelText: '별명 (진짜 이름 말고)'),
            ),
            FilledButton(onPressed: diary.busy ? null : () => diary.join(code.text, nick.text), child: const Text('들어가기')),
          ],
        ],
      ),
    );
  }
}

/// 일주일 막대그래프. 기록이 없는 날은 막대 없이 "—".
class _WeekBars extends StatelessWidget {
  const _WeekBars({required this.title, required this.unit, required this.digits, required this.points});
  final String title, unit;
  final int digits;
  final List<({String date, double? v})> points;

  @override
  Widget build(BuildContext context) {
    final vs = points.map((p) => p.v).whereType<double>().toList();
    final lo = vs.isEmpty ? 0.0 : [0.0, ...vs].reduce((a, b) => a < b ? a : b);
    final hi = vs.isEmpty ? 1.0 : [...vs, lo + 1].reduce((a, b) => a > b ? a : b);
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$title ($unit)', style: const TextStyle(fontWeight: FontWeight.w700)),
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
                        Text(p.v == null ? '—' : p.v!.toStringAsFixed(digits), style: const TextStyle(fontSize: 11)),
                        const SizedBox(height: 2),
                        Container(
                          height: p.v == null ? 0 : 6 + 64 * ((p.v! - lo) / ((hi - lo) == 0 ? 1 : hi - lo)).clamp(0.0, 1.0),
                          margin: const EdgeInsets.symmetric(horizontal: 6),
                          decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(6)),
                        ),
                        const SizedBox(height: 4),
                        Text(shortDate(p.date).split('(').first, style: const TextStyle(fontSize: 10, color: AppColors.muted)),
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
                    decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(18)),
                    child: Column(
                      children: [
                        SizedBox(
                          height: 72,
                          child: ArtSlot(slot: artSlot('note', 'sky-${e.sky ?? 'none'}'), emoji: sky?.emoji ?? '📝', emojiSize: 32, bg: Colors.white),
                        ),
                        const SizedBox(height: 4),
                        Text(shortDate(e.date), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                        Text('${t == null ? '—' : '${t.toStringAsFixed(1)}℃'} · ${w == null ? '—' : '${w.toStringAsFixed(1)}m/s'}', style: const TextStyle(fontSize: 10, color: AppColors.muted)),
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
String _v(double? v, String unit) => v == null ? '—' : '${v.toStringAsFixed(1)}$unit';
