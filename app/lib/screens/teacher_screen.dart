import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'board_screen.dart';

/// 공통 학습 지원과 역할별 기록 화면을 연결하는 어른 메뉴.
class TeacherScreen extends StatelessWidget {
  const TeacherScreen({super.key});

  static const _support = [
    (
      path: '/teacher',
      icon: Icons.print_outlined,
      title: '오늘 데이터 학습지 만들기',
      text: '학년과 활동을 골라 오늘 제주의 관측값이 담긴 학습지를 만들어요.',
      role: null,
    ),
    (
      path: '/jeju',
      icon: Icons.cast_for_education_outlined,
      title: '큰 화면 수업 모드',
      text: '자연 도감에서 주제를 열고 큰 화면으로 함께 탐구해요.',
      role: null,
    ),
  ];

  static const _records = [
    (
      path: '/teacher/class',
      icon: Icons.groups_outlined,
      title: '학급 코드 · 우리 반 탐구 노트',
      text: '학급 코드를 만들고 아이들이 낸 탐구 노트를 모아 봐요.',
      role: '선생님',
    ),
    (
      path: '/adult/family',
      icon: Icons.family_restroom_outlined,
      title: '우리 아이 탐구 노트',
      text: '학급 코드, 아이 별명, 초대 코드로 우리 아이의 기록을 봐요.',
      role: '보호자',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          const PageHeader(
            title: '선생님 · 보호자 공간',
            sub: '아이들의 탐구와 학습을 지원해요.',
            icon: Icons.school_outlined,
          ),
          const _SectionHeading('탐구 및 학습 지원', detail: '선생님·보호자 공통'),
          for (final item in _support) _webCard(item),
          const _SectionHeading('탐구 기록 관리', detail: '역할별 이용'),
          for (final item in _records) _webCard(item),
          const Padding(
            padding: EdgeInsets.only(top: 2, bottom: 4),
            child: Text(
              '아이는 로그인 없이 별명 + 학급 코드만 써요. 이름 · 위치는 받지 않아요.',
              style: TextStyle(fontSize: 12, color: AppColors.muted),
            ),
          ),
          const _SectionHeading('서비스 이용 및 의견'),
          _MenuCard(
            icon: Icons.forum_outlined,
            title: '제안·요청 게시판',
            text: '제주 라이브랩 운영팀에 기능 제안, 오류 신고, 콘텐츠 요청을 전달해요.',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(builder: (_) => const BoardScreen()),
            ),
          ),
        ],
      ),
    );
  }

  Widget _webCard(
    ({String path, IconData icon, String title, String text, String? role})
    item,
  ) => _MenuCard(
    icon: item.icon,
    title: item.title,
    text: item.text,
    role: item.role,
    external: true,
    onTap: () => launchUrl(
      Uri.parse('${Config.webUrl}${item.path}'),
      mode: LaunchMode.externalApplication,
    ),
  );
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading(this.title, {this.detail});

  final String title;
  final String? detail;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 12, bottom: 8),
    child: Wrap(
      spacing: 8,
      runSpacing: 2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        if (detail != null)
          Text(
            detail!,
            style: const TextStyle(fontSize: 11, color: AppColors.muted),
          ),
      ],
    ),
  );
}

class _MenuCard extends StatelessWidget {
  const _MenuCard({
    required this.icon,
    required this.title,
    required this.text,
    required this.onTap,
    this.role,
    this.external = false,
  });

  final IconData icon;
  final String title;
  final String text;
  final VoidCallback onTap;
  final String? role;
  final bool external;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 10),
    child: InkWell(
      borderRadius: BorderRadius.circular(AppRadius.card),
      onTap: onTap,
      child: SoftCard(
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            IconDot(icon: icon, color: AppColors.teacher, size: 44),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (role != null)
                    Text(
                      role!,
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppColors.muted,
                      ),
                    ),
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      color: AppColors.teacher,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    text,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.muted,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Icon(
              external ? Icons.open_in_new : Icons.chevron_right,
              color: AppColors.teacher,
              size: 18,
            ),
          ],
        ),
      ),
    ),
  );
}
