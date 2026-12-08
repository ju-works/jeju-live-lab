import 'dart:async';
import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:local_auth/local_auth.dart';

import '../theme.dart';
import 'common.dart';

/// 어른 메뉴(선생님 · 보호자) 비밀번호의 SHA-256 값(16진수 64자).
/// 비밀번호 그대로는 코드 · 앱에 넣지 않고, 실행할 때 env.json(또는 --dart-define)의 ADULT_PIN_SHA256 으로 넣어요.
const String adultPinSha256 = String.fromEnvironment('ADULT_PIN_SHA256');

/// 개발·제출 빌드 모두 명시적으로 설정한 해시만 사용합니다.
String? effectivePinHash(String defined) {
  final h = defined.trim().toLowerCase();
  return RegExp(r'^[0-9a-f]{64}$').hasMatch(h) ? h : null;
}

/// 세 번 틀리면 30초 쉬어요(웹 AdultGate 와 같은 규칙).
const int maxTries = 3;
const Duration waitTime = Duration(seconds: 30);

/// 입력한 비밀번호가 설정된 SHA-256 값과 같은지. 설정 값이 올바르지 않으면 언제나 false.
bool pinMatches(String input, String sha256Hex) {
  final want = sha256Hex.trim().toLowerCase();
  if (!RegExp(r'^[0-9a-f]{64}$').hasMatch(want) || input.trim().isEmpty) {
    return false;
  }
  final got = sha256.convert(utf8.encode(input.trim())).toString();
  var diff = 0; // 같은 길이를 끝까지 비교(시간 차로 알아내지 못하게)
  for (var i = 0; i < want.length; i++) {
    diff |= want.codeUnitAt(i) ^ got.codeUnitAt(i);
  }
  return diff == 0;
}

/// 지문 확인 결과: 통과 · 안 됨(취소 · 불일치) · 이 기기에서 쓸 수 없음(미등록 · 미지원 · 잠김)
enum BioResult { ok, failed, unavailable }

/// 기기 생체인증(선택). 시험할 때는 가짜로 바꿔 넣어요.
abstract class AdultAuth {
  /// 지문(생체인증)을 쓸 수 있고 등록돼 있는지
  Future<bool> canUseBiometric();

  /// 지문 확인 창을 띄워요.
  Future<BioResult> authenticate();
}

class DeviceAdultAuth implements AdultAuth {
  final LocalAuthentication _auth = LocalAuthentication();

  @override
  Future<bool> canUseBiometric() async {
    try {
      if (!await _auth.isDeviceSupported()) return false;
      return (await _auth.getAvailableBiometrics()).isNotEmpty; // 미등록이면 빈 목록
    } catch (_) {
      return false; // 웹 · 지원 안 하는 기기
    }
  }

  @override
  Future<BioResult> authenticate() async {
    try {
      final ok = await _auth.authenticate(
        localizedReason: '어른 메뉴를 열려면 지문을 대 주세요',
        biometricOnly: true,
      );
      return ok ? BioResult.ok : BioResult.failed;
    } on LocalAuthException catch (e) {
      return switch (e.code) {
        LocalAuthExceptionCode.userCanceled ||
        LocalAuthExceptionCode.systemCanceled ||
        LocalAuthExceptionCode.userRequestedFallback ||
        LocalAuthExceptionCode.timeout => BioResult.failed,
        _ => BioResult.unavailable, // 미등록 · 하드웨어 없음 · 잠김 등: 이번엔 지문 단추를 숨겨요
      };
    } catch (_) {
      return BioResult.unavailable;
    }
  }
}

/// 어른 확인 문: 지문은 선택이에요. 기기에 지문이 등록돼 있고 쓸 수 있을 때만 탭에 들어오면 지문 창을 띄우고,
/// 미등록 · 미지원이면 지문 창 · 안내 없이 바로 비밀번호 칸, 취소 · 실패해도 안내 없이 비밀번호 칸으로 이어져요.
/// 다른 탭으로 나가면 다시 잠겨요. 서버 권한은 부여하지 않으며, 민감한 작업은 서버 세션 인증을 따라요.
/// '어린이는 여기! 처음 화면으로'는 홈 탭으로 보내요.
class AdultGate extends StatefulWidget {
  const AdultGate({
    super.key,
    required this.child,
    required this.active,
    required this.onKidExit,
    this.auth,
    this.pinHash = adultPinSha256,
  });

  final Widget child;
  final bool active;
  final VoidCallback onKidExit;
  final AdultAuth? auth;
  final String pinHash;

  @override
  State<AdultGate> createState() => _AdultGateState();
}

class _AdultGateState extends State<AdultGate> {
  late final AdultAuth _auth = widget.auth ?? DeviceAdultAuth();
  final _pin = TextEditingController();
  final _pinFocus = FocusNode();
  bool _open = false;
  bool? _bio; // null: 아직 확인 중
  bool _asking = false;
  int _wrong = 0;
  int _left = 0; // 쉬는 시간(초)
  String? _note;
  Timer? _timer;

  String? get _hash => effectivePinHash(widget.pinHash);
  bool get _pinReady => _hash != null;
  bool get _demoPin => pinMatches('0000', _hash ?? '');

  @override
  void initState() {
    super.initState();
    _auth.canUseBiometric().then((ok) {
      if (!mounted) return;
      setState(() => _bio = ok);
      if (ok && widget.active) _tryBio();
    });
  }

  @override
  void didUpdateWidget(AdultGate old) {
    super.didUpdateWidget(old);
    if (old.active && !widget.active) {
      _pinFocus.unfocus();
      _lock();
    }
    if (!old.active && widget.active && !_open && _bio == true) _tryBio();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pin.dispose();
    _pinFocus.dispose();
    super.dispose();
  }

