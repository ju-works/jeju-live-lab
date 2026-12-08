import 'diary.dart';

enum InterestField { wind, sunlight, seaWater, life, nature, space }

class InterestInfo {
  const InterestInfo({
    required this.label,
    required this.color,
    required this.chapters,
    required this.missions,
    required this.plays,
  });

  final String label;
  final int color;
  final List<String> chapters;
  final List<String> missions;
  final List<String> plays;
}

class InterestScore {
  const InterestScore({
    required this.systemCount,
    required this.selfReportCount,
    required this.validActivityCount,
    required this.normalized,
    required this.isRepresentative,
  });

  final int systemCount;
  final int selfReportCount;
  final int validActivityCount;
  final int normalized;
  final bool isRepresentative;
}

const interestInfo = <InterestField, InterestInfo>{
  InterestField.wind: InterestInfo(
    label: '바람',
    color: 0xFF3A9BD5,
    chapters: ['offshore-wind'],
    missions: ['e01', 'e02', 'e03', 'e04', 'e05', 'e06'],
    plays: ['windmill'],
  ),
  InterestField.sunlight: InterestInfo(
    label: '햇빛',
    color: 0xFFF2A51A,
    chapters: ['solar-island'],
    missions: ['e07', 'e08', 'b01'],
    plays: [],
  ),
  InterestField.seaWater: InterestInfo(
    label: '바다 · 물',
    color: 0xFF2B9DB8,
    chapters: ['haenyeo-tide', 'spring-water'],
    missions: ['l02'],
    plays: [],
  ),
  InterestField.life: InterestInfo(
    label: '생명',
    color: 0xFF69A84F,
    chapters: ['gotjawal', 'korean-fir'],
    missions: ['b02'],
    plays: [],
  ),
  InterestField.nature: InterestInfo(
    label: '제주 자연',
    color: 0xFF7AAB52,
    chapters: ['basalt-holes', 'stone-wall', 'oreum'],
    missions: ['l01'],
    plays: [],
  ),
  InterestField.space: InterestInfo(
    label: '우주',
    color: 0xFF6553B8,
    chapters: ['canopus', 'iss-over-jeju', 'small-satellite'],
    missions: ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08'],
    plays: ['iss'],
  ),
};

const _weights = {'content': 1, 'challenge': 3, 'experience': 3, 'diary': 3};
const _minimumActivities = 5;

bool _isMeaningful(DiaryEntry entry) =>
    entry.note.trim().isNotEmpty ||
    entry.sky != null ||
    entry.feel != null ||
    entry.predictWind != null;

InterestScore scoreInterest(
  InterestField field, {
  required Map<String, String> chapters,
  required Map<String, String> missions,
  required List<Map<String, String>> playLog,
  required List<DiaryEntry> diary,
}) {
  final info = interestInfo[field]!;
  final completed = [
    for (final id in info.chapters)
      if (chapters.containsKey(id)) id,
    for (final id in info.missions)
      if (missions.containsKey(id)) id,
  ];
  final experiences = playLog
      .where((entry) => info.plays.contains(entry['game']))
      .map((entry) => entry['game'])
      .toSet()
      .length;
  final validDiary = diary.where(_isMeaningful).where((entry) {
    switch (field) {
      case InterestField.wind:
        return entry.values['wind'] != null || entry.predictWind != null;
      case InterestField.sunlight:
        return entry.sky != null || entry.values['humidity'] != null;
      case InterestField.seaWater:
        return entry.values['water_temp'] != null;
      case InterestField.life:
        return entry.feel != null;
      case InterestField.nature:
        return entry.values['temp'] != null ||
            entry.values['hallasan_temp'] != null;
      case InterestField.space:
        return entry.values['moon_age'] != null;
    }
  }).length;

  final systemCount = completed.length + experiences;
  final raw =
      completed.where((id) => info.chapters.contains(id)).length *
          _weights['content']! +
      completed.where((id) => info.missions.contains(id)).length *
          _weights['challenge']! +
      experiences * _weights['experience']! +
      validDiary * _weights['diary']!;
  final maxRaw =
      info.chapters.length * _weights['content']! +
      info.missions.length * _weights['challenge']! +
      info.plays.length * _weights['experience']! +
      diary.where(_isMeaningful).length * _weights['diary']!;
  final validActivityCount = systemCount + validDiary;
  return InterestScore(
    systemCount: systemCount,
    selfReportCount: validDiary,
    validActivityCount: validActivityCount,
    normalized: maxRaw == 0 ? 0 : (raw / maxRaw * 100).round(),
    isRepresentative: validActivityCount >= _minimumActivities,
  );
}
