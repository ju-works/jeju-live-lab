"""Upstash 저장소 경로: 가짜 Redis(사전)로 학급 만들기 · 노트 · 투표가 되는지."""
from services import classroom


class _FakeResp:
    def __init__(self, result):
        self.status_code = 200
        self._d = {"result": result}

    def json(self):
        return self._d


def _fake_redis():
    db: dict = {}

    def post(url, headers=None, json=None, timeout=None):
        cmd, *a = json
        if cmd == "GET":
            return _FakeResp(db.get(a[0]))
        if cmd == "SET":
            if a[0] in db:
                return _FakeResp(None)
            db[a[0]] = a[1]
            return _FakeResp("OK")
        h = db.setdefault(a[0], {}) if cmd.startswith("H") else None
        if cmd == "HSET":
            h[a[1]] = a[2]
            return _FakeResp(1)
        if cmd == "HLEN":
            return _FakeResp(len(h))
        if cmd == "HEXISTS":
            return _FakeResp(int(a[1] in h))
        if cmd == "HDEL":
            return _FakeResp(int(h.pop(a[1], None) is not None))
        if cmd == "HGETALL":
            return _FakeResp([x for kv in h.items() for x in kv])
        if cmd == "HVALS":
            return _FakeResp(list(h.values()))
        if cmd == "HINCRBY":
            h[a[1]] = str(int(h.get(a[1], 0)) + int(a[2]))
            return _FakeResp(int(h[a[1]]))
        if cmd == "EXPIRE":
            return _FakeResp(1)
        raise AssertionError(cmd)

    return post


def test_redis_store(monkeypatch):
    import httpx

    monkeypatch.setenv("KV_REST_API_URL", "https://fake.upstash")
    monkeypatch.setenv("KV_REST_API_TOKEN", "t")
    monkeypatch.setattr(httpx, "post", _fake_redis())

    c = classroom.create_class("햇살반")
    assert classroom.class_info(c["code"])["name"] == "햇살반"
    classroom.submit_diary(c["code"], "귤", {"date": "2026-12-04", "note": "바람"})
    got = classroom.class_diary(c["code"], c["teacher_key"])["entries"]
    assert [e["nickname"] for e in got] == ["귤"]
    classroom.submit_vote(c["code"], "귤", "mid")
    classroom.submit_vote(c["code"], "귤", "strong")  # 덮어씀
    assert classroom.vote_counts(c["code"])["counts"] == {"calm": 0, "mid": 0, "strong": 1}
    classroom.remove_entry(c["code"], c["teacher_key"], "귤", "2026-12-04")
    assert classroom.class_diary(c["code"], c["teacher_key"])["entries"] == []
    classroom.add_praise(c["code"], c["teacher_key"], "귤", "2026-12-04", "idea")
    classroom.add_praise(c["code"], c["teacher_key"], "귤", "2026-12-05", "idea")
    assert classroom.my_praise(c["code"], "귤")["stickers"]["idea"] == 2