  void _lock() => setState(() {
    _open = false;
    _pin.clear();
    _note = null;
  });

  Future<void> _tryBio() async {
    if (_asking) return;
    setState(() => _asking = true);
    final r = await _auth.authenticate();
    if (!mounted) return;
    setState(() {
      _asking = false;
      if (r == BioResult.ok) {
        _open = true;
        _note = null;
      } else if (r == BioResult.unavailable) {
        _bio = false; // 쓸 수 없으면 지문 단추도 숨겨요
      }
    });
    // 취소 · 실패 · 쓸 수 없음: 실패 안내 없이 바로 비밀번호 칸으로
    if (r != BioResult.ok && widget.active && _pinReady) {
      _pinFocus.requestFocus();
    }
  }

  void _tryPin() {
    final hash = _hash;
    if (!widget.active || _left > 0 || hash == null) return;
    if (pinMatches(_pin.text, hash)) {
      _pinFocus.unfocus();
      setState(() {
        _open = true;
        _wrong = 0;
        _note = null;
        _pin.clear();
      });
      return;
    }
    _pin.clear();
    final n = _wrong + 1;
    if (n < maxTries) {
      setState(() {
        _wrong = n;
        _note = '비밀번호가 달라요. (남은 기회 ${maxTries - n}번)';
      });
      return;
    }
    setState(() {
      _wrong = 0;
      _left = waitTime.inSeconds;
      _note = null;
    });
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _left -= 1);
      if (_left <= 0) t.cancel();
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_open) {
      return Column(
        children: [
          Material(
            color: AppColors.teacher,
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 6, 8, 6),
                child: Row(
                  children: [
                    const Icon(
                      Icons.lock_outline,
                      color: Colors.white,
                      size: 16,
                    ),
                    const SizedBox(width: 6),
                    const Expanded(
                      child: Text(
                        '어른 메뉴 · 선생님 · 보호자만 써요',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                    TextButton.icon(
                      onPressed: () {
                        _lock();
                        widget.onKidExit();
                      },
                      icon: const Icon(
                        Icons.logout,
                        size: 16,
                        color: Colors.white,
                      ),
                      label: const Text(
                        '어른 메뉴 나가기(잠그기)',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Expanded(child: widget.child),
        ],
      );
    }

    final waiting = _left > 0;
    return SafeArea(
      child: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 380),
            child: SoftCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Center(
                    child: IconDot(
                      icon: Icons.lock_outline,
                      color: AppColors.teacher,
                      size: 56,
                    ),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    '어른 메뉴 · 선생님 · 보호자 확인',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    !_pinReady
                        ? (_bio == true
                              ? '운영용 비밀번호가 설정되지 않았어요. 지문 확인을 이용하거나 앱 관리자에게 문의해 주세요.'
                              : '운영용 비밀번호가 설정되지 않았어요. 앱 관리자에게 문의해 주세요.')
                        : (_bio == true
                              ? '여기는 어른이 쓰는 화면이에요. 지문을 대거나 비밀번호를 적어 주세요.'
                              : '여기는 어른이 쓰는 화면이에요. 어른 · 선생님 비밀번호를 적어 주세요.'),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.muted,
                    ),
                  ),
                  const SizedBox(height: 14),
                  if (_bio == true) ...[
                    FilledButton.icon(
                      key: const Key('adult-bio'),
                      onPressed: _asking ? null : _tryBio,
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.teacher,
                        minimumSize: const Size.fromHeight(52),
                      ),
                      icon: const Icon(Icons.fingerprint, size: 26),
                      label: Text(
                        _asking ? '지문 확인 중…' : '지문으로 열기',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      '지문은 선택이에요 · 또는 비밀번호',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: AppColors.muted),
                    ),
                    const SizedBox(height: 6),
                  ],
                  TextField(
                    key: const Key('adult-pin'),
                    controller: _pin,
                    focusNode: _pinFocus,
                    obscureText: true,
                    enabled: widget.active && !waiting && _pinReady,
                    keyboardType: _demoPin
                        ? TextInputType.number
                        : TextInputType.text,
                    textInputAction: TextInputAction.done,
                    maxLength: 64,
                    textAlign: TextAlign.center,
                    onSubmitted: (_) => _tryPin(),
                    decoration: InputDecoration(
                      hintText: '비밀번호',
                      counterText: '',
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                  ),
                  if (_demoPin && !waiting)
                    const Padding(
                      padding: EdgeInsets.only(top: 4),
                      child: Text(
                        '시연용 PIN : 0000',
                        style: TextStyle(fontSize: 11, color: AppColors.muted),
                      ),
                    ),
                  const SizedBox(height: 8),
                  OutlinedButton(
                    key: const Key('adult-enter'),
                    onPressed: waiting || !_pinReady ? null : _tryPin,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.teacher,
                      minimumSize: const Size.fromHeight(46),
                    ),
                    child: const Text(
                      '들어가기',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                  if (waiting)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        '$maxTries번 틀렸어요. $_left초 뒤에 다시 적을 수 있어요.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: AppColors.coral,
                        ),
                      ),
                    ),
                  if (_note != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        _note!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: AppColors.coral,
                        ),
                      ),
                    ),
                  const SizedBox(height: 12),
                  FilledButton(
                    key: const Key('adult-kid-exit'),
                    onPressed: widget.onKidExit,
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.orange,
                      minimumSize: const Size.fromHeight(56),
                    ),
                    child: const Text(
                      '어린이는 여기! 처음 화면으로',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    '다른 탭으로 나가면 다시 잠겨요.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 11, color: AppColors.muted),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
