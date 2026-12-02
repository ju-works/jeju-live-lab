import 'package:flutter/foundation.dart' show kIsWeb;

/// 실행할 때 `--dart-define-from-file=env.json` 으로 넣는 설정 값을 한곳에서 읽습니다.
/// (강사님 샘플 jeju-hanbakwi/app 의 config.dart 와 같은 규칙. 우리 서버 8100 · 웹 3100 포트)
class Config {
  static const String _apiUrl = String.fromEnvironment('API_URL');
  static const String _webUrl = String.fromEnvironment('WEB_URL');

  /// 1 이면 서버 없이 데모 데이터(assets/data/demo_now.json, 2026-12-01 실제 응답)만 씁니다.
  static const bool demoOnly = String.fromEnvironment('DEMO') == '1';

  static String get apiUrl => resolveLocalUrl(_apiUrl, isWeb: kIsWeb, port: 8100);

  /// 웹(Next.js) 주소. 3D 제주 · 놀이처럼 웹에서 만든 화면을 앱에 끼워 넣을 때 씁니다.
  static String get webUrl => resolveLocalUrl(_webUrl, isWeb: kIsWeb, port: 3100);
}

/// 에뮬레이터 안에서 "내 PC" 를 가리키는 특별한 주소.
const String emulatorHost = '10.0.2.2';

/// 비어 있으면: 크롬은 localhost, 에뮬레이터는 10.0.2.2. 크롬인데 10.0.2.2 가 적혀 있으면 localhost 로.
String resolveLocalUrl(String defined, {required bool isWeb, required int port}) {
  var url = defined.trim();
  while (url.endsWith('/')) {
    url = url.substring(0, url.length - 1);
  }
  if (url.isEmpty) return isWeb ? 'http://localhost:$port' : 'http://$emulatorHost:$port';
  if (isWeb) {
    final uri = Uri.tryParse(url);
    if (uri != null && uri.host == emulatorHost) return uri.replace(host: 'localhost').toString();
  }
  return url;
}
