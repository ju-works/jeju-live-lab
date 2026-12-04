"""학급 코드 주소. 일은 services/classroom.py 가 하고, 여기서는 오류를 알맞은 응답으로 바꾸기만 합니다."""

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from services import classroom

router = APIRouter(prefix="/class", tags=["학급"])


class NewClass(BaseModel):
    name: str = ""


class Family(BaseModel):
    nickname: str
    invite: str = ""


class Vote(BaseModel):
    nickname: str
    pick: str


class Praise(BaseModel):
    nickname: str
    date: str
    sticker: str


class Submit(BaseModel):
    nickname: str
    entry: dict


def _call(fn, *args):
    try:
        return fn(*args)
    except classroom.ClassError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error


@router.post("")
def create(body: NewClass):
    """선생님: 학급 코드 만들기. 돌려주는 teacher_key 는 다시 보여 줄 수 없으니 브라우저에 저장합니다."""
    return _call(classroom.create_class, body.name)


@router.get("/{code}")
def info(code: str):
    """아이: 코드가 맞는지 확인(학급 이름만 알려 줌)."""
    return _call(classroom.class_info, code)


@router.post("/{code}/diary")
def submit(code: str, body: Submit):
    """아이: 오늘 일기 내기. 같은 닉네임 · 같은 날은 새로 낸 것으로 바뀝니다."""
    return _call(classroom.submit_diary, code, body.nickname, body.entry)


@router.get("/{code}/diary")
def diary(code: str, x_teacher_key: str = Header(default="")):
    """선생님: 우리 반 일기 모아 보기. 열쇠는 주소가 아니라 머리글(X-Teacher-Key)로 받습니다(기록에 남지 않게)."""
    return _call(classroom.class_diary, code, x_teacher_key)


@router.delete("/{code}/diary/{nickname}/{date}")
def remove(code: str, nickname: str, date: str, x_teacher_key: str = Header(default="")):
    return _call(classroom.remove_entry, code, x_teacher_key, nickname, date)


@router.get("/{code}/family/{nickname}/invite")
def invite(code: str, nickname: str, x_teacher_key: str = Header(default="")):
    """선생님: 아이 별명 하나의 보호자 초대 코드 만들기(저장하지 않고 계산)."""
    return _call(classroom.family_invite, code, x_teacher_key, nickname)


@router.post("/{code}/family")
def family(code: str, body: Family):
    """보호자: 학급 코드 + 별명 + 초대 코드로 우리 아이 기록만 보기. 초대 코드는 주소가 아니라 본문으로 받아요(기록에 남지 않게)."""
    return _call(classroom.family_diary, code, body.nickname, body.invite)


@router.post("/{code}/vote")
def vote(code: str, body: Vote):
    """아이: 학급 함께 예측 한 표(오늘 · 같은 별명은 바꾸면 덮어씀)."""
    return _call(classroom.submit_vote, code, body.nickname, body.pick)


@router.get("/{code}/vote")
def votes(code: str):
    """큰 화면: 오늘 예측 표 수(이름 없이 숫자만)."""
    return _call(classroom.vote_counts, code)


@router.get("/{code}/tree")
def tree(code: str):
    """학급 귤 나무: 반에 모인 귤 수(이름 없이 숫자만)."""
    return _call(classroom.class_tree, code)


@router.post("/{code}/praise")
def praise(code: str, body: Praise, x_teacher_key: str = Header(default="")):
    """선생님: 친구 관찰에 정해진 칭찬 스티커 붙이기(열쇠는 머리글)."""
    return _call(classroom.add_praise, code, x_teacher_key, body.nickname, body.date, body.sticker)


@router.get("/{code}/praise/{nickname}")
def my_praise(code: str, nickname: str):
    """아이: 내가 받은 칭찬 스티커 수(스티커 종류별 숫자만)."""
    return _call(classroom.my_praise, code, nickname)

