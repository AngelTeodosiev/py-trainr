import { describe, expect, it } from "vitest";
import { hrefFor, parseHash } from "./router";

describe("hash router", () => {
  it("parses home, lesson, scratchpad", () => {
    expect(parseHash("")).toEqual({ name: "home" });
    expect(parseHash("#/")).toEqual({ name: "home" });
    expect(parseHash("#/scratchpad")).toEqual({ name: "scratchpad" });
    expect(parseHash("#/settings")).toEqual({ name: "settings" });
    expect(hrefFor({ name: "settings" })).toBe("#/settings");
    expect(parseHash("#/lesson/01-first-steps/01-hello")).toEqual({
      name: "lesson",
      id: "01-first-steps/01-hello",
    });
    expect(parseHash("#/lesson/fixtures/class-counter")).toEqual({
      name: "lesson",
      id: "fixtures/class-counter",
    });
  });

  it("rejects malformed routes", () => {
    expect(parseHash("#/lesson/../x").name).toBe("notFound");
    expect(parseHash("#/lesson/only-one").name).toBe("notFound");
    expect(parseHash("#/nope").name).toBe("notFound");
  });

  it("round-trips hrefs", () => {
    const route = { name: "lesson", id: "02-variables/03-types" } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
    expect(hrefFor({ name: "home" })).toBe("#/");
  });
});
