"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { KidCard, KidPage, PageHead, WhereBar } from "@/components/kid/KidUI";
import {
  addBoardComment, AdultSession, BoardCategory, BoardComment, BoardPost, BoardStatus, BoardVisibility,
  createBoardPost, deleteBoardPost, draftOfficialBoardAnswer, endAdultSession, fetchBoardComments, fetchBoardPosts,
  fetchBoardNotices, getAdultSession, pinBoardPost, seedBoardPosts, restrictBoardUser, sendOfficialBoardAnswer,
  setBoardCommentHidden, setBoardLike, setBoardPostHidden, setBoardStatus, startAdminSession,
  startGuardianSession, startTeacherSession, updateBoardPost,
} from "@/lib/api";

const CATEGORIES: { id: BoardCategory; label: string }[] = [
  { id: "feature", label: "기능 제안" }, { id: "bug", label: "오류 신고" },
  { id: "content", label: "콘텐츠 요청" }, { id: "other", label: "기타" },
];
const STATUSES: { id: BoardStatus; label: string }[] = [
  { id: "received", label: "접수" }, { id: "reviewing", label: "검토 중" },
  { id: "planned", label: "반영 예정" }, { id: "done", label: "반영 완료" }, { id: "declined", label: "반영 어려움" },
];
const fieldClass = "min-h-11 w-full rounded-2xl border border-[#e9e1d8] bg-white px-3 py-2 text-sm";
const buttonClass = "min-h-11 rounded-full bg-[#ff8a3d] px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const messageOf = (error: unknown) => error instanceof Error ? error.message : "요청을 처리하지 못했어요.";
const dateOf = (value: string) => new Date(value).toLocaleDateString("ko-KR");

