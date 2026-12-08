// WCAG 2.1 contrast ratio between two sRGB colors (https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio).

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance of a #rrggbb color. */
export function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Not a #rrggbb color: ${hex}`);
  const n = parseInt(match[1] as string, 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The custom properties declared in each block of a CSS file, by selector. */
export function customProperties(css: string): Map<string, Record<string, string>> {
  const blocks = new Map<string, Record<string, string>>();
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (match[1] as string).trim().replace(/\s+/g, " ");
    const values: Record<string, string> = {};
    for (const decl of (match[2] as string).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      values[decl[1] as string] = (decl[2] as string).trim();
    }
    blocks.set(selector, { ...blocks.get(selector), ...values });
  }
  return blocks;
}
