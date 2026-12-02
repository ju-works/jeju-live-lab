import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@/data/jeju";
import { MISSIONS } from "@/data/missions";
import { bump, chapterLesson, clock, missionLesson, predictStep } from "@/lib/lesson";
import type { JejuNow } from "@/lib/now";
import demo from "../../public/demo/now.json";

const DATA = demo as unknown as JejuNow;

describe("큰 화면 수업 모드", () => {
  it("미션: 질문 → 투표 → 확인 → 공개 → 이름 → 미래 순서", () => {
    for (const m of MISSIONS) {
      const kinds = missionLesson(m, DATA, 30).map((s) => s.kind);
      expect(kinds[0]).toBe("question");
      expect(["vote", "talk"]).toContain(kinds[1]);
      expect(kinds.slice(2)).toEqual(["check", "reveal", "name", "future"]);
    }
  });
  it("미션 공개 칸은 실제 값, 값이 없으면 지어내지 않음", () => {
    const m = MISSIONS.find((x) => x.answerFrom === "windSpeed")!;
    const withData = missionLesson(m, DATA, 30).find((s) => s.kind === "reveal");
    expect(withData && withData.kind === "reveal" && withData.value).toContain("초속 1m");
    const without = missionLesson(m, null, null).find((s) => s.kind === "reveal");
    expect(without && without.kind === "reveal" && without.value).toBeNull();
  });
  it("교과서 장: 이야기는 고른 나이 것, 실제 값이 없으면 공개 단계를 빼요", () => {
    for (const c of CHAPTERS) {
      const steps = chapterLesson(c, DATA, 30, "k");
      const story = steps.find((s) => s.kind === "story");
      expect(story && story.kind === "story" && story.text).toBe(c.story.k);
      expect(steps[0].kind).toBe("question");
      expect(steps[steps.length - 1].kind).toBe("future");
      expect(chapterLesson(c, null, null, "g5").some((s) => s.kind === "reveal")).toBe(false);
    }
  });
  it("예측 보기는 질문에서 만들어요", () => {
    const ab = predictStep("1시간 뒤 제주시 바람은 지금보다 셀까, 약할까?");
    expect(ab.kind === "vote" && ab.options).toEqual(["① 셀까", "② 약할까", "🤷 잘 모르겠어요"]);
    const same = predictStep("오늘 바람은 바다 쪽에서 올까, 한라산 쪽에서 올까?");
    expect(same.kind === "vote" && same.options.slice(0, 2)).toEqual(["① 바다 쪽에서 올까", "② 한라산 쪽에서 올까"]);
    const three = predictStep("오늘 달은 동그랄까, 반쪽일까, 손톱 모양일까?");
    expect(three.kind === "vote" && three.options.slice(0, 3)).toEqual(["① 동그랄까", "② 반쪽일까", "③ 손톱 모양일까"]);
    expect(predictStep("지금 우주 집은 제주에서 몇 km 떨어져 있을까?").kind).toBe("talk");
    const yn = predictStep("지금 제주 하늘 위에 있을까?");
    expect(yn.kind === "vote" && yn.options[0]).toContain("그럴 것 같아요");
  });

  it("투표 수는 0 아래로 내려가지 않아요", () => {
    expect(bump([0, 2, 1], 1, 1)).toEqual([0, 3, 1]);
    expect(bump([0, 2, 1], 0, -1)).toEqual([0, 2, 1]);
  });
  it("타이머 글자", () => {
    expect(clock(65)).toBe("1:05");
    expect(clock(-3)).toBe("0:00");
  });
});
