// Types for frenchTypography.mjs (plain JS so validate.mjs runs in Node without a build step).

/** Messages for each OQLF rule the prose of this text breaks. */
export function typographyIssues(text: string): string[];

/** The text with every rule applied to its prose; code and placeholders stay as they are. */
export function fixTypography(text: string): string;

/** Every string in a French content file, with its JSON path; `example.code` is skipped. */
export function frenchStrings(json: unknown, path?: string): [string, string][];
