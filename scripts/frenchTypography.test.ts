import { describe, expect, it } from "vitest";
import { fixTypography, frenchStrings, typographyIssues } from "./frenchTypography.mjs";

const NBSP = String.fromCharCode(0xa0);

describe("French typography (OQLF)", () => {
  it("accepts correct text", () => {
    expect(
      typographyIssues(`Affiche${NBSP}: «${NBSP}oui${NBSP}». Tu bloques? Oui; voilà!`),
    ).toEqual([]);
  });

  it("finds a normal space or no space before a colon", () => {
    expect(typographyIssues("Affiche : le texte")).toHaveLength(1);
    expect(typographyIssues("Affiche: le texte")).toHaveLength(1);
  });

  it("finds a space before ; ? !", () => {
    expect(typographyIssues("Tu bloques ?")).toHaveLength(1);
    expect(typographyIssues(`Oui${NBSP}!`)).toHaveLength(1);
    expect(typographyIssues("un ; deux")).toHaveLength(1);
  });

  it("finds « » without non-breaking spaces", () => {
    expect(typographyIssues("« oui »")).toHaveLength(1);
    expect(typographyIssues("«oui»")).toHaveLength(1);
  });

  it("leaves code, code blocks and placeholders alone", () => {
    const text =
      "Écris `print(\"Hello, World!\")` et `x : int`.\n\n```\nprint('a ?')\n```\n{{a, number(x: 1; y: 2)}}";
    expect(typographyIssues(text)).toEqual([]);
    expect(fixTypography(text)).toBe(text);
  });

  it("fixes prose", () => {
    expect(fixTypography("Affiche : « oui » ? Non ; `a : b` !")).toBe(
      `Affiche${NBSP}: «${NBSP}oui${NBSP}»? Non; \`a : b\`!`,
    );
  });

  it("skips example code in lesson texts", () => {
    const fields = frenchStrings({ title: "T", example: { code: "x : 1", explanation: "E" } });
    expect(fields.map(([path]) => path)).toEqual(["title", "example.explanation"]);
  });
});
