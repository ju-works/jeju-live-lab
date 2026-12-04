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


def create_class(name: str, path: Path | None = None) -> dict:
    name = re.sub(r"\s+", " ", (name or "")).strip()[:CLASS_NAME_MAX] or "우리 반"
    key = secrets.token_urlsafe(24)
    with _connect(path) as con:
        for _ in range(20):
            code = "".join(secrets.choice(CODE_CHARS) for _ in range(CODE_LEN))
            try:
                con.execute(
                    "INSERT INTO classes VALUES (?, ?, ?, ?)", (code, name, _hash(key), datetime.now(timezone.utc).isoformat())
                )
                return {"code": code, "name": name, "teacher_key": key}
            except sqlite3.IntegrityError:
                continue
    raise RuntimeError("학급 코드를 만들지 못했어요.")


def class_info(code: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    with _connect(path) as con:
        row = con.execute("SELECT name FROM classes WHERE code = ?", (code,)).fetchone()
    if not row:
        raise LookupError("그런 학급 코드가 없어요. 선생님께 다시 물어봐요.")
    return {"code": code, "name": row[0]}


def submit_diary(code: str, nickname: str, entry: dict, path: Path | None = None) -> dict:
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    clean = clean_entry(entry)
    with _connect(path) as con:
        if not con.execute("SELECT 1 FROM classes WHERE code = ?", (code,)).fetchone():
            raise LookupError("그런 학급 코드가 없어요. 선생님께 다시 물어봐요.")
        (count,) = con.execute("SELECT COUNT(*) FROM diary WHERE code = ?", (code,)).fetchone()
        exists = con.execute("SELECT 1 FROM diary WHERE code = ? AND nickname = ? AND date = ?", (code, nick, clean["date"])).fetchone()
        if count >= MAX_PER_CLASS and not exists:
            raise ClassError("이 학급에 기록이 너무 많아요. 선생님께 알려 주세요.")
        con.execute(
            "INSERT OR REPLACE INTO diary VALUES (?, ?, ?, ?, ?)",
            (code, nick, clean["date"], json.dumps(clean, ensure_ascii=False), datetime.now(timezone.utc).isoformat()),
        )
    return {"ok": True, "date": clean["date"], "nickname": nick}


def class_diary(code: str, teacher_key: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    with _connect(path) as con:
        row = con.execute("SELECT name, key_hash FROM classes WHERE code = ?", (code,)).fetchone()
        if not row:
            raise LookupError("그런 학급 코드가 없어요.")
        if not secrets.compare_digest(row[1], _hash(teacher_key or "")):
            raise PermissionError("선생님 열쇠가 맞지 않아요.")
        rows = con.execute("SELECT nickname, entry FROM diary WHERE code = ? ORDER BY date, nickname", (code,)).fetchall()
    return {"code": code, "name": row[0], "entries": [{"nickname": n, **json.loads(e)} for n, e in rows]}


def remove_entry(code: str, teacher_key: str, nickname: str, date: str, path: Path | None = None) -> dict:
    """선생님이 장난 기록이나 잘못 낸 기록을 지웁니다."""
    class_diary(code, teacher_key, path)  # 열쇠 확인
    with _connect(path) as con:
        con.execute("DELETE FROM diary WHERE code = ? AND nickname = ? AND date = ?", (normalize_code(code), nickname, date))
    return {"ok": True}


# ── 보호자 초대 코드 ────────────────────────────────────────────────
# 회원가입 · 새 표 없이: 선생님이 아이 별명마다 초대 코드를 만들어 보호자에게 건네고,
# 보호자는 학급 코드 + 별명 + 초대 코드로 그 아이 기록만 봅니다.
# 초대 코드는 서버에만 있는 학급 열쇠 해시로 계산(HMAC)해서, 저장하지 않아도 서버가 맞는지 알 수 있어요.
INVITE_LEN = 8


def _invite_for(key_hash: str, code: str, nick: str) -> str:
    import hmac

    digest = hmac.new(key_hash.encode(), f"family|{code}|{nick}".encode(), hashlib.sha256).digest()
    chars = "".join(CODE_CHARS[b % len(CODE_CHARS)] for b in digest[:INVITE_LEN])
    return f"{chars[:4]}-{chars[4:]}"


def family_invite(code: str, teacher_key: str, nickname: str, path: Path | None = None) -> dict:
    """선생님: 아이 별명 하나에 대한 보호자 초대 코드."""
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    class_diary(code, teacher_key, path)  # 열쇠 확인
    with _connect(path) as con:
        (key_hash,) = con.execute("SELECT key_hash FROM classes WHERE code = ?", (code,)).fetchone()
    return {"code": code, "nickname": nick, "invite": _invite_for(key_hash, code, nick)}


def family_diary(code: str, nickname: str, invite: str, path: Path | None = None) -> dict:
    """보호자: 초대 코드가 맞으면 그 아이(별명) 기록만 돌려줍니다."""
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    given = (invite or "").strip().upper().replace(" ", "")
    if "-" not in given and len(given) == INVITE_LEN:
        given = f"{given[:4]}-{given[4:]}"
    with _connect(path) as con:
        row = con.execute("SELECT name, key_hash FROM classes WHERE code = ?", (code,)).fetchone()
        if not row:
            raise LookupError("그런 학급 코드가 없어요.")
        if not secrets.compare_digest(_invite_for(row[1], code, nick), given):
            raise PermissionError("초대 코드가 맞지 않아요. 선생님께 받은 코드를 확인해 주세요.")
        rows = con.execute("SELECT entry FROM diary WHERE code = ? AND nickname = ? ORDER BY date", (code, nick)).fetchall()
    return {"code": code, "name": row[0], "nickname": nick, "entries": [json.loads(e) for (e,) in rows]}


# ── 학급 함께 예측: "지금 제주 바람은 어느 정도일까?" 아이마다 한 표(오늘 날짜 · 바꾸면 덮어씀). 결과는 숫자만(이름 없이) ──
VOTE_KEYS = ("calm", "mid", "strong")


def _kst_today() -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=9)).strftime("%Y-%m-%d")


def submit_vote(code: str, nickname: str, pick: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    nick = clean_nickname(nickname)
    if pick not in VOTE_KEYS:
        raise ClassError("예측은 약해요 · 보통 · 세요 중에서 골라요.")
    with _connect(path) as con:
        if not con.execute("SELECT 1 FROM classes WHERE code = ?", (code,)).fetchone():
            raise LookupError("그런 학급 코드가 없어요. 선생님께 다시 물어봐요.")
        con.execute("INSERT OR REPLACE INTO votes VALUES (?, ?, ?, ?)", (code, _kst_today(), nick, pick))
    return {"ok": True}


def vote_counts(code: str, path: Path | None = None) -> dict:
    code = normalize_code(code)
    day = _kst_today()
    with _connect(path) as con:
        if not con.execute("SELECT 1 FROM classes WHERE code = ?", (code,)).fetchone():
            raise LookupError("그런 학급 코드가 없어요.")
        rows = con.execute("SELECT pick, COUNT(*) FROM votes WHERE code = ? AND date = ? GROUP BY pick", (code, day)).fetchall()
    counts = {k: 0 for k in VOTE_KEYS}
    counts.update({k: n for k, n in rows})
    return {"date": day, "counts": counts, "total": sum(counts.values())}
