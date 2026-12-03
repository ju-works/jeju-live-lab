import { describe, expect, it } from "vitest";
import { resolveApiUrl } from "./api";

describe("서버 주소", () => {
  it("PC 브라우저(localhost)는 그대로", () => {
    expect(resolveApiUrl("http://localhost:8100", "localhost")).toBe("http://localhost:8100");
    expect(resolveApiUrl("http://localhost:8100/")).toBe("http://localhost:8100");
  });
  it("앱 · 에뮬레이터(10.0.2.2)에서 연 화면은 그 주소의 서버로", () => {
    expect(resolveApiUrl("http://localhost:8100", "10.0.2.2")).toBe("http://10.0.2.2:8100");
    expect(resolveApiUrl("http://127.0.0.1:8100", "192.168.0.5")).toBe("http://192.168.0.5:8100");
  });
  it("배포 서버 주소는 바꾸지 않아요", () => {
    expect(resolveApiUrl("https://api.example.org", "jeju-live-lab.vercel.app")).toBe("https://api.example.org");
  });
});
