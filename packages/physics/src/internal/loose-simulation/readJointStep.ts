import type { IJointDrive } from "./IJointDrive";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { listTied } from "./listTied";
import { readDrive } from "./readDrive";
import { readPose } from "./readPose";

/**
 * Read what the joints of a step meet in each of its rounds alike.
 *
 * @param old Value that each coordinate would have if it came to rest at once.
 * @param second Second at the end of the step.
 * @param locked The coordinates that keep their value.
 */
export function readJointStep(
  { poses, drives }: Pick<ILooseCase, "poses" | "drives">,
  { ties }: Pick<ILooseState, "ties">,
  old: Float64Array,
  second: number,
  locked: ReadonlySet<number>,
): IJointStep {
  const held: ReadonlySet<number> = new Set([...locked, ...poses.flatMap((pose, number) => listTied(pose, ties[number]))]);
  return {
    before: poses.map((pose) => readPose(pose, old, second)),
    asks: drives.map((drive) => (held.has(drive.number) ? null : readDrive(drive, second))),
  };
}

/** What the end of a step tells of its joints, whatever its rounds find. */
interface IJointStep {
  /** All coordinates of each body that would come to rest at once. */
  readonly before: readonly Float64Array[];

  /** What each drive asks, or `null` where it does not act or something else holds its coordinate. */
  readonly asks: readonly (IJointDrive | null)[];
}
