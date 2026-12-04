// 서버 /now 가 돌려주는 "지금의 제주". 웹의 web/src/lib/now.ts 와 같은 모양에서 앱이 쓰는 칸만 꺼냅니다.
// 층이 null 이면 그 데이터를 받지 못한 것입니다(값을 지어내지 않음).

double? _d(Object? v) => v is num ? v.toDouble() : null;
String? _s(Object? v) => v is String ? v : null;

class Weather {
  final double? temp, wind, windDir, humidity;
  final String? skyLabel, observedAt;
  const Weather({this.temp, this.wind, this.windDir, this.humidity, this.skyLabel, this.observedAt});
  factory Weather.fromJson(Map<String, dynamic> j) => Weather(
    temp: _d(j['temp']),
    wind: _d(j['wind']),
    windDir: _d(j['wind_dir']),
    humidity: _d(j['humidity']),
    skyLabel: _s(j['sky_label']),
    observedAt: _s(j['observed_at']),
  );
}

class Sea {
  final double? tideCm, waterTemp;
  final String? tideTrend;
  const Sea({this.tideCm, this.waterTemp, this.tideTrend});
  factory Sea.fromJson(Map<String, dynamic> j) => Sea(tideCm: _d(j['tide_cm']), waterTemp: _d(j['water_temp']), tideTrend: _s(j['tide_trend']));
}

class Sky {
  final String? sunrise, sunset;
  final double? moonAge;
  const Sky({this.sunrise, this.sunset, this.moonAge});
  factory Sky.fromJson(Map<String, dynamic> j) => Sky(sunrise: _s(j['sunrise']), sunset: _s(j['sunset']), moonAge: _d(j['moon_age']));
}

class Iss {
  final double lat, lon, altitudeKm;
  const Iss({required this.lat, required this.lon, required this.altitudeKm});
  factory Iss.fromJson(Map<String, dynamic> j) => Iss(lat: _d(j['lat']) ?? 0, lon: _d(j['lon']) ?? 0, altitudeKm: _d(j['altitude_km']) ?? 0);
}

class JejuNow {
  final String updatedAt;
  final Weather? coast, hallasan;
  final Sea? sea;
  final Sky? sky;
  final Iss? iss;
  final Weather? mountainAws;
  final double? solarMj;
  final String? solarObservedAt;

  /// 데모 데이터일 때만 있습니다(받은 날짜 "2026-12-01").
  final String? demoRecorded;

  const JejuNow({required this.updatedAt, this.coast, this.hallasan, this.sea, this.sky, this.iss, this.demoRecorded, this.mountainAws, this.solarMj, this.solarObservedAt});

  bool get isDemo => demoRecorded != null;

  factory JejuNow.fromJson(Map<String, dynamic> j) {
    final layers = (j['layers'] as Map?)?.cast<String, dynamic>() ?? {};
    Map<String, dynamic>? m(String k) => (layers[k] as Map?)?.cast<String, dynamic>();
    final space = m('space');
    final observations = (j['observations'] as Map?) ?? {};
    final aws = observations['mountain_aws'] as Map?;
    final solar = observations['jeju_solar'] as Map?;
    return JejuNow(
      updatedAt: _s(j['updated_at']) ?? '',
      mountainAws: aws == null ? null : Weather.fromJson(aws.cast<String, dynamic>()),
      solarMj: _d(solar?['mj_m2']),
      solarObservedAt: _s(solar?['observed_at']),
      coast: m('coast') == null ? null : Weather.fromJson(m('coast')!),
      hallasan: m('hallasan') == null ? null : Weather.fromJson(m('hallasan')!),
      sea: m('sea') == null ? null : Sea.fromJson(m('sea')!),
      sky: m('sky') == null ? null : Sky.fromJson(m('sky')!),
      iss: space?['iss'] is Map ? Iss.fromJson((space!['iss'] as Map).cast<String, dynamic>()) : null,
      demoRecorded: (j['demo'] as Map?)?['recorded'] as String?,
    );
  }

  /// "10:00" (서버가 데이터를 모은 한국 시각)
  String get clock => updatedAt.length >= 16 ? updatedAt.substring(11, 16) : '';
}

/// 값 → 글자. 없으면 "—" (지어내지 않음).
String num1(double? v, String unit, [int digits = 1]) => v == null ? '—' : '${v.toStringAsFixed(digits)}$unit';

String tideTrendLabel(String? t) => switch (t) {
  'rising' => '밀물 (물이 들어오는 중)',
  'falling' => '썰물 (물이 빠지는 중)',
  'steady' => '물 높이가 거의 그대로',
  _ => '—',
};

/// 16방위 한글 이름 (웹 lib/scene.ts compassName 과 같음)
String compassName(double deg) {
  const names = ['북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동', '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서'];
  return names[((((deg % 360) + 360) % 360) / 22.5).round() % 16];
}
