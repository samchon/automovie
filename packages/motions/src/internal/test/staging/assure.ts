/** Stops with a message where a condition does not hold. It needs no module of a platform, so a case runs in a browser too. */
export function assure(condition: unknown, message: string | (() => string)): asserts condition {
  if (!condition) throw new Error(typeof message === "function" ? message() : message);
}
