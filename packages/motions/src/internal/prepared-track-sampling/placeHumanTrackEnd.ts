/**
 * A placed track that reaches the action's end holds its final value, even if
 * its authored interval collapses to that second.
 */
export function placeHumanTrackEnd(end: number, actionEnd: number): number {
  return end >= actionEnd - 1e-9 ? Infinity : end;
}
