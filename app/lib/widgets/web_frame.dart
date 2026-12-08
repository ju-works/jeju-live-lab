import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../app_scope.dart';
import '../config.dart';
import '../controllers/activity_progress.dart';
import '../controllers/diary_controller.dart';
import '../models/crew.dart';
import '../models/diary.dart';

/// 웹에서 만든 화면(3D 제주 · 놀이 등)을 앱 안에 띄우는 웹뷰. (강사님 샘플 spot_map_3d.dart 와 같은 방식)
/// 내 PC 웹이 꺼져 있으면 배포된 웹(Config.deployedWebUrl)으로 대신 엽니다. 주소가 바뀌면 다시 불러옵니다.
class WebFrame extends StatefulWidget {
  const WebFrame({
    super.key,
    required this.url,
    this.hideSiteNavigation = false,
  });
  final String url;
  final bool hideSiteNavigation;

  @override
  State<WebFrame> createState() => _WebFrameState();
}

class _WebFrameState extends State<WebFrame> {
  WebViewController? _controller;
  ActivityProgress? _activity;
  DiaryController? _diary;
  Timer? _progressTimer;
  bool _storageInitialized = false;
  int _presentationStage = 0;
  bool _syncing = false;
  bool _visible = true;
  String? _speechId;
  static const _speech = MethodChannel('jll/read_aloud');
  bool get _needsAndroidSpeech =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  bool _isAppContent(String url) {
    final page = Uri.tryParse(url);
    if (page == null ||
        !{'http', 'https'}.contains(page.scheme) ||
        !page.hasAuthority ||
        page.path.startsWith('/embed/')) {
      return false;
    }
    return page.origin == Uri.parse(Config.webUrl).origin ||
        page.origin == Uri.parse(Config.deployedWebUrl).origin;
  }

  String _onAppOrigin(String script) {
    final origins = jsonEncode([
      Uri.parse(Config.webUrl).origin,
      Uri.parse(Config.deployedWebUrl).origin,
    ]);
    return '(() => { if (!$origins.includes(location.origin) || '
        'location.pathname.startsWith("/embed/")) return null; $script })();';
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final scope = AppScope.maybeOf(context);
    _activity = scope?.activity;
    _diary = scope?.diary;
    final visible =
        TickerMode.of(context) && (ModalRoute.isCurrentOf(context) ?? true);
    if (_visible && !visible) {
      final controller = _controller;
      if (controller != null && !kIsWeb) {
        unawaited(_stopSpeech(controller));
      }
    }
    _visible = visible;
  }

  Future<void> _stopSpeech(WebViewController controller) async {
    try {
      await _stopNativeSpeech();
      await controller.runJavaScript('window.speechSynthesis?.cancel();');
    } on Exception {
      // 페이지 이동 중 문서가 닫히면 그 페이지의 음성도 종료됩니다.
    }
  }

  Future<void> _stopNativeSpeech() async {
    final id = _speechId;
    if (id == null) return;
    _speechId = null;
    await _speech.invokeMethod<void>('stop', {'id': id});
  }

  Future<void> _handleSpeech(
    WebViewController controller,
    String message,
  ) async {
    try {
      if (!mounted ||
          !_visible ||
          !_isAppContent(await controller.currentUrl() ?? '')) {
        return;
      }
      final request = jsonDecode(message);
      if (request is! Map) return;
      if (request['stop'] == true) {
        await _stopNativeSpeech();
        return;
      }
      final serial = request['id'];
      final words = request['text'];
      if (serial is! int || words is! String || words.length > 4000) return;
      final id = '${identityHashCode(this)}:$serial';
      _speechId = id;
      final ok = await _speech.invokeMethod<bool>('speak', {
        'id': id,
        'text': words,
        'rate': (request['rate'] as num?)?.toDouble() ?? 0.9,
      });
      if (_speechId != id || !mounted) return;
      _speechId = null;
      await controller.runJavaScript(
        _onAppOrigin('window.__jllSpeechDone?.($serial, ${ok == true});'),
      );
    } on Exception {
      debugPrint('WebView read aloud is unavailable.');
    }
  }

