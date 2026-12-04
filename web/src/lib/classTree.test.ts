import { describe, expect, it } from "vitest";
import { treeStage } from "@/components/ClassTree";

describe("학급 귤 나무 단계", () => {
  it("귤 수에 따라 자라요", () => {
    expect(treeStage(0).stage.name).toBe("씨앗");
    expect(treeStage(9).left).toBe(1);
    expect(treeStage(10).stage.name).toBe("새싹");
    expect(treeStage(100).stage.name).toBe("귤 열린 나무");
    expect(treeStage(149).next?.at).toBe(150);
    expect(treeStage(150).next).toBeNull();
    expect(treeStage(999).stage.name).toBe("다 자란 귤 나무");
  });
});