export default function AdultBoardPage() {
  const [role, setRole] = useState<"teacher" | "guardian" | "admin">("teacher");
  const [code, setCode] = useState("");
  const [teacherKey, setTeacherKey] = useState("");
  const [nickname, setNickname] = useState("");
  const [invite, setInvite] = useState("");
  const [adminSecret, setAdminSecret] = useState("");
  const [session, setSession] = useState<AdultSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notices, setNotices] = useState<Pick<BoardPost, "id" | "title" | "body" | "category" | "author_name" | "created_at" | "likes_count" | "comments_count">[]>([]);
  const [openNoticeId, setOpenNoticeId] = useState<string | null>(null);
  const [seedBusy, setSeedBusy] = useState(false);
  const [seedMsg, setSeedMsg] = useState("");
  const [posts, setPosts] = useState<BoardPost[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<BoardPost | null>(null);
  const [comments, setComments] = useState<BoardComment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftCategory, setDraftCategory] = useState<BoardCategory>("feature");
  const [draftVisibility, setDraftVisibility] = useState<BoardVisibility>("public");
  const [editing, setEditing] = useState(false);
  const [officialDraft, setOfficialDraft] = useState("");
  const [draftNotice, setDraftNotice] = useState("");
  const [showComposer, setShowComposer] = useState(false);

  const loadPosts = useCallback(async (append = false, next = "") => {
    setBusy(true);
    setError("");
    try {
      const page = await fetchBoardPosts({ q: query, category: categoryFilter, status: statusFilter, limit: 20, cursor: next });
      setPosts((previous) => append ? [...previous, ...page.items] : page.items);
      setCursor(page.next_cursor);
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setBusy(false);
    }
  }, [categoryFilter, query, statusFilter]);

  const checkSession = useCallback(async () => {
    setChecking(true);
    setError("");
    try {
      setSession(await getAdultSession());
      await loadPosts();
    } catch (reason) {
      setSession(null);
      if (messageOf(reason) !== "로그인이 필요합니다.") setError(messageOf(reason));
    } finally {
      setChecking(false);
    }
  }, [loadPosts]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void checkSession(); }, 0);
    return () => window.clearTimeout(timer);
  }, [checkSession]);

  useEffect(() => {
    void fetchBoardNotices().then(setNotices);
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (role === "teacher") await startTeacherSession(code, teacherKey);
      else if (role === "guardian") await startGuardianSession(code, nickname, invite);
      else await startAdminSession(adminSecret);
      const current = await getAdultSession();
      setSession(current);
      setTeacherKey("");
      setInvite("");
      setAdminSecret("");
      await loadPosts();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await endAdultSession();
      setSession(null);
      setPosts([]);
      setSelected(null);
      setComments([]);
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setBusy(false);
    }
  }

  async function openPost(post: BoardPost) {
    setSelected(post);
    setError("");
    setOfficialDraft("");
    setDraftNotice("");
    try { setComments(await fetchBoardComments(post.id)); }
    catch (reason) { setError(messageOf(reason)); }
  }

  async function savePost(event: FormEvent) {
    event.preventDefault();
    if (!selected && !session) return;
    setBusy(true);
    setError("");
    try {
      const input = { title: draftTitle, body: draftBody, category: draftCategory, visibility: draftVisibility };
      const saved = editing && selected ? await updateBoardPost(selected.id, input) : await createBoardPost(input);
      setSelected(saved);
      setPosts((previous) => editing ? previous.map((item) => item.id === saved.id ? saved : item) : [saved, ...previous]);
      setEditing(false);
      setShowComposer(false);
      setDraftTitle("");
      setDraftBody("");
    } catch (reason) { setError(messageOf(reason)); }
    finally { setBusy(false); }
  }

  async function submitComment(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await addBoardComment(selected.id, commentBody, replyTo);
      setCommentBody("");
      setReplyTo("");
      setComments(await fetchBoardComments(selected.id));
      await loadPosts();
    } catch (reason) { setError(messageOf(reason)); }
    finally { setBusy(false); }
  }

  async function toggleLike(post: BoardPost) {
    setBusy(true);
    setError("");
    try {
      const result = await setBoardLike(post.id, !post.liked_by_me);
      const updated = { ...post, liked_by_me: result.liked, likes_count: result.likes_count };
      setPosts((previous) => previous.map((item) => item.id === post.id ? updated : item));
      if (selected?.id === post.id) setSelected(updated);
    } catch (reason) { setError(messageOf(reason)); }
    finally { setBusy(false); }
  }

  async function generateOfficialDraft() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const result = await draftOfficialBoardAnswer(selected.id);
      setOfficialDraft(result.draft);
      setDraftNotice(result.mode === "ai" ? "Gemini 초안이에요. 내용을 확인하고 고쳐서 등록하세요." : `초안을 만들지 못해 기본 문장을 넣었어요(${result.reason}). 이어서 직접 적어 주세요.`);
    } catch (reason) { setError(messageOf(reason)); }
    finally { setBusy(false); }
  }

  async function adminAction(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try { await action(); await loadPosts(); if (selected) setComments(await fetchBoardComments(selected.id)); }
    catch (reason) { setError(messageOf(reason)); }
    finally { setBusy(false); }
  }

  return (
    <KidPage me={false} wide>
      <WhereBar trail={[{ label: "어른 메뉴", href: "/adult" }, { label: "제안·요청 게시판" }]} />
      <PageHead title="제안·요청 게시판" sub="선생님과 보호자가 함께 의견을 나눠요." say="소중한 의견을 남겨 주세요!" mood="hi" />
      {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error} <button type="button" className="ml-2 underline" onClick={() => session ? void loadPosts() : void checkSession()}>다시 시도</button></div>}
      {checking ? <KidCard role="status">서버 인증을 확인하고 있어요…</KidCard> : !session ? (
        <>
        {notices.length > 0 && (
          <div className="grid gap-2">
            <p className="flex items-center gap-1 text-xs font-bold text-[#b45309]"><span>📌</span> 공식 공지</p>
            {notices.map((n) => (
              <KidCard key={n.id} className="grid gap-1 border border-[#fde68a] bg-[#fffbeb]">
                <button type="button" className="grid w-full gap-1 text-left" onClick={() => setOpenNoticeId(openNoticeId === n.id ? null : n.id)}>
                  <span className="flex items-center gap-2 text-sm font-bold text-[#92400e]">
                    <span className="rounded-full bg-[#fde68a] px-2 py-0.5 text-xs">공식 안내</span>{n.title}
                  </span>
                  <span className="text-xs text-muted">{n.author_name} · {dateOf(n.created_at)}</span>
                </button>
                {openNoticeId === n.id && <p className="whitespace-pre-wrap border-t border-[#fde68a] pt-2 text-sm leading-7">{n.body}</p>}
              </KidCard>
            ))}
          </div>
        )}
        <KidCard className="mx-auto grid w-full max-w-xl gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">서버 로그인</h2>
            <span className="text-xs font-normal text-muted">시연용 PIN = 0000</span>
          </div>
          <p className="text-sm text-muted">어른 메뉴에서 고른 역할만으로는 게시판 권한이 생기지 않아요.</p>
          <div className="flex gap-2">
            {(["teacher", "guardian", "admin"] as const).map((value) => <button key={value} type="button" onClick={() => setRole(value)} className={`min-h-11 flex-1 rounded-full font-bold ${role === value ? "bg-[#ff8a3d] text-white" : "bg-[#fff3e6]"}`}>{value === "teacher" ? "선생님" : value === "guardian" ? "보호자" : "관리자"}</button>)}
          </div>
          <form onSubmit={login} className="grid gap-3">
            {role !== "admin" && <label className="grid gap-1 text-sm font-bold">{role === "guardian" ? "학급 코드 (선택)" : "학급 코드"}<input className={fieldClass} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" required={role === "teacher"} /></label>}
            {role === "admin" ? (
              <label className="grid gap-1 text-sm font-bold">관리자 인증<input className={fieldClass} type="password" value={adminSecret} onChange={(event) => setAdminSecret(event.target.value)} autoComplete="current-password" required /></label>
            ) : role === "teacher" ? (
              <label className="grid gap-1 text-sm font-bold">선생님 열쇠<input className={fieldClass} type="password" value={teacherKey} onChange={(event) => setTeacherKey(event.target.value)} autoComplete="current-password" required /></label>
            ) : (
              <>
                <label className="grid gap-1 text-sm font-bold">아이 별명<input className={fieldClass} value={nickname} onChange={(event) => setNickname(event.target.value)} required /></label>
                <label className="grid gap-1 text-sm font-bold">보호자 초대 코드<input className={fieldClass} type="password" value={invite} onChange={(event) => setInvite(event.target.value)} autoComplete="off" required /></label>
              </>
            )}
            <button className={buttonClass} disabled={busy}>{busy ? "확인하고 있어요…" : "서버에서 확인하고 입장"}</button>
          </form>
        </KidCard>
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
          <section className="grid min-w-0 content-start gap-3">
            <KidCard className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm"><b>{session.display_name}</b> · 서버 인증됨</p>
              <button type="button" className="min-h-10 rounded-full bg-white px-4 text-sm font-bold" disabled={busy} onClick={() => void logout()}>로그아웃</button>
            </KidCard>
            <KidCard className="grid gap-3">
              <form className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]" onSubmit={(event) => { event.preventDefault(); void loadPosts(); }}>
                <input className={fieldClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="제목·내용 검색" aria-label="게시글 검색" />
                <select className={fieldClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="분류 필터"><option value="">모든 분류</option>{CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
                <select className={fieldClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="상태 필터"><option value="">모든 상태</option>{STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
                <button className={`${buttonClass} sm:col-span-3`} disabled={busy}>검색</button>
              </form>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonClass} onClick={() => { setSelected(null); setEditing(false); setShowComposer((value) => !value); }}>{showComposer ? "작성 닫기" : "새 제안·요청 쓰기"}</button>
                {session.role === "admin" && (
                  <button type="button" className="min-h-11 rounded-full bg-[#fde68a] px-4 py-2 text-sm font-bold text-[#92400e] disabled:opacity-50" disabled={seedBusy} onClick={async () => { setSeedBusy(true); setSeedMsg(""); try { const r = await seedBoardPosts(); setSeedMsg(r.seeded ? `초기 게시글 ${r.count}개 등록 완료` : (r.reason ?? "이미 등록됨")); await loadPosts(); } catch (e) { setSeedMsg(e instanceof Error ? e.message : "오류"); } finally { setSeedBusy(false); } }}>{seedBusy ? "등록 중…" : "📋 초기 공식 게시글 등록"}</button>
                )}
              </div>
              {seedMsg && <p className="text-xs text-muted">{seedMsg}</p>}
              {showComposer && <PostForm {...{ draftTitle, setDraftTitle, draftBody, setDraftBody, draftCategory, setDraftCategory, draftVisibility, setDraftVisibility, savePost, busy }} />}
              {busy && posts.length === 0 && <p role="status" className="py-8 text-center text-muted">게시글을 불러오고 있어요…</p>}
              {!busy && posts.length === 0 && <p className="py-8 text-center text-muted">아직 게시글이 없어요. 첫 의견을 남겨 주세요.</p>}
              <div className="grid gap-2">
                {posts.map((post) => <article key={post.id} className={`rounded-2xl p-4 ${post.pinned ? "border border-[#fde68a] bg-[#fffbeb]" : "bg-[#fffaf4]"}`}>
                  <button type="button" onClick={() => void openPost(post)} className="grid w-full gap-1 text-left">
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      {post.pinned && <span className="rounded-full bg-[#fde68a] px-2 py-0.5 text-[#92400e] font-bold">📌 고정</span>}
                      {post.official_post && <span className="rounded-full bg-[#e9d5ff] px-2 py-0.5 text-[#6b21a8] font-bold">공식 안내</span>}
                      <span>{CATEGORIES.find((item) => item.id === post.category)?.label}</span><span>·</span><span>{STATUSES.find((item) => item.id === post.status)?.label}</span><span>·</span><span>{post.visibility === "private" ? "비공개" : "공개"}</span>
                    </span>
                    <b className="text-base">{post.title}</b><span className="line-clamp-2 text-sm text-muted">{post.body}</span>
                    <span className="text-xs text-muted">{post.author_name} · {dateOf(post.created_at)} · 댓글 {post.comments_count}</span>
                  </button>
                  <button type="button" aria-pressed={post.liked_by_me} className="mt-2 rounded-full bg-white px-3 py-1 text-sm" disabled={busy} onClick={() => void toggleLike(post)}>♥ {post.likes_count}</button>
                </article>)}
              </div>
              {cursor && <button type="button" className={buttonClass} disabled={busy} onClick={() => void loadPosts(true, cursor)}>{busy ? "불러오는 중…" : "더 보기"}</button>}
              {busy && posts.length > 0 && <p role="status" className="text-center text-sm text-muted">요청을 처리하고 있어요…</p>}
            </KidCard>
          </section>
          <section className="grid min-w-0 content-start gap-3">
            {!selected ? <KidCard className="py-12 text-center text-muted">게시글을 선택하면 댓글과 답글을 볼 수 있어요.</KidCard> : (
              <KidCard className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[#fff3e6] px-3 py-1 text-xs font-bold">{CATEGORIES.find((item) => item.id === selected.category)?.label} · {STATUSES.find((item) => item.id === selected.status)?.label}</span>{selected.is_author && <div className="flex gap-2"><button type="button" className="text-sm underline" onClick={() => { setDraftTitle(selected.title); setDraftBody(selected.body); setDraftCategory(selected.category); setDraftVisibility(selected.visibility); setEditing(true); setShowComposer(true); }}>수정</button><button type="button" className="text-sm text-red-600 underline" onClick={() => void adminAction(async () => { await deleteBoardPost(selected.id); setSelected(null); setPosts((items) => items.filter((item) => item.id !== selected.id)); })}>삭제</button></div>}</div>
                <h2 className="text-xl font-extrabold">{selected.title}</h2><p className="whitespace-pre-wrap text-sm leading-7">{selected.body}</p><p className="text-xs text-muted">{selected.author_name} · {dateOf(selected.created_at)}{selected.visibility === "private" ? " · 비공개" : ""}</p>
                {session.role === "admin" && <div className="grid gap-2 rounded-2xl bg-[#f7f2ea] p-3">
                  <label className="grid gap-1 text-sm font-bold">상태<select className={fieldClass} value={selected.status} onChange={(event) => void adminAction(async () => { const updated = await setBoardStatus(selected.id, event.target.value as BoardStatus); setSelected(updated); })}>{STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  <div className="flex flex-wrap gap-2">
                    <button className="min-h-10 rounded-full bg-white px-3 text-sm font-bold" onClick={() => void adminAction(async () => { const updated = await setBoardPostHidden(selected.id, !selected.hidden); setSelected(updated); })}>{selected.hidden ? "게시글 복원" : "게시글 숨기기"}</button>
                    <button className="min-h-10 rounded-full bg-[#fde68a] px-3 text-sm font-bold text-[#92400e]" onClick={() => void adminAction(async () => { const updated = await pinBoardPost(selected.id, !selected.pinned); setSelected(updated); setPosts((prev) => prev.map((p) => p.id === updated.id ? updated : p)); })}>{selected.pinned ? "📌 고정 해제" : "📌 고정하기"}</button>
                    {selected.author_id && <button className="min-h-10 rounded-full bg-white px-3 text-sm font-bold" onClick={() => void adminAction(() => restrictBoardUser(selected.author_id!, true))}>작성 제한</button>}
                  </div>
                  <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); void adminAction(async () => { await sendOfficialBoardAnswer(selected.id, officialDraft); setOfficialDraft(""); setDraftNotice(""); }); }}>
                    <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold">운영팀 공식 답변</span><button type="button" className="min-h-9 rounded-full bg-white px-3 text-xs font-bold" disabled={busy} onClick={() => void generateOfficialDraft()}>Gemini 초안 생성</button></div>
                    {draftNotice && <p className="text-xs text-muted">{draftNotice}</p>}
                    <textarea className={fieldClass} value={officialDraft} onChange={(event) => setOfficialDraft(event.target.value)} placeholder="운영팀 공식 답변" required />
                    <button className={buttonClass} disabled={busy}>공식 답변 등록</button>
                  </form>
                </div>}
                <div className="grid gap-2 border-t border-[#eee5db] pt-3">
                  <h3 className="font-extrabold">댓글 · 답글</h3>
                  {comments.map((comment) => <div key={comment.id} className={`grid gap-2 rounded-2xl p-3 ${comment.official ? "bg-[#E9E9E9] text-[#555555]" : "bg-[#fffaf4]"}`} style={{ marginLeft: comment.parent_id ? 20 : 0 }}>
                    <div className="flex items-center gap-2">
                      {comment.official && <span className="grid h-8 w-8 place-items-center rounded-full bg-[#E9E9E9] font-extrabold text-[#555555]">J</span>}
                      <b className="text-sm">{comment.official ? "제주 라이브랩 운영팀" : comment.author_name}</b>
                      {session.role === "admin" && <button type="button" className="ml-auto text-xs underline" onClick={() => void adminAction(async () => { await setBoardCommentHidden(selected.id, comment.id, !comment.hidden); })}>{comment.hidden ? "복원" : "숨기기"}</button>}
                    </div>
                    <p className="whitespace-pre-wrap text-sm">{comment.body}</p>
                    {!comment.official && <button type="button" className="justify-self-start text-xs underline" onClick={() => setReplyTo(comment.id)}>답글</button>}
                  </div>)}
                  {replyTo && <p className="text-xs text-muted">댓글에 답글을 씁니다. <button className="underline" onClick={() => setReplyTo("")}>취소</button></p>}
                  <form className="grid gap-2" onSubmit={(event) => void submitComment(event)}><textarea className={fieldClass} value={commentBody} onChange={(event) => setCommentBody(event.target.value)} placeholder="댓글을 적어 주세요" required /><button className={buttonClass} disabled={busy}>댓글 등록</button></form>
                </div>
              </KidCard>
            )}
          </section>
        </div>
      )}
      <Link href="/adult" className="text-sm font-bold text-muted underline">어른 메뉴로 돌아가기</Link>
    </KidPage>
  );
}

function PostForm(props: {
  draftTitle: string; setDraftTitle: (value: string) => void; draftBody: string; setDraftBody: (value: string) => void;
  draftCategory: BoardCategory; setDraftCategory: (value: BoardCategory) => void; draftVisibility: BoardVisibility;
  setDraftVisibility: (value: BoardVisibility) => void; savePost: (event: FormEvent) => void; busy: boolean;
}) {
  return <form className="grid gap-2 rounded-2xl bg-[#fffaf4] p-3" onSubmit={props.savePost}>
    <p className="text-xs text-muted">전화번호 · 이메일 같은 개인정보는 적지 마세요.</p>
    <input className={fieldClass} value={props.draftTitle} onChange={(event) => props.setDraftTitle(event.target.value)} placeholder="제목" maxLength={100} required />
    <textarea className={fieldClass} value={props.draftBody} onChange={(event) => props.setDraftBody(event.target.value)} placeholder="내용" maxLength={3000} rows={4} required />
    <div className="grid gap-2 sm:grid-cols-2">
      <select className={fieldClass} value={props.draftCategory} onChange={(event) => props.setDraftCategory(event.target.value as BoardCategory)}>{CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <select className={fieldClass} value={props.draftVisibility} onChange={(event) => props.setDraftVisibility(event.target.value as BoardVisibility)}><option value="public">공개</option><option value="private">비공개</option></select>
    </div>
    <button className={buttonClass} disabled={props.busy}>{props.busy ? "저장 중…" : "게시글 등록"}</button>
  </form>;
}
