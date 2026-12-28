/** The three callers above a counted function, nearest first. A marked source carries this function's own text. */
export function callersOf(stack: string | undefined): string {
  // The first line holds the message and the second one the counted function itself.
  return (stack ?? "").split("\n").slice(2, 5)
    .map((line) => /^\s*at (?:async |new )?([^\s(]+) \(/u.exec(line)?.[1] ?? "anonymous")
    .join(" < ");
}
