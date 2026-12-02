import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../config.dart';
import '../models/now.dart';

/// 지금의 제주를 불러옵니다. 서버에 닿지 못하면 데모 데이터(실제 과거 응답)로 보여 주고 화면에 "데모"라고 표시합니다.
class NowController extends ChangeNotifier {
  NowController(this.api, {this.demoOnly = Config.demoOnly});
  final ApiClient api;
  final bool demoOnly;

  JejuNow? data;
  String? error;
  bool loading = false;

  Future<void> load() async {
    loading = true;
    notifyListeners();
    try {
      data = demoOnly ? await api.getDemoNow() : await api.getNow();
      error = null;
    } catch (e) {
      try {
        data ??= await api.getDemoNow();
      } catch (_) {
        error = '$e';
      }
    }
    loading = false;
    notifyListeners();
  }
}
