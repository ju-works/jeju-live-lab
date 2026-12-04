// 귤 모으기 보상(상점 · 결제 · 순위 없음, 이 기기 기록으로만 계산). 웹 lib/oranges.ts 와 같은 규칙.
// 귤: 도전 1개 = 1, 탐구 노트 1일 = 1, 예측 맞힘 = +1, 7일 연속 노트마다 +3.
import 'diary.dart' show addDays;

/// 가장 긴 연속 기록 일수(날짜 "YYYY-MM-DD")
int longestStreak(Iterable<String> dates) {
  final set = dates.toSet();
  var best = 0;
  for (final d in set) {
    if (set.contains(addDays(d, -1))) continue; // 연속의 첫날만 셈
    var n = 1;
    while (set.contains(addDays(d, n))) {
      n++;
    }
    if (n > best) best = n;
  }
  return best;
}

int orangeCount({required int missions, required List<String> diaryDates, required int hits}) =>
    missions + diaryDates.toSet().length + hits + (longestStreak(diaryDates) ~/ 7) * 3;

typedef Reward = ({int at, String emoji, String title, String text, String? path});

const List<Reward> rewards = [
  (at: 5, emoji: '🎩', title: '바람귤 꾸미기 스티커', text: '모자 · 망원경 · 돋보기 스티커가 열렸어요.', path: null),
  (at: 10, emoji: '🏷️', title: '새 칭호: 바람 탐구원', text: '새싹 탐구원에서 한 단계 올라갔어요.', path: null),
  (at: 20, emoji: '🖼️', title: '도감 특별 그림 카드', text: '자연 도감에서 특별 그림 카드를 볼 수 있어요.', path: '/jeju'),
  (at: 30, emoji: '🌌', title: '친구 새 배경', text: '우주 · 바다 배경이 열렸어요.', path: null),
  (at: 50, emoji: '📜', title: '제주 미래 연구원 인증서', text: '인쇄하거나 PDF 로 저장할 수 있어요.', path: null), // 인쇄는 웹 보물 상자에서(앱 기록과 웹 기록이 따로라 앱에선 단추 없음)
];

List<Reward> opened(int n) => rewards.where((r) => n >= r.at).toList();
Reward? nextReward(int n) => rewards.where((r) => n < r.at).firstOrNull;
