/** Identify the paths an installer may replace on a later run. */
export function isScaffoldInstruction(relative: string): boolean {
  return relative === "AGENTS.md" || relative.startsWith(".agents/");
}
