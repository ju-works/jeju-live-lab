"""학급 코드: 선생님이 코드를 만들고, 아이들은 로그인 없이 닉네임 + 코드로 데이터 일기를 냅니다.

개인정보 원칙 (CLAUDE.md 2장)
- 아이는 닉네임만. 이름·위치·기기 정보를 받지 않고, IP 도 저장하지 않습니다.
- 선생님 열쇠(teacher_key)는 만든 선생님 브라우저에만 돌려주고, 서버에는 해시(sha256)만 둡니다.
- 아이 기록은 AI 에 보내지 않습니다.

저장은 파이썬에 들어 있는 SQLite 파일 하나(api/data/classes.db, git 에 올리지 않음)입니다.
"""

import hashlib
import json
import os
import re
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Vercel 같은 서버리스는 /tmp 만 쓸 수 있어요(다시 켜지면 비워짐). CLASS_DB_PATH 로 바꿀 수 있어요.
DB_PATH = Path(
    os.environ.get("CLASS_DB_PATH")
    or ("/tmp/classes.db" if os.environ.get("VERCEL") else Path(__file__).resolve().parent.parent / "data" / "classes.db")
)

# 헷갈리는 글자(0 O 1 I L)를 뺀 글자로 6자리. 큰 화면에 띄워 아이들이 보고 적기 쉽게.
CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
CODE_LEN = 6
NICK_MAX = 10
NOTE_MAX = 60
CLASS_NAME_MAX = 20
MAX_PER_CLASS = 3000  # 한 학급에 쌓이는 기록 상한(장난으로 너무 많이 보내지 않게)
VALUE_KEYS = ("temp", "wind", "humidity", "hallasan_temp", "water_temp", "moon_age")
SKY_KEYS = {"sunny", "cloudy", "overcast", "rain", "snow"}
FEEL_KEYS = {"cold", "cool", "warm", "hot"}
PREDICT_KEYS = {"more", "same", "less"}

# 닉네임에 개인정보가 들어가지 않게: 전화번호 같은 긴 숫자, 이메일, 주소 낱말을 막습니다.
_BLOCK = re.compile(r"\d{4,}|@|https?:|www\.|[가-힣]+(동|로|길|아파트)\b")


class ClassError(ValueError):
    """아이·선생님에게 그대로 보여 줘도 되는 오류 문장."""


