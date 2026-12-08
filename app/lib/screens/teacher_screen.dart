import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'board_screen.dart';

/// 선생님 자리 — 인쇄용 학습지 · 학급 코드 · 큰 화면 수업은 교실 컴퓨터(웹)에서 하는 일이라, 웹 화면으로 연결합니다.
class TeacherScreen extends StatelessWidget {
  const TeacherScreen({super.key});

  static const links = [
    (path: '/teacher', icon: Icons.print_outlined, title: '오늘 데이터 학습지 만들기', text: '학년 · 미션을 고르면 오늘 실제 값이 채워진 학습지를 인쇄해요.'),
    (path: '/teacher/class', icon: Icons.groups_outlined, title: '학급 코드 · 우리 반 탐구 노트', text: '코드를 만들어 큰 화면에 띄우고, 아이들이 낸 노트를 모아 봐요.'),
    (path: '/jeju', icon: Icons.cast_for_education_outlined, title: '큰 화면 수업 모드', text: '교과서 장을 열고 오른쪽 위 "큰 화면" 단추로 수업해요.'),
    (path: '/adult/family', icon: Icons.family_restroom_outlined, title: '보호자로 시작하기 · 우리 아이 탐구 노트', text: '학급 코드 · 아이 별명 · 선생님께 받은 초대 코드로 우리 아이 기록만 봐요.'),
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          const PageHeader(
            title: '선생님 자리',
            sub: '수업 준비는 교실 컴퓨터의 웹 화면에서 해요',
            icon: Icons.school_outlined,
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: InkWell(
              borderRadius: BorderRadius.circular(AppRadius.card),
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const BoardScreen()),
              ),
              child: const SoftCard(
                padding: EdgeInsets.all(14),
                child: Row(
                  children: [
                    IconDot(
                      icon: Icons.forum_outlined,
                      color: AppColors.teacher,
                      size: 52,
                    ),
                    SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '제안·요청 게시판',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: AppColors.teacher,
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            '선생님과 보호자가 함께 의견을 나눠요.',
                            style: TextStyle(
                              fontSize: 13,
                              color: AppColors.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right, color: AppColors.teacher),
                  ],
                ),
              ),
            ),
          ),
          for (final l in links)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.card),
                onTap: () => launchUrl(Uri.parse('${Config.webUrl}${l.path}'), mode: LaunchMode.externalApplication),
                child: SoftCard(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      IconDot(icon: l.icon, color: AppColors.teacher, size: 52),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              l.title,
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.teacher),
                            ),
                            const SizedBox(height: 2),
                            Text(l.text, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                          ],
                        ),
                      ),
                      const Icon(Icons.open_in_new, color: AppColors.teacher, size: 20),
                    ],
                  ),
                ),
              ),
            ),
          const SizedBox(height: 6),
          const Text('아이는 로그인 없이 별명 + 학급 코드만 써요. 이름 · 위치는 받지 않아요.', style: TextStyle(fontSize: 12, color: AppColors.muted)),
        ],
      ),
    );
  }
}
