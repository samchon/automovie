import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { staggerRecover } from "./staggerRecover";

/*
 * The feet's contact windows of a stagger: each foot is planted on the ground
 * from the action's start, or from its last landing, until its next recovery
 * step starts, and from its last landing to the end.
 * Parameter recovery: The recovery, whose steps name each swing's foot, start and
 * landing in seconds since the push.
 * Parameter duration: The action's duration, seconds.
 * Returns: The plant windows, as shares of the duration, the left foot's first.
 */
export function staggerContacts(
  recovery: staggerRecover.IRecovery,
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  const windows: Record<"left" | "right", IAutoMovieMotionHumanContactWindow[]> =
    { left: [], right: [] };
  const planted: Record<"left" | "right", number> = { left: 0, right: 0 };
  for (const step of recovery.steps) {
    if (step.start > planted[step.side])
      windows[step.side].push({
        part: `${step.side}Foot`,
        kind: "plant",
        from: planted[step.side] / duration,
        to: step.start / duration,
        support: { kind: "ground" },
      });
    planted[step.side] = step.land;
  }
  windows.left.push({
    part: "leftFoot",
    kind: "plant",
    from: Math.min(1, planted.left / duration),
    to: 1,
    support: { kind: "ground" },
  });
  windows.right.push({
    part: "rightFoot",
    kind: "plant",
    from: Math.min(1, planted.right / duration),
    to: 1,
    support: { kind: "ground" },
  });
  return [...windows.left, ...windows.right];
}
