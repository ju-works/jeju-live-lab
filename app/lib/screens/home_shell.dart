import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../theme.dart';
import '../widgets/adult_gate.dart';
import 'chapters_screen.dart';
import 'diary_screen.dart';
import 'home_screen.dart';
import 'play_screen.dart';
import 'teacher_screen.dart';

/// 탭 5개. 좁은 화면은 하단 탭, 넓은 화면은 왼쪽 메뉴(강사님 샘플과 같은 틀).
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  static const tabs = [
    (icon: Icons.landscape_outlined, selected: Icons.landscape, label: '오늘 제주'),
    (icon: Icons.menu_book_outlined, selected: Icons.menu_book, label: '자연 도감'),
    (
      icon: Icons.celebration_outlined,
      selected: Icons.celebration,
      label: '놀이터',
    ),
    (icon: Icons.edit_note_outlined, selected: Icons.edit_note, label: '탐구 노트'),
    (icon: Icons.school_outlined, selected: Icons.school, label: '어른 메뉴'),
  ];

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  final _builtTabs = <int>{0};

  @override
  Widget build(BuildContext context) {
    final tab = AppScope.of(context).tab;
    return ValueListenableBuilder<int>(
      valueListenable: tab,
      builder: (context, index, _) {
        _builtTabs.add(index);
        // 선생님 탭은 어른 확인 문(지문 → 안 되면 비밀번호) 뒤에. 다른 탭으로 나가면 다시 잠겨요.
        final pages = <Widget>[
          _builtTabs.contains(0) ? const HomeScreen() : const SizedBox.shrink(),
          _builtTabs.contains(1)
              ? const ChaptersScreen()
              : const SizedBox.shrink(),
          _builtTabs.contains(2) ? const PlayScreen() : const SizedBox.shrink(),
          _builtTabs.contains(3)
              ? const DiaryScreen()
              : const SizedBox.shrink(),
          _builtTabs.contains(4)
              ? AdultGate(
                  active: index == 4,
                  onKidExit: () => tab.value = 0,
                  child: const TeacherScreen(),
                )
              : const SizedBox.shrink(),
        ];
        final body = IndexedStack(
          index: index,
          children: [
            for (var i = 0; i < pages.length; i++)
              TickerMode(
                enabled: i == index,
                child: ExcludeFocus(excluding: i != index, child: pages[i]),
              ),
          ],
        );
        if (MediaQuery.sizeOf(context).width >= 900) {
          return Scaffold(
            body: Row(
              children: [
                NavigationRail(
                  selectedIndex: index,
                  onDestinationSelected: (i) => tab.value = i,
                  labelType: NavigationRailLabelType.all,
                  backgroundColor: AppColors.surface,
                  leading: const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Text(
                      Brand.name,
                      style: TextStyle(
                        fontWeight: FontWeight.w800,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                  destinations: [
                    for (final t in HomeShell.tabs)
                      NavigationRailDestination(
                        icon: Icon(t.icon),
                        selectedIcon: Icon(t.selected),
                        label: Text(t.label),
                      ),
                  ],
                ),
                const VerticalDivider(width: 1, color: AppColors.line),
                Expanded(
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 760),
                      child: body,
                    ),
                  ),
                ),
              ],
            ),
          );
        }
        return Scaffold(
          body: body,
          bottomNavigationBar: NavigationBar(
            selectedIndex: index,
            onDestinationSelected: (i) => tab.value = i,
            destinations: [
              for (final t in HomeShell.tabs)
                NavigationDestination(
                  icon: Icon(t.icon),
                  selectedIcon: Icon(t.selected),
                  label: t.label,
                ),
            ],
          ),
        );
      },
    );
  }
}
