import 'package:flutter_secure_storage/flutter_secure_storage.dart';

abstract interface class AdultSessionStore {
  Future<String?> read();
  Future<void> write(String token);
  Future<void> clear();
}

class SecureAdultSessionStore implements AdultSessionStore {
  static const _key = 'jll.adult.session.v1';
  final FlutterSecureStorage _storage;

  const SecureAdultSessionStore({FlutterSecureStorage storage = const FlutterSecureStorage()}) : _storage = storage;

  @override
  Future<String?> read() => _storage.read(key: _key);
  @override
  Future<void> write(String token) => _storage.write(key: _key, value: token);
  @override
  Future<void> clear() => _storage.delete(key: _key);
}
