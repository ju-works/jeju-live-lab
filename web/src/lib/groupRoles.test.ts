import { describe, expect, it } from "vitest";
import { rolesFor, ROLES } from "@/components/GroupRoles";

describe("모둠 역할 카드", () => {
  it("4명: 한 사람에 하나, 돌리면 한 칸씩", () => {
    expect(rolesFor(4, 0)).toEqual([["observer"], ["recorder"], ["asker"], ["speaker"]]);
    expect(rolesFor(4, 1)).toEqual([["speaker"], ["observer"], ["recorder"], ["asker"]]);
  });
  it("2 · 3명도 역할 네 개를 모두 나눠요", () => {
    for (const n of [2, 3]) for (const t of [0, 1, 2, 5]) expect(rolesFor(n, t).flat().sort()).toEqual([...ROLES].sort());
    expect(rolesFor(2, 0).map((r) => r.length)).toEqual([2, 2]);
  });
});
