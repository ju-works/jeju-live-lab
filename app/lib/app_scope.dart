import 'package:flutter/widgets.dart';

import 'api/api_client.dart';
import 'controllers/activity_progress.dart';
import 'controllers/diary_controller.dart';
import 'controllers/now_controller.dart';
import 'models/chapter.dart';

/// 화면 어디서든 api · 지금 제주 · 일기 · 교과서 · 탭 이동을 꺼내 쓰는 통로(강사님 샘플의 AppScope 와 같은 방식).
class AppScope extends InheritedWidget {
  const AppScope({
    super.key,
    required this.api,
    required this.now,
    required this.diary,
    required this.activity,
    required this.chapters,
    required this.tab,
    required super.child,
  });

  final ApiClient api;
  final NowController now;
  final DiaryController diary;
  final ActivityProgress activity;
  final List<Chapter> chapters;
  final ValueNotifier<int> tab;

  static AppScope of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!;
  static AppScope? maybeOf(BuildContext context) =>
      context.getInheritedWidgetOfExactType<AppScope>();

  @override
  bool updateShouldNotify(AppScope old) =>
      api != old.api || activity != old.activity || chapters != old.chapters;
}
