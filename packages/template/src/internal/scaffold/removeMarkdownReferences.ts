/** Remove one-line authored `@reference` comments outside Markdown fences. */
export function removeMarkdownReferences(markdown: string): string {
  const protectedLines: string[] = [];
  let fence: IFence | null = null;
  let protectedMarkdown: string = "";
  for (const line of markdown.split(/(?<=\n)/u)) {
    const content: string = lineContent(line);
    if (fence !== null) {
      if (REFERENCE_LINE.test(content)) {
        protectedMarkdown += referenceToken(protectedLines.length);
        protectedLines.push(line);
      } else protectedMarkdown += line;
      if (closesFence(content, fence)) fence = null;
      continue;
    }
    const opened: IFence | null = opensFence(content);
    if (opened !== null) {
      fence = opened;
      protectedMarkdown += line;
    } else protectedMarkdown += line;
  }
  const stripped: string = protectedMarkdown.replace(
    /(?<=^|\n)(\r?\n)?<!-- @reference (?:(?!-->)[^\r\n])+ -->[ \t]*(?:\r?\n|$)(\r?\n)?/gu,
    (_: string, before?: string, after?: string): string =>
      before ?? after ?? "",
  );
  let restored: string = stripped;
  protectedLines.forEach((line: string, index: number): void => {
    restored = restored.replace(referenceToken(index), line);
  });
  return restored;
}

/** An open code fence: its marker character and run length. */
interface IFence {
  character: "`" | "~";
  length: number;
}

/** One whole `@reference` comment line. */
const REFERENCE_LINE: RegExp =
  /^<!-- @reference (?:(?!-->)[^\r\n])+ -->[ \t]*$/u;

/** Read the fence a line opens, or `null`. */
function opensFence(line: string): IFence | null {
  const match: RegExpExecArray | null =
    /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line);
  if (match === null) return null;
  const run: string = match[1]!;
  const character: "`" | "~" = run[0] as "`" | "~";
  if (character === "`" && match[2]!.includes("`")) return null;
  return { character, length: run.length };
}

/** Whether a line closes the open fence. */
function closesFence(line: string, fence: IFence): boolean {
  const match: RegExpExecArray | null =
    /^ {0,3}(`+|~+)[ \t]*$/u.exec(line);
  return (
    match !== null &&
    match[1]![0] === fence.character &&
    match[1]!.length >= fence.length
  );
}

/** A placeholder no Markdown line contains, numbered by its protected line. */
function referenceToken(index: number): string {
  return `\u0000REFERENCE_${index}\u0000`;
}

/** Strip the line terminator. */
function lineContent(line: string): string {
  return line.replace(/(?:\r\n|\r|\n)$/u, "");
}
