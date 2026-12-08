import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../art.dart';
import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/crew_card.dart';
import '../widgets/web_frame.dart';

/// 바람귤 놀이터 — 웹 /play 와 같은 그림 카드(assets/play/*.svg). 놀이 · 도전 · 연구소는 웹에서 검증한 화면을 앱 안에 띄웁니다.
class PlayScreen extends StatelessWidget {
  const PlayScreen({super.key});

  static const _artOfGame = {
    'windmill': 'catalog-play-windmill',
    'iss': 'catalog-play-iss',
    'sky': 'catalog-play-sky',
    'sat': 'catalog-space-iss',
    'diary': 'diary-write',
    'missions': 'challenge-start',
    'pair': 'catalog-play-pair',
    'water': 'chapter-spring-water',
    'bio': 'catalog-play-bio',
    'move': 'catalog-play-move',
    'tide': 'catalog-play-tide',
  };

  static const _crewOfGame = {
    'windmill': 'sallang',
    'iss': 'banjjak',
    'sky': 'cosmos',
    'tide': 'sumbi',
    'sat': 'cosmos',
    'missions': 'cosmos',
    'labs': 'droplet',
    'pair': 'gyul',
    'move': 'doldol',
    'water': 'droplet',
    'bio': 'sprout',
  };

  static const games = [
    (
      id: 'windmill',
      path: '/play/windmill',
      title: '후~ 불어서 풍차 돌리기',
      who: '4~6세 ~ 2학년 · 5분',
      color: AppColors.wind,
    ),
    (
      id: 'iss',
      path: '/play/iss',
      title: '우주 집 잡기',
      who: '4~6세 ~ 5학년 · 5분',
      color: AppColors.space,
    ),
    (
      id: 'sky',
      path: '/play/sky',
      title: '오늘 밤 제주 하늘',
      who: '1 ~ 5학년 · 5분 · 지금 시각 별자리',
      color: AppColors.space,
    ),
    (
      id: 'tide',
      path: '/play/tide',
      title: '밀물·썰물 하루 그래프',
      who: '1 ~ 5학년 · 5분 · 오늘 물 높이 예측하기',
      color: AppColors.sea,
    ),
    (
      id: 'sat',
      path: '/play/sat',
      title: '우주에서 본 오늘의 제주',
      who: '1 ~ 5학년 · 5분 · 위성 사진과 하늘 비교',
      color: AppColors.space,
    ),
    (
      id: 'diary',
      path: '',
      title: '탐구 노트',
      who: '1 ~ 5학년 · 5분',
      color: AppColors.orangeDeep,
    ),
    (
      id: 'missions',
      path: '/missions',
      title: '오늘의 도전',
      who: '예측 → 관찰 → 놀람 → 이름 붙이기',
      color: Color(0xFFD64545),
    ),
    (
      id: 'labs',
      path: '/labs',
      title: '미래 연구소',
      who: '에너지 · 우주 · 바다와 한라산 · 바이오',
      color: AppColors.sea,
    ),
    (
      id: 'pair',
      path: '/play/pair',
      title: '짝 퀴즈',
      who: '2학년 ~ 5학년 · 5분 · 오늘 값으로 문제 내기',
      color: Color(0xFFE0661A),
    ),
    (
      id: 'move',
      path: '/play/move',
      title: '몸 놀이 큰 화면',
      who: '4~6세 · 저학년 · 5분',
      color: AppColors.wind,
    ),
    (
      id: 'water',
      path: '/play/water',
      title: '물방울 여행',
      who: '1 ~ 5학년 · 5분 · 한라산에서 바다까지',
      color: Color(0xFF1F8AA6),
    ),
    (
      id: 'bio',
      path: '/play/bio',
      title: '자연 건강 실험실',
      who: '1 ~ 5학년 · 5분 · 준비물 없이',
      color: AppColors.orangeDeep,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final tab = AppScope.of(context).tab;
    final wide = MediaQuery.sizeOf(context).width >= 600;
    return SafeArea(
      child: CustomScrollView(
        slivers: [
          const SliverPadding(
            padding: EdgeInsets.fromLTRB(16, 12, 16, 0),
            sliver: SliverToBoxAdapter(
              child: PageHeader(
                title: '제주 놀이터',
                sub: '오늘의 실제 제주 데이터로 하는 짧은 놀이',
                crewId: 'sallang',
              ),
            ),
          ),
          if (ArtManifest.path('banner-playground') != null)
            const SliverPadding(
              padding: EdgeInsets.fromLTRB(16, 0, 16, 12),
              sliver: SliverToBoxAdapter(
                child: SizedBox(
                  height: 136,
                  child: ArtSlot(slot: 'banner-playground'),
                ),
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
            sliver: SliverToBoxAdapter(
              child: Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  onPressed: () => WebPageScreen.open(
                    context,
                    title: '제주 놀이터',
                    url: '${Config.webUrl}/play',
                  ),
                  icon: const Icon(Icons.open_in_new, size: 18),
                  label: const Text('최신 놀이터 화면 열기'),
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
            sliver: SliverGrid.builder(
              itemCount: games.length,
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: wide ? 2 : 1,
                mainAxisSpacing: 14,
                crossAxisSpacing: 14,
                childAspectRatio: wide ? 1.15 : 1.3,
              ),
              itemBuilder: (context, i) {
                final g = games[i];
                return Material(
                  color: AppColors.panel,
                  borderRadius: BorderRadius.circular(AppRadius.card),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () => g.path.isEmpty
                        ? tab.value = 2
                        : WebPageScreen.open(
                            context,
                            title: g.title,
                            url: '${Config.webUrl}${g.path}',
                          ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: ArtSlot(
                            slot: _artOfGame[g.id] ?? 'play-${g.id}',
                            fallbackSvg: 'assets/play/${g.id}.svg',
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 12, 12, 14),
                          child: Row(
                            children: [
                              if (_crewOfGame[g.id] case final id?)
                                CrewTile(id: id, size: 34)
                              else
                                const ActiveCrewTile(size: 34),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      g.title,
                                      style: const TextStyle(
                                        fontSize: 17,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      g.who,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 13,
                                        color: AppColors.muted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Container(
                                height: 44,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 16,
                                ),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: g.color,
                                  borderRadius: BorderRadius.circular(99),
                                ),
                                child: const Text(
                                  '시작',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ],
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
