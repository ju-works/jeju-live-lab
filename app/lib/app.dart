import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'app_scope.dart';
import 'brand.dart';
import 'controllers/activity_progress.dart';
import 'controllers/diary_controller.dart';
import 'controllers/now_controller.dart';
import 'models/chapter.dart';
import 'screens/home_shell.dart';
import 'theme.dart';

/// 앱의 뿌리. api · 교과서를 밖에서 받으므로 테스트에서 가짜를 넣을 수 있습니다.
class LiveLabApp extends StatefulWidget {
  const LiveLabApp({
    super.key,
    required this.api,
    required this.chapters,
    this.demoOnly,
  });
  final ApiClient api;
  final List<Chapter> chapters;
  final bool? demoOnly;

  @override
  State<LiveLabApp> createState() => _LiveLabAppState();
}

class _LiveLabAppState extends State<LiveLabApp> {
  late final NowController now = widget.demoOnly == null
      ? NowController(widget.api)
      : NowController(widget.api, demoOnly: widget.demoOnly!);
  late final DiaryController diary = DiaryController(widget.api);
  final activity = ActivityProgress();
  final tab = ValueNotifier(0);

  @override
  void initState() {
    super.initState();
    now.load();
    diary.load();
    activity.load();
  }

  @override
  void dispose() {
    now.dispose();
    diary.dispose();
    activity.dispose();
    tab.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AppScope(
    api: widget.api,
    now: now,
    diary: diary,
    activity: activity,
    chapters: widget.chapters,
    tab: tab,
    child: MaterialApp(
      title: Brand.name,
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      home: const HomeShell(),
    ),
  );
}
