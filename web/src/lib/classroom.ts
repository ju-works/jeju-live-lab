// 학급 코드 — 화면 쪽 도우미. 순수 함수와 이 기기 저장만 둡니다(서버 부르기는 lib/api.ts).
// 아이: 닉네임 + 코드만(로그인 없음). 선생님: 코드를 만든 브라우저에 열쇠를 저장.
import { checkPredictions, SKY_CHOICES, type DiaryEntry } from "@/lib/diary";

export const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const NICK_MAX = 10;

/** 입력한 코드를 다듬습니다(소문자·띄어쓰기·하이픈 허용). 6글자 코드가 아니면 null. */
export function normalizeCode(text: string): string | null {
  const code = text.trim().toUpperCase().replace(/[\s-]/g, "");
  return code.length === 6 && [...code].every((c) => CODE_CHARS.includes(c)) ? code : null;
}

/** 큰 화면에 보여 줄 모양 "ABC-DEF". */
export function prettyCode(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** 닉네임 확인(서버와 같은 규칙). 문제가 없으면 null, 있으면 아이에게 보여 줄 문장. */
export function nicknameProblem(nick: string): string | null {
  const n = nick.trim();
  if (n.length < 1 || n.length > NICK_MAX) return `닉네임은 1~${NICK_MAX}글자로 적어 주세요.`;
  if (/\d{4,}|@|https?:|www\./.test(n) || /[가-힣]+(동|로|길|아파트)(\s|$)/.test(n)) return "닉네임에는 전화번호·주소·이메일을 적지 않아요. 별명으로 적어 주세요.";
  return null;
}

export type ClassEntry = DiaryEntry & { nickname: string };

export type ChildRow = {
  nickname: string;
  days: Record<string, ClassEntry>;
  hits: number;
  checks: number;
};

/** 선생님 표: 아이마다 날짜별 기록, 바람 예측 맞힌 수(자연이 채점). */
export function classTable(entries: ClassEntry[]): { dates: string[]; rows: ChildRow[] } {
  const dates = [...new Set(entries.map((e) => e.date))].sort();
  const byChild = new Map<string, ClassEntry[]>();
  for (const e of entries) byChild.set(e.nickname, [...(byChild.get(e.nickname) ?? []), e]);
  const rows = [...byChild.entries()]
    .map(([nickname, list]) => {
      const checks = checkPredictions([...list].sort((a, b) => a.date.localeCompare(b.date)));
      return { nickname, days: Object.fromEntries(list.map((e) => [e.date, e])), hits: checks.filter((c) => c.hit).length, checks: checks.length };
    })
    .sort((a, b) => a.nickname.localeCompare(b.nickname, "ko"));
  return { dates, rows };
}

/** 그날 우리 반 하늘 기록 모으기: 하늘 고른 수. 같은 날 같은 제주인데 아이마다 다르게 본 것도 이야깃거리. */
export function skyTally(entries: ClassEntry[], date: string): { emoji: string; label: string; n: number }[] {
  return SKY_CHOICES.map((s) => ({ emoji: s.emoji, label: s.label, n: entries.filter((e) => e.date === date && e.sky === s.key).length })).filter((s) => s.n > 0);
}

// ── 이 기기 저장 ─────────────────────────────────────

const STUDENT_KEY = "jll-class-student-v1";
const TEACHER_KEY = "jll-class-teacher-v1";

export type StudentClass = { code: string; name: string; nickname: string };
export type TeacherClass = { code: string; name: string; key: string };

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장할 수 없는 브라우저(개인 정보 보호 모드 등)는 이번 화면에서만 기억합니다.
  }
}

// 어른 로그인(회원가입 없이): 어른 확인을 지난 뒤 고른 역할과, 보호자가 연결한 아이(학급 코드 · 별명 · 초대 코드)
const ROLE_KEY = "jll-adult-role-v1";
const FAMILY_KEY = "jll-family-v1";
export type AdultRole = "teacher" | "guardian";
export type FamilyLink = { code: string; name: string; nickname: string; invite: string };
export const loadRole = () => read<AdultRole>(ROLE_KEY);
export const saveRole = (r: AdultRole | null) => write(ROLE_KEY, r);
export const loadFamily = () => read<FamilyLink>(FAMILY_KEY);
export const saveFamily = (f: FamilyLink | null) => write(FAMILY_KEY, f);

export const loadStudent = () => read<StudentClass>(STUDENT_KEY);
export const saveStudent = (s: StudentClass | null) => write(STUDENT_KEY, s);
export const loadTeacherClasses = () => read<TeacherClass[]>(TEACHER_KEY) ?? [];
export const saveTeacherClasses = (list: TeacherClass[]) => write(TEACHER_KEY, list);
