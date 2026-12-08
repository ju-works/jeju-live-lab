import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../app_scope.dart';
import '../config.dart';
import '../controllers/activity_progress.dart';

/// 웹에서 만든 화면(3D 제주 · 놀이 등)을 앱 안에 띄우는 웹뷰. (강사님 샘플 spot_map_3d.dart 와 같은 방식)
/// 내 PC 웹이 꺼져 있으면 배포된 웹(Config.deployedWebUrl)으로 대신 엽니다. 주소가 바뀌면 다시 불러옵니다.
class WebFrame extends StatefulWidget {
  const WebFrame({super.key, required this.url});
  final String url;

  @override
  State<WebFrame> createState() => _WebFrameState();
}

class _WebFrameState extends State<WebFrame> {
  WebViewController? _controller;
  ActivityProgress? _activity;
  Timer? _progressTimer;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _activity = AppScope.maybeOf(context)?.activity;
  }

  @override
  void initState() {
    super.initState();
    // 웹뷰를 쓸 수 없는 곳(위젯 테스트 · 지원하지 않는 기기)에서는 안내 글만 보여 줍니다.
    if (WebViewPlatform.instance == null) return;
    final controller = _controller = WebViewController();
    // 크롬(Flutter 웹)에서는 iframe 으로 뜨고 이 설정이 필요 없습니다(부르면 오류).
    if (!kIsWeb) {
      controller.setJavaScriptMode(JavaScriptMode.unrestricted);
      // 내 PC 웹이 꺼져 있으면(연결 거부) 같은 화면을 배포된 웹으로 한 번만 다시 엽니다.
      controller.setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (_) {
            _progressTimer?.cancel();
            unawaited(_syncProgress());
            _progressTimer = Timer.periodic(
              const Duration(seconds: 3),
              (_) => unawaited(_syncProgress()),
            );
          },
          onWebResourceError: (error) {
            if (error.isForMainFrame == false || _fellBack) return;
            final fallback = deployedFallback(widget.url);
            if (fallback == null) return;
            _fellBack = true;
            controller.loadRequest(Uri.parse(fallback));
          },
        ),
      );
    }
    controller.loadRequest(Uri.parse(widget.url));
  }

  bool _fellBack = false;

  Future<void> _syncProgress() async {
    final controller = _controller;
    final activity = _activity;
    if (kIsWeb || controller == null || activity == null) return;
    try {
      final result = await controller.runJavaScriptReturningResult(
        'JSON.stringify({progress: localStorage.getItem("$progressStorageKey"), playLog: localStorage.getItem("$playLogStorageKey")})',
      );
      Object? decoded = result;
      if (decoded is String) decoded = jsonDecode(decoded);
      if (decoded is String) decoded = jsonDecode(decoded);
      if (decoded is! Map) return;
      final changed = await activity.mergeWebStorage(
        progressJson: decoded['progress'] as String?,
        playLogJson: decoded['playLog'] as String?,
      );
      if (!changed) return;
      await controller.runJavaScript(
        'localStorage.setItem("$progressStorageKey", ${jsonEncode(activity.progressJson)});'
        'localStorage.setItem("$playLogStorageKey", ${jsonEncode(activity.playLogJson)});'
        'window.dispatchEvent(new Event("jejulivelab-progress"));',
      );
    } catch (error, stackTrace) {
      debugPrint('WebView activity sync failed: $error\n$stackTrace');
    }
  }

  @override
  void dispose() {
    _progressTimer?.cancel();
    super.dispose();
  }

  @override
  void didUpdateWidget(WebFrame oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url) {
      _fellBack = false;
      _progressTimer?.cancel();
      _controller?.loadRequest(Uri.parse(widget.url));
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (controller == null) {
      return const ColoredBox(
        color: Color(0xFFDCE9EF),
        child: Center(child: Text('이 기기에서는 웹 화면을 띄울 수 없어요.')),
      );
    }
    return WebViewWidget(
      controller: controller,
      // 손가락 움직임을 3D 가 먼저 받게(돌리기 · 기울이기)
      gestureRecognizers: {
        Factory<OneSequenceGestureRecognizer>(() => EagerGestureRecognizer()),
      },
    );
  }
}

/// 웹 화면 하나를 앱 화면 전체로 엽니다(놀이 · 미션 등).
class WebPageScreen extends StatelessWidget {
  const WebPageScreen({super.key, required this.title, required this.url});
  final String title;
  final String url;

  static Future<void> open(
    BuildContext context, {
    required String title,
    required String url,
  }) => Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => WebPageScreen(title: title, url: url),
    ),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(title)),
    body: WebFrame(url: url),
  );
}
