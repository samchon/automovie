/**
 * Remove one-line authored `@reference` comments outside Markdown fences,
 * without changing fenced Markdown samples.
 *
 * Follow CommonMark 0.31.2 §§2.1 and 4.5 for line endings and code fences.
 * Keep each original line ending. A note between blank lines keeps the first
 * blank line, including its spaces and tabs.
 */
export function removeMarkdownReferences(markdown: string): string {
  const kept: string[] = [];
  const blank: RegExp = /^[ \t]*$/u;
  let fence: string | null = null;
  let previousBlank: boolean = false;
  let dropBlank: boolean = false;
  for (const line of markdown.split(/(?<=\n)|(?<=\r)(?!\n)/u)) {
    const content: string = line.replace(/(?:\r\n?|\n)$/u, "");
    const marker: RegExpExecArray | null =
      /^ {0,3}(`{3,}|~{3,})([^\r\n]*)$/u.exec(content);
    if (fence !== null) {
      if (
        marker !== null &&
        marker[1]!.startsWith(fence) &&
        blank.test(marker[2]!)
      )
        fence = null;
      kept.push(line);
      continue;
    }
    if (/^<!-- @reference (?:(?!-->)[^\r\n])+ -->[ \t]*$/u.test(content)) {
      dropBlank = previousBlank;
      continue;
    }
    previousBlank = blank.test(content);
    if (!(dropBlank && previousBlank)) kept.push(line);
    dropBlank = false;
    if (marker !== null && (marker[1]![0] === "~" || !marker[2]!.includes("`")))
      fence = marker[1]!;
  }
  return kept.join("");
}
