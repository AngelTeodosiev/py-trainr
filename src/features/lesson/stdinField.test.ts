import { describe, expect, it } from "vitest";
import { callsInput } from "./stdinField";

describe("callsInput", () => {
  it("finds calls to input()", () => {
    expect(callsInput('name = input("Name? ")')).toBe(true);
    expect(callsInput("x = int(input ())")).toBe(true);
    expect(callsInput('print("hi")')).toBe(false);
    expect(callsInput("user_input = 3")).toBe(false);
    expect(callsInput("my_input(1)")).toBe(false);
  });
});
