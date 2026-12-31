import assert from "node:assert/strict";
import { SyntaxKind, createScanner } from "typescript/ast";

/**
 * Resolve all probes against the same token positions, before adding any
 * counters. Text in comments and string literals cannot stand in for a call.
 */
export function markSites(source: string) {
  const tokens: string[] = [];
  const offsets: number[] = [];
  const positions = new Map<string, number[]>();
  const imports = new Set<string>();
  const edits: { start: number; end: number; text: string }[] = [];
  const scanner = createScanner(true, undefined, source);
  const templates: number[] = [];
  let depth = 0;
  for (;;) {
    let kind = scanner.scan();
    if (kind === SyntaxKind.EndOfFile) break;
    if (kind === SyntaxKind.OpenBraceToken) ++depth;
    if (kind === SyntaxKind.CloseBraceToken) {
      if (templates.at(-1) === depth) {
        kind = scanner.reScanTemplateToken(false);
        if (kind === SyntaxKind.TemplateTail) templates.pop();
      } else --depth;
    }
    if (kind === SyntaxKind.TemplateHead) templates.push(depth);
    const text = scanner.getTokenText();
    if (kind === SyntaxKind.StringLiteral && tokens.at(-1) === "from") imports.add(scanner.getTokenValue());
    let list = positions.get(text);
    if (!list) {
      list = [];
      positions.set(text, list);
    }
    list.push(tokens.length);
    tokens.push(text);
    offsets.push(scanner.getTokenStart());
  }

  function find(site: string) {
    const pattern = createScanner(true, undefined, site);
    const words: string[] = [];
    while (pattern.scan() !== SyntaxKind.EndOfFile) words.push(pattern.getTokenText());
    assert(words.length);
    return (positions.get(words[0]!) ?? [])
      .filter((index) => words.every((word, i) => tokens[index + i] === word))
      .map((index) => {
        const last = index + words.length - 1;
        return {
          start: offsets[index]!,
          end: offsets[last]! + tokens[last]!.length,
          prior: tokens[index - 1],
        };
      });
  }

  function replace(site: string, text: string, message: string, expected = 1): number {
    const matches = find(site);
    assert.equal(matches.length, expected, message);
    for (const { start, end } of matches) edits.push({ start, end, text });
    return matches[0]!.start;
  }

  function finish(): string {
    let at = 0;
    let output = "";
    for (const { start, end, text } of edits.sort((a, b) => a.start - b.start)) {
      assert(at <= start, "Overlapping operation counters");
      output += source.slice(at, start) + text;
      at = end;
    }
    return output + source.slice(at);
  }
  return { imports, find, has: (site: string) => find(site).length > 0, replace, finish };
}