def _connect(path: Path | None = None) -> sqlite3.Connection:
    path = path or DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(path)
    con.execute(
        "CREATE TABLE IF NOT EXISTS classes (code TEXT PRIMARY KEY, name TEXT NOT NULL, key_hash TEXT NOT NULL, created_at TEXT NOT NULL)"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS diary (code TEXT NOT NULL, nickname TEXT NOT NULL, date TEXT NOT NULL, entry TEXT NOT NULL,"
        " sent_at TEXT NOT NULL, PRIMARY KEY (code, nickname, date))"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS votes (code TEXT NOT NULL, date TEXT NOT NULL, nickname TEXT NOT NULL, pick TEXT NOT NULL,"
        " PRIMARY KEY (code, date, nickname))"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS praise (code TEXT NOT NULL, nickname TEXT NOT NULL, date TEXT NOT NULL, sticker TEXT NOT NULL,"
        " n INTEGER NOT NULL, PRIMARY KEY (code, nickname, date, sticker))"
    )
    return con


def _hash(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


def normalize_code(code: str) -> str:
    code = (code or "").strip().upper().replace("-", "").replace(" ", "")
    if len(code) != CODE_LEN or any(c not in CODE_CHARS for c in code):
        raise ClassError("학급 코드는 6글자예요. 다시 확인해 주세요.")
    return code


def clean_nickname(nickname: str) -> str:
    nick = re.sub(r"\s+", " ", (nickname or "")).strip()
    if not 1 <= len(nick) <= NICK_MAX:
        raise ClassError(f"닉네임은 1~{NICK_MAX}글자로 적어 주세요.")
    if _BLOCK.search(nick):
        raise ClassError("닉네임에는 전화번호·주소·이메일을 적지 않아요. 별명으로 적어 주세요.")
    return nick


def clean_entry(entry: dict) -> dict:
    """웹의 DiaryEntry 에서 필요한 칸만, 모양을 확인해서 꺼냅니다."""
    date = str(entry.get("date", ""))
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        raise ClassError("일기 날짜가 이상해요.")
    values_in = entry.get("values") or {}
    values = {}
    for key in VALUE_KEYS:
        v = values_in.get(key)
        values[key] = float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and -100 < v < 1000 else None
    pick = lambda name, allowed: entry.get(name) if entry.get(name) in allowed else None  # noqa: E731
    return {
        "date": date,
        "observed_at": str(entry.get("observed_at", ""))[:25],
        "demo": bool(entry.get("demo")),
        "values": values,
        "sky": pick("sky", SKY_KEYS),
        "feel": pick("feel", FEEL_KEYS),
        "note": str(entry.get("note", "")).strip()[:NOTE_MAX],
        "predict_wind": pick("predict_wind", PREDICT_KEYS),
    }


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── 저장소 두 가지 ─────────────────────────────────────────────────────
# - Upstash Redis: KV_REST_API_URL · KV_REST_API_TOKEN 이 있으면(Vercel). 서버가 여러 대라도 같은 학급을 봐요.
# - SQLite: 그 밖(내 PC · 테스트). 파일 하나.
class _Sqlite:
    def __init__(self, path: Path | None):
        self.path = path

    def get_class(self, code):
        with _connect(self.path) as con:
            row = con.execute("SELECT name, key_hash FROM classes WHERE code = ?", (code,)).fetchone()
        return tuple(row) if row else None

    def add_class(self, code, name, key_hash) -> bool:
        try:
            with _connect(self.path) as con:
                con.execute("INSERT INTO classes VALUES (?, ?, ?, ?)", (code, name, key_hash, _now()))
            return True
        except sqlite3.IntegrityError:
            return False

    def diary_count(self, code) -> int:
        with _connect(self.path) as con:
            return con.execute("SELECT COUNT(*) FROM diary WHERE code = ?", (code,)).fetchone()[0]

    def diary_exists(self, code, nick, date) -> bool:
        with _connect(self.path) as con:
            return bool(con.execute("SELECT 1 FROM diary WHERE code = ? AND nickname = ? AND date = ?", (code, nick, date)).fetchone())

    def put_diary(self, code, nick, date, entry: str):
        with _connect(self.path) as con:
            con.execute("INSERT OR REPLACE INTO diary VALUES (?, ?, ?, ?, ?)", (code, nick, date, entry, _now()))

    def list_diary(self, code):
        """[(별명, 날짜, 기록 json)] 날짜 · 별명 순"""
        with _connect(self.path) as con:
            return con.execute("SELECT nickname, date, entry FROM diary WHERE code = ? ORDER BY date, nickname", (code,)).fetchall()

    def del_diary(self, code, nick, date):
        with _connect(self.path) as con:
            con.execute("DELETE FROM diary WHERE code = ? AND nickname = ? AND date = ?", (code, nick, date))

    def put_vote(self, code, date, nick, pick):
        with _connect(self.path) as con:
            con.execute("INSERT OR REPLACE INTO votes VALUES (?, ?, ?, ?)", (code, date, nick, pick))

    def votes(self, code, date) -> list[str]:
        with _connect(self.path) as con:
            return [p for (p,) in con.execute("SELECT pick FROM votes WHERE code = ? AND date = ?", (code, date)).fetchall()]


def _sqlite_add_praise(self, code, nick, date, sticker):
    with _connect(self.path) as con:
        con.execute(
            "INSERT INTO praise VALUES (?, ?, ?, ?, 1) ON CONFLICT(code, nickname, date, sticker) DO UPDATE SET n = MIN(n + 1, ?)",
            (code, nick, date, sticker, PRAISE_MAX),
        )


def _sqlite_praise(self, code, nick) -> dict:
    with _connect(self.path) as con:
        rows = con.execute("SELECT sticker, SUM(n) FROM praise WHERE code = ? AND nickname = ? GROUP BY sticker", (code, nick)).fetchall()
    return {k: int(v) for k, v in rows}


_Sqlite.add_praise = _sqlite_add_praise
_Sqlite.praise = _sqlite_praise


class _Redis:
    """Upstash REST(명령을 JSON 배열로 POST). 열쇠 값은 로그에 찍지 않아요."""

    VOTE_TTL = 3 * 24 * 3600  # 투표는 3일 뒤 저절로 지워져요

    def __init__(self, url: str, token: str):
        self.url = url.rstrip("/")
        self.token = token

    def _cmd(self, *args):
        import httpx

        r = httpx.post(self.url, headers={"Authorization": f"Bearer {self.token}"}, json=[str(a) for a in args], timeout=10)
        data = r.json()
        if r.status_code >= 400 or "error" in data:
            raise RuntimeError(f"저장소 오류: {str(data.get('error', r.status_code))[:120]}")
        return data.get("result")

    def get_class(self, code):
        v = self._cmd("GET", f"cls:{code}")
        if not v:
            return None
        d = json.loads(v)
        return (d["name"], d["key_hash"])

    def add_class(self, code, name, key_hash) -> bool:
        return self._cmd("SET", f"cls:{code}", json.dumps({"name": name, "key_hash": key_hash, "created_at": _now()}, ensure_ascii=False), "NX") == "OK"

    def diary_count(self, code) -> int:
        return int(self._cmd("HLEN", f"dia:{code}") or 0)

    def diary_exists(self, code, nick, date) -> bool:
        return int(self._cmd("HEXISTS", f"dia:{code}", f"{date}|{nick}") or 0) == 1

    def put_diary(self, code, nick, date, entry: str):
        self._cmd("HSET", f"dia:{code}", f"{date}|{nick}", entry)

    def list_diary(self, code):
        flat = self._cmd("HGETALL", f"dia:{code}") or []
        rows = []
        for i in range(0, len(flat) - 1, 2):
            date, nick = flat[i].split("|", 1)
            rows.append((nick, date, flat[i + 1]))
        return sorted(rows, key=lambda r: (r[1], r[0]))

    def del_diary(self, code, nick, date):
        self._cmd("HDEL", f"dia:{code}", f"{date}|{nick}")

    def put_vote(self, code, date, nick, pick):
        self._cmd("HSET", f"vote:{code}:{date}", nick, pick)
        self._cmd("EXPIRE", f"vote:{code}:{date}", self.VOTE_TTL)

    def votes(self, code, date) -> list[str]:
        return list(self._cmd("HVALS", f"vote:{code}:{date}") or [])

    def add_praise(self, code, nick, date, sticker):
        key, field = f"praise:{code}:{nick}", f"{date}|{sticker}"
        if int(self._cmd("HINCRBY", key, field, 1) or 0) > PRAISE_MAX:
            self._cmd("HSET", key, field, PRAISE_MAX)

    def praise(self, code, nick) -> dict:
        flat = self._cmd("HGETALL", f"praise:{code}:{nick}") or []
        out: dict = {}
        for i in range(0, len(flat) - 1, 2):
            sticker = flat[i].split("|", 1)[1]
            out[sticker] = out.get(sticker, 0) + int(flat[i + 1])
        return out


def _store(path: Path | None = None):
    if path is None and os.environ.get("KV_REST_API_URL") and os.environ.get("KV_REST_API_TOKEN"):
        return _Redis(os.environ["KV_REST_API_URL"], os.environ["KV_REST_API_TOKEN"])
    return _Sqlite(path)


def redis_store():
    url, token = os.environ.get("KV_REST_API_URL"), os.environ.get("KV_REST_API_TOKEN")
    if not url or not token:
        raise RuntimeError("Upstash Redis 설정이 필요합니다.")
    return _Redis(url, token)


def _class_or_404(store, code, msg="그런 학급 코드가 없어요."):
    row = store.get_class(code)
    if not row:
        raise LookupError(msg)
    return row


def _demo_key() -> str:
    """시연용 간단 열쇠(예: 0000). 환경변수 DEMO_SIMPLE_KEY 를 켠 서버에서만, 그 뒤에 만든 학급에만 적용됩니다. 기본은 꺼짐."""
    return os.environ.get("DEMO_SIMPLE_KEY", "").strip()


DEMO_CODE = "JEJU22"  # 시연 모드에서 보호자가 학급 코드를 비워 두면 쓰는 시연 학급


def _ensure_demo_class(store) -> str:
    """시연 모드(DEMO_SIMPLE_KEY)일 때만: 시연 학급을 없으면 만들어 둡니다(이미 있으면 그대로)."""
    store.add_class(DEMO_CODE, "시연 학급", _hash(_demo_key()))
    return DEMO_CODE


def create_class(name: str, path: Path | None = None) -> dict:
    name = re.sub(r"\s+", " ", (name or "")).strip()[:CLASS_NAME_MAX] or "우리 반"
    key = _demo_key() or secrets.token_urlsafe(24)
    store = _store(path)
    for _ in range(20):
        code = "".join(secrets.choice(CODE_CHARS) for _ in range(CODE_LEN))
        if store.add_class(code, name, _hash(key)):
            return {"code": code, "name": name, "teacher_key": key}
    raise RuntimeError("학급 코드를 만들지 못했어요.")


def class_info(code: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    name, _ = _class_or_404(_store(path), code, "그런 학급 코드가 없어요. 선생님께 다시 물어봐요.")
    return {"code": code, "name": name}


def submit_diary(code: str, nickname: str, entry: dict, path: Path | None = None) -> dict:
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    clean = clean_entry(entry)
    store = _store(path)
    _class_or_404(store, code, "그런 학급 코드가 없어요. 선생님께 다시 물어봐요.")
    if store.diary_count(code) >= MAX_PER_CLASS and not store.diary_exists(code, nick, clean["date"]):
        raise ClassError("이 학급에 기록이 너무 많아요. 선생님께 알려 주세요.")
    store.put_diary(code, nick, clean["date"], json.dumps(clean, ensure_ascii=False))
    return {"ok": True, "date": clean["date"], "nickname": nick}


def _teacher_ok(store, code, teacher_key):
    name, key_hash = _class_or_404(store, code)
    if not secrets.compare_digest(key_hash, _hash(teacher_key or "")):
        raise PermissionError("선생님 열쇠가 맞지 않아요.")
    return name, key_hash


def verify_teacher(code: str, teacher_key: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    name, _ = _teacher_ok(_store(path), code, teacher_key)
    return {"code": code, "name": name}


def class_diary(code: str, teacher_key: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    store = _store(path)
    name, _ = _teacher_ok(store, code, teacher_key)
    return {"code": code, "name": name, "entries": [{"nickname": n, **json.loads(e)} for n, _d, e in store.list_diary(code)]}


def remove_entry(code: str, teacher_key: str, nickname: str, date: str, path: Path | None = None) -> dict:
    """선생님이 장난 기록이나 잘못 낸 기록을 지웁니다."""
    code = normalize_code(code)
    store = _store(path)
    _teacher_ok(store, code, teacher_key)
    store.del_diary(code, nickname, date)
    return {"ok": True}


# ── 보호자 초대 코드 ────────────────────────────────────────────────
# 회원가입 · 새 표 없이: 선생님이 아이 별명마다 초대 코드를 만들어 보호자에게 건네고,
# 보호자는 학급 코드 + 별명 + 초대 코드로 그 아이 기록만 봅니다.
# 초대 코드는 서버에만 있는 학급 열쇠 해시로 계산(HMAC)해서, 저장하지 않아도 서버가 맞는지 알 수 있어요.
INVITE_LEN = 8


def _invite_for(key_hash: str, code: str, nick: str) -> str:
    import hmac

    demo = _demo_key()
    if demo and key_hash == _hash(demo):  # 시연용 열쇠로 만든 학급: 보호자 초대 코드도 같은 간단한 값
        return demo

    digest = hmac.new(key_hash.encode(), f"family|{code}|{nick}".encode(), hashlib.sha256).digest()
    chars = "".join(CODE_CHARS[b % len(CODE_CHARS)] for b in digest[:INVITE_LEN])
    return f"{chars[:4]}-{chars[4:]}"


def family_invite(code: str, teacher_key: str, nickname: str, path: Path | None = None) -> dict:
    """선생님: 아이 별명 하나에 대한 보호자 초대 코드."""
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    _, key_hash = _teacher_ok(_store(path), code, teacher_key)
    return {"code": code, "nickname": nick, "invite": _invite_for(key_hash, code, nick)}


def _family_ok(store, code: str, nickname: str, invite: str) -> tuple[str, str, str]:
    if not (code or "").strip() and _demo_key():  # 시연 모드: 보호자는 학급 코드를 비워도 시연 학급으로 들어가요
        code = _ensure_demo_class(store)
        if not (nickname or "").strip():  # 시연 모드: 별명도 비우면 '시연이'
            nickname = "시연이"
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    given = (invite or "").strip().upper().replace(" ", "")
    if "-" not in given and len(given) == INVITE_LEN:
        given = f"{given[:4]}-{given[4:]}"
    name, key_hash = _class_or_404(store, code)
    if not secrets.compare_digest(_invite_for(key_hash, code, nick), given):
        raise PermissionError("초대 코드가 맞지 않아요. 선생님께 받은 코드를 확인해 주세요.")
    return code, name, nick


def verify_guardian(code: str, nickname: str, invite: str, path: Path | None = None) -> dict:
    code, name, nick = _family_ok(_store(path), code, nickname, invite)
    return {"code": code, "name": name, "nickname": nick}


def family_diary(code: str, nickname: str, invite: str, path: Path | None = None) -> dict:
    """보호자: 초대 코드가 맞으면 그 아이(별명) 기록만 돌려줍니다."""
    store = _store(path)
    code, name, nick = _family_ok(store, code, nickname, invite)
    return {"code": code, "name": name, "nickname": nick, "entries": [json.loads(e) for n, _d, e in store.list_diary(code) if n == nick]}


# ── 학급 함께 예측: "지금 제주 바람은 어느 정도일까?" 아이마다 한 표(오늘 날짜 · 바꾸면 덮어씀). 결과는 숫자만(이름 없이) ──
VOTE_KEYS = ("calm", "mid", "strong")


def _kst_today() -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=9)).strftime("%Y-%m-%d")


def submit_vote(code: str, nickname: str, pick: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    if pick not in VOTE_KEYS:
        raise ClassError("예측은 약해요 · 보통 · 세요 중에서 골라요.")
    store = _store(path)
    _class_or_404(store, code, "그런 학급 코드가 없어요. 선생님께 다시 물어봐요.")
    store.put_vote(code, _kst_today(), nick, pick)
    return {"ok": True}


def vote_counts(code: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    day = _kst_today()
    store = _store(path)
    _class_or_404(store, code)
    counts = {k: 0 for k in VOTE_KEYS}
    for p in store.votes(code, day):
        if p in counts:
            counts[p] += 1
    return {"date": day, "counts": counts, "total": sum(counts.values())}


# ── 학급 귤 나무: 우리 반에 낸 탐구 노트 1편 = 귤 1개. 숫자만(이름 · 순위 없음) ──
def class_tree(code: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    store = _store(path)
    _class_or_404(store, code)
    return {"oranges": store.diary_count(code)}


# ── 칭찬 스티커: 선생님(열쇠)만 붙이고, 정해진 칭찬만. 아이는 자기 별명으로 받은 수만 봐요 ──
PRAISE_KEYS = ("look", "question", "idea", "brave")  # 자세히 봤어 · 좋은 질문 · 생각이 반짝 · 끝까지 해냈어
PRAISE_MAX = 99


def add_praise(code: str, teacher_key: str, nickname: str, date: str, sticker: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    if sticker not in PRAISE_KEYS:
        raise ClassError("정해진 칭찬 스티커만 붙일 수 있어요.")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date or ""):
        raise ClassError("날짜가 이상해요.")
    store = _store(path)
    _teacher_ok(store, code, teacher_key)
    store.add_praise(code, nick, date, sticker)
    return {"ok": True}


def my_praise(code: str, nickname: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    store = _store(path)
    _class_or_404(store, code)
    got = store.praise(code, nick)
    return {"stickers": {k: got.get(k, 0) for k in PRAISE_KEYS}}

