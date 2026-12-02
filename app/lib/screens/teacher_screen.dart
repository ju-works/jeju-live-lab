import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';

/// 👩‍🏫 선생님 — 인쇄용 학습지 · 학급 코드 · 큰 화면 수업은 교실 컴퓨터(웹)에서 하는 일이라, 웹 화면으로 연결합니다.
class TeacherScreen extends StatelessWidget {
  const TeacherScreen({super.key});

  static const links = [
    (path: '/teacher', emoji: '🖨️', title: '오늘 데이터 학습지 만들기', text: '학년 · 미션을 고르면 오늘 실제 값이 채워진 학습지를 인쇄해요.'),
    (path: '/teacher/class', emoji: '🏫', title: '학급 코드 · 우리 반 데이터 일기', text: '코드를 만들어 큰 화면에 띄우고, 아이들이 낸 일기를 모아 봐요.'),
    (path: '/jeju', emoji: '📺', title: '큰 화면 수업 모드', text: '교과서 장을 열고 오른쪽 위 "큰 화면" 단추로 수업해요.'),
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          const Text('👩‍🏫 선생님', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
          const Text('수업 준비는 교실 컴퓨터의 웹 화면에서 해요. 누르면 브라우저로 열려요.', style: TextStyle(color: AppColors.muted)),
          const SizedBox(height: 12),
          for (final l in links)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.card),
                onTap: () => launchUrl(Uri.parse('${Config.webUrl}${l.path}'), mode: LaunchMode.externalApplication),
                child: SoftCard(
                  color: const Color(0xFFF1F2FB),
                  child: Row(
                    children: [
                      Text(l.emoji, style: const TextStyle(fontSize: 30)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              l.title,
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.teacher),
                            ),
                            Text(l.text, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                          ],
                        ),
                      ),
                      const Icon(Icons.open_in_new, color: AppColors.teacher),
                    ],
                  ),
                ),
              ),
            ),
          const SizedBox(height: 8),
          const Text('아이 개인정보: 아이는 로그인 없이 별명 + 학급 코드만 써요. 이름 · 위치는 받지 않아요.', style: TextStyle(fontSize: 12, color: AppColors.muted)),
        ],
      ),
    );
  }
}
