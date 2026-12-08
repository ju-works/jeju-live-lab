"""시연용 간단 열쇠(DEMO_SIMPLE_KEY): 기본은 꺼짐, 켜면 그 뒤에 만든 학급만 0000 으로 열린다."""
import pytest

from services import classroom


@pytest.fixture
def db(tmp_path, monkeypatch):
    database = tmp_path / "c.db"
    monkeypatch.setattr(classroom, "_store", lambda path=None: classroom._Sqlite(database))
    return database


def test_default_is_random_key(db, monkeypatch):
    monkeypatch.delenv("DEMO_SIMPLE_KEY", raising=False)
    made = classroom.create_class("바람 교실")
    assert made["teacher_key"] != "0000" and len(made["teacher_key"]) > 10


def test_demo_key_applies_only_to_new_classes(db, monkeypatch):
    monkeypatch.delenv("DEMO_SIMPLE_KEY", raising=False)
    old = classroom.create_class("옛 학급")
    monkeypatch.setenv("DEMO_SIMPLE_KEY", "0000")
    demo = classroom.create_class("시연 학급")
    assert demo["teacher_key"] == "0000"
    assert classroom.verify_teacher(demo["code"], "0000")
    with pytest.raises(PermissionError):
        classroom.verify_teacher(old["code"], "0000")
    assert classroom.family_invite(demo["code"], "0000", "시연이")["invite"] == "0000"
    assert classroom.family_invite(old["code"], old["teacher_key"], "아이")["invite"] != "0000"
    assert classroom.verify_guardian(demo["code"], "시연이", "0000")
    with pytest.raises(PermissionError):
        classroom.verify_guardian(old["code"], "아이", "0000")


def test_guardian_may_skip_class_code_only_in_demo_mode(db, monkeypatch):
    monkeypatch.delenv("DEMO_SIMPLE_KEY", raising=False)
    with pytest.raises(classroom.ClassError):
        classroom.verify_guardian("", "시연이", "0000")
    monkeypatch.setenv("DEMO_SIMPLE_KEY", "0000")
    got = classroom.verify_guardian("", "시연이", "0000")
    assert got["code"] == classroom.DEMO_CODE
    with pytest.raises(PermissionError):
        classroom.verify_guardian("", "시연이", "1234")


def test_demo_guardian_needs_only_invite(db, monkeypatch):
    monkeypatch.setenv("DEMO_SIMPLE_KEY", "0000")
    got = classroom.verify_guardian("", "", "0000")
    assert got["code"] == classroom.DEMO_CODE and got["nickname"] == "시연이"
    monkeypatch.delenv("DEMO_SIMPLE_KEY")
    with pytest.raises(Exception):
        classroom.verify_guardian("", "", "0000")