  Future<void> _installAndroidSpeech(WebViewController controller) =>
      controller.runJavaScript(
        _onAppOrigin('''
        if (window.speechSynthesis) return;
        let serial = 0;
        let active;
        window.SpeechSynthesisUtterance = class {
          constructor(text) { this.text = text; this.rate = 0.9; }
        };
        window.__jllSpeechDone = (id, ok) => {
          if (!active || active.id !== id) return;
          const utterance = active.utterance;
          active = undefined;
          if (ok) utterance.onend?.();
          else utterance.onerror?.();
        };
        window.speechSynthesis = {
          getVoices: () => [],
          speak(utterance) {
            if (!navigator.userActivation.isActive) {
              utterance.onerror?.();
              return;
            }
            active = { id: ++serial, utterance };
            JllReadAloud.postMessage(JSON.stringify({
              id: serial, text: utterance.text, rate: utterance.rate
            }));
          },
          cancel() {
            const old = active;
            active = undefined;
            if (!old) return;
            JllReadAloud.postMessage('{"stop":true}');
            old.utterance.onend?.();
          }
        };
      '''),
      );

  Future<void> _installAppPresentation(WebViewController controller) async {
    if (!mounted) return;
    try {
      if (_needsAndroidSpeech) await _installAndroidSpeech(controller);
      if (!widget.hideSiteNavigation) return;
      await controller.runJavaScript(
        _onAppOrigin("""
      if (!document.head || document.getElementById("jll-app-embed-style")) return;
      const style = document.createElement("style");
      style.id = "jll-app-embed-style";
      style.textContent = `
        header.sticky,
        nav[aria-label="주 메뉴"],
        aside[aria-label="나의 탐구"],
        main > div.mx-auto > div[class~="lg:hidden"][class~="print:hidden"],
        main > div.mx-auto > details[class~="lg:hidden"] {
          display: none !important;
        }
        body { padding-bottom: 0 !important; }
        main > div.mx-auto:has(> aside[aria-label="나의 탐구"]) {
          grid-template-columns: minmax(0, 1fr) !important;
        }
        main header p.line-clamp-1 {
          display: block !important;
          overflow: visible !important;
          -webkit-box-orient: initial !important;
          -webkit-line-clamp: unset !important;
        }
      `;
      document.head.appendChild(style);
      """),
      );
    } on Exception {
      // The next progress event retries if the document is still loading.
    }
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
      if (_needsAndroidSpeech) {
        controller.addJavaScriptChannel(
          'JllReadAloud',
          onMessageReceived: (message) =>
              unawaited(_handleSpeech(controller, message.message)),
        );
      }
      // 내 PC 웹이 꺼져 있으면(연결 거부) 같은 화면을 배포된 웹으로 한 번만 다시 엽니다.
      controller.setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (_) {
            _presentationStage = 0;
            _progressTimer?.cancel();
            unawaited(_stopNativeSpeech());
          },
          onProgress: (progress) {
            if (!_isAppContent(widget.url)) return;
            final stage = progress ~/ 25;
            if (stage == 0 || stage == _presentationStage) return;
            _presentationStage = stage;
            unawaited(_installAppPresentation(controller));
          },
          onPageFinished: (url) {
            _progressTimer?.cancel();
            if (!mounted || !_isAppContent(url)) return;
            unawaited(_installAppPresentation(controller));
            unawaited(_installProfileSync(controller));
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
    final diary = _diary;
    if (kIsWeb ||
        !mounted ||
        !_visible ||
        _syncing ||
        controller == null ||
        activity == null) {
      return;
    }
    _syncing = true;
    try {
      final result = await controller.runJavaScriptReturningResult(
        _onAppOrigin(
          'return JSON.stringify({progress: localStorage.getItem("$progressStorageKey"), playLog: localStorage.getItem("$playLogStorageKey"), diary: localStorage.getItem("${DiaryController.diaryKey}"), mate: localStorage.getItem("$mateKey"), mateName: localStorage.getItem("$mateNameKey"), profile: localStorage.getItem("jeju_live_lab_profile"), profileUpdatedAt: Number(localStorage.getItem("jll-profile-updated-at") || 0)});',
        ),
      );
      Object? decoded = result;
      if (decoded is String) decoded = jsonDecode(decoded);
      if (decoded is String) decoded = jsonDecode(decoded);
      if (decoded is! Map) return;
      await activity.mergeWebStorage(
        progressJson: decoded['progress'] as String?,
        playLogJson: decoded['playLog'] as String?,
      );
      final mergedDiary = await diary?.mergeWebStorage(
        decoded['diary'] as String?,
      );
      final profileChanged = await _syncMateProfile(controller, decoded);
      final classChanged = await _applyProfileClass(controller);

      final writes = <String>[];
      if (decoded['progress'] != activity.progressJson) {
        writes
          ..add(
            'localStorage.setItem("$progressStorageKey", ${jsonEncode(activity.progressJson)});',
          )
          ..add(
            'window.dispatchEvent(new StorageEvent("storage", {key: "$progressStorageKey", newValue: ${jsonEncode(activity.progressJson)}}));',
          )
          ..add('window.dispatchEvent(new Event("jejulivelab-progress"));');
      }
      if (decoded['playLog'] != activity.playLogJson) {
        writes
          ..add(
            'localStorage.setItem("$playLogStorageKey", ${jsonEncode(activity.playLogJson)});',
          )
          ..add(
            'window.dispatchEvent(new StorageEvent("storage", {key: "$playLogStorageKey", newValue: ${jsonEncode(activity.playLogJson)}}));',
          );
      }
      final remoteDiary = decoded['diary'] as String?;
      if (mergedDiary != null &&
          encodeDiary(parseDiary(remoteDiary)) != mergedDiary) {
        writes
          ..add(
            'localStorage.setItem("${DiaryController.diaryKey}", ${jsonEncode(mergedDiary)});',
          )
          ..add(
            'window.dispatchEvent(new StorageEvent("storage", {key: "${DiaryController.diaryKey}", newValue: ${jsonEncode(mergedDiary)}}));',
          );
      }
      if (!mounted) return;
      if (writes.isNotEmpty) {
        await controller.runJavaScript(_onAppOrigin(writes.join()));
      }
      if (!_storageInitialized) {
        _storageInitialized = true;
        if (writes.isNotEmpty || profileChanged || classChanged) {
          await controller.reload();
        }
      } else if (classChanged) {
        await controller.reload();
      }
    } catch (_) {
      debugPrint('WebView activity sync failed.');
    } finally {
      _syncing = false;
    }
  }

  Future<bool> _applyProfileClass(WebViewController controller) async {
    final diary = _diary;
    if (diary == null || Uri.parse(widget.url).path != '/diary') return false;
    final values = await diary.pendingProfileClass();
    if (values == null || values.length != 3 || !mounted || !_visible) {
      return false;
    }
    final origin = jsonEncode(Uri.parse(Config.webUrl).origin);
    final student = jsonEncode({
      'code': values[0],
      'name': values[1],
      'nickname': values[2],
    });
    final applied = await controller.runJavaScriptReturningResult('''
      (() => {
        if (location.origin !== $origin || location.pathname !== '/diary') return false;
        localStorage.setItem('${DiaryController.studentKey}', ${jsonEncode(student)});
        return true;
      })();
    ''');
    if (applied != true && applied != 'true') return false;
    await diary.clearPendingProfileClass(values);
    return true;
  }

  Future<void> _installProfileSync(WebViewController controller) async {
    if (kIsWeb) return;
    await controller.runJavaScript(
      _onAppOrigin("""
      (() => {
        if (window.__jllProfileSyncInstalled) return;
        const originalSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
          originalSetItem.call(this, key, value);
          if (this === window.localStorage && [
            "$mateKey", "$mateNameKey", "jeju_live_lab_profile"
          ].includes(key)) {
            originalSetItem.call(this, "jll-profile-updated-at", String(Date.now()));
          }
        };
        window.__jllProfileSyncInstalled = true;
      })();
    """),
    );
  }

  Future<bool> _syncMateProfile(
    WebViewController controller,
    Map<dynamic, dynamic> remote,
  ) async {
    Map<String, dynamic> profile = {};
    final profileJson = remote['profile'] as String?;
    if (profileJson != null) {
      try {
        final value = jsonDecode(profileJson);
        if (value is Map) profile = value.cast<String, dynamic>();
      } on FormatException {
        profile = {};
      }
    }

    final remoteId = profile['crewId'] is String
        ? profile['crewId'] as String
        : remote['mate'] as String?;
    final webId =
        remoteId != null && crewList.any((crew) => crew.id == remoteId)
        ? remoteId
        : null;
    final webName = profile['nickname'] is String
        ? profile['nickname'] as String
        : remote['mateName'] as String?;
    final webDisplayName = webId == null
        ? ''
        : (webName?.trim().isNotEmpty == true
              ? webName!.trim()
              : crewById(webId).name);
    final webUpdatedAt = (remote['profileUpdatedAt'] as num?)?.toInt() ?? 0;
    final appUpdatedAt = await mateProfileUpdatedAt();
    final appId = crewPick.value;
    final appDisplayName = displayMateName(appId, mateName.value);

    var webWins = webUpdatedAt > appUpdatedAt;
    if (webUpdatedAt == 0 && appUpdatedAt == 0 && webId != null) {
      final appHasCustomProfile =
          appId != 'cosmos' || mateName.value.trim().isNotEmpty;
      final webHasCustomProfile =
          webId != 'cosmos' || webDisplayName != crewById(webId).name;
      webWins = webHasCustomProfile && !appHasCustomProfile;
    }

    if (webWins && webId != null) {
      final stamp = webUpdatedAt == 0
          ? DateTime.now().millisecondsSinceEpoch
          : webUpdatedAt;
      await applySyncedMateProfile(
        id: webId,
        nickname: webDisplayName,
        updatedAt: stamp,
      );
      if (webUpdatedAt == 0) {
        await controller.runJavaScript(
          _onAppOrigin(
            'localStorage.setItem("jll-profile-updated-at", "$stamp");',
          ),
        );
      }
      return true;
    }

    final stamp = appUpdatedAt == 0
        ? DateTime.now().millisecondsSinceEpoch
        : appUpdatedAt;
    if (webId != appId ||
        webDisplayName != appDisplayName ||
        webUpdatedAt != stamp) {
      await applySyncedMateProfile(
        id: appId,
        nickname: appDisplayName,
        updatedAt: stamp,
      );
      final idJson = jsonEncode(appId);
      final nameJson = jsonEncode(appDisplayName);
      await controller.runJavaScript(
        _onAppOrigin("""
        (() => {
          localStorage.setItem("$mateKey", $idJson);
          localStorage.setItem("$mateNameKey", $nameJson);
          const profile = JSON.parse(localStorage.getItem("jeju_live_lab_profile") || "{}");
          profile.crewId = $idJson;
          profile.nickname = $nameJson;
          localStorage.setItem("jeju_live_lab_profile", JSON.stringify(profile));
          localStorage.setItem("jll-profile-updated-at", "$stamp");
          window.dispatchEvent(new Event("jejulivelab:mate-change"));
        })();
      """),
      );
      return true;
    }
    return false;
  }

  @override
  void dispose() {
    _progressTimer?.cancel();
    unawaited(_stopNativeSpeech());
    super.dispose();
  }

  @override
  void didUpdateWidget(WebFrame oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url) {
      _fellBack = false;
      _storageInitialized = false;
      _progressTimer?.cancel();
      _controller?.loadRequest(Uri.parse(widget.url));
    }
  }

  @override
  Widget build(BuildContext context) {
    // 선택하지 않은 탭의 Android 플랫폼 뷰를 화면에서 분리해,
    // 지도와 여러 콘텐츠 탭이 동시에 그려지는 것을 막습니다.
    // 컨트롤러는 유지되어 돌아왔을 때 해당 페이지를 계속 사용할 수 있습니다.
    if (!_visible) return const SizedBox.expand();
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
  const WebPageScreen({
    super.key,
    required this.title,
    required this.url,
    this.hideSiteNavigation = true,
    this.hideAppBarTitle = false,
  });
  final String title;
  final String url;
  final bool hideSiteNavigation;
  final bool hideAppBarTitle;

  static Future<void> open(
    BuildContext context, {
    required String title,
    required String url,
    bool hideSiteNavigation = true,
    bool hideAppBarTitle = false,
  }) => Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => WebPageScreen(
        title: title,
        url: url,
        hideSiteNavigation: hideSiteNavigation,
        hideAppBarTitle: hideAppBarTitle,
      ),
    ),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: hideAppBarTitle ? null : Text(title)),
    body: WebFrame(url: url, hideSiteNavigation: hideSiteNavigation),
  );
}
