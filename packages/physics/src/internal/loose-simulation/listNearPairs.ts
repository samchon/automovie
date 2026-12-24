import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseNear } from "./ILooseNear";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { boundLooseLinks } from "./boundLooseLinks";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { readMeets } from "./readMeets";
import { readPairs } from "./readPairs";
import { readSpeed } from "./readSpeed";

/** Share by which the boxes are wider than they have to be, so that no rounding leaves a pair out. */
const WIDER: number = 1 / 1_048_576;

/**
 * List the pairs that can meet within a step, with their distance at its begin.
 *
 * Nothing goes farther in a step than twice its present speed against the solid, plus what
 * the weight gives. A step that goes farther is seen by its way and done anew. A tree of boxes
 * around the solids leaves out what is surely farther before any distance is read.
 *
 * @param frames The link of each solid at the begin of the step.
 */
export function listNearPairs(
  one: ILooseCase,
  { pairs, meets }: Pick<ILooseSpan, "pairs" | "meets">,
  { places, speeds, rigids: states, spots }: ILooseState,
  frames: readonly Float64Array[],
  second: number,
  length: number,
): INears {
  const { rigids, solids, links, distance, props: { gravity } } = one;
  let fast: number = 0;
  for (const [solid, frame] of frames.entries()) {
    for (let point: number = 0; 3 * point < places.length; ++point) {
      const [u, v, w] = readSpeed(
        frame,
        places.subarray(3 * point, 3 * point + 3),
      );
      fast =
        Math.max(fast, Math.sqrt((speeds[3 * point] - u) ** 2 + (speeds[3 * point + 1] - v) ** 2 + (speeds[3 * point + 2] - w) ** 2));
    }
    for (const [number, { reach }] of rigids.entries()) {
      if (solids[solid].rigid === number) continue;
      const state: Float64Array = states.subarray(
        STATE * number,
        STATE * (number + 1),
      );
      const [u, v, w] = readSpeed(frame, state);
      const turning: number = Math.sqrt(
        (state[10] - frame[15]) ** 2 + (state[11] - frame[16]) ** 2 + (state[12] - frame[17]) ** 2,
      );
      fast =
        Math.max(fast, Math.sqrt((state[7] - u) ** 2 + (state[8] - v) ** 2 + (state[9] - w) ** 2) + reach * turning);
    }
    // A solid that moves inside its body has a speed of its own.
    for (const [number, { rigid }] of solids.entries()) {
      if (
        rigid < 0 ||
        rigid === solids[solid].rigid ||
        rigids[rigid].shape.firm
      )
        continue;
      const own: Float64Array = frames[number];
      const [x, y, z, radius] = links!.balls.subarray(
        4 * number,
        4 * number + 4,
      );
      const middle: readonly number[] = readPoint(own, 0, { x, y, z });
      const [to, by]: readonly (readonly number[])[] = [
        readSpeed(own, middle),
        readSpeed(frame, middle),
      ];
      const turning: number = Math.sqrt(
        (own[15] - frame[15]) ** 2 + (own[16] - frame[16]) ** 2 + (own[17] - frame[17]) ** 2,
      );
      fast =
        Math.max(fast, Math.sqrt((to[0] - by[0]) ** 2 + (to[1] - by[1]) ** 2 + (to[2] - by[2]) ** 2) + radius * turning);
    }
  }
  const near: number = 2 * length * fast +
    length * length * Math.sqrt(gravity.x ** 2 + gravity.y ** 2 + gravity.z ** 2) +
    distance;
  if (pairs.length + meets.length === 0) return { pairs: [], meets: [], near };
  const boxes: Float64Array = boundLooseLinks(one, places, states, second);
  const wide: Float64Array = boxes.map(
    (value, k) => value + (k % 6 < 3 ? -1 : 1) * near * (1 + WIDER),
  );
  const around: Float64Array = boxes.subarray(0, 6 * solids.length);
  const tree: IBoxTree = buildBoxTree(around);
  const found: Map<number, ReadonlySet<number>> = new Map();
  /** Whether a box is near that of a solid. All solids near one box are looked up once. */
  function isNear(box: number, solid: number): boolean {
    const own: ReadonlySet<number> = found.get(box) ??
      new Set(findBoxes(tree, around, wide, box));
    found.set(box, own);
    return own.has(solid);
  }
  const close: readonly ILoosePair[] = pairs.filter(({ item, solid }) =>
    isNear(solids.length + item, solid),
  );
  const read = readPairs(one, close, places, states, second, near);
  return {
    pairs: close.flatMap((pair, index) => (read[index].distance < near
      ? [{ pair, gap: read[index].distance }]
      : [])),
    meets: readMeets(
      one,
      meets.filter(({ a, b }) => isNear(a, b)),
      places,
      states,
      second,
      spots,
      near,
    ),
    near,
  };
}

/** What may meet in a step. */
interface INears {
  /** Points and pieces of cords with their distance to a solid at the begin. */
  readonly pairs: readonly { readonly pair: ILoosePair; readonly gap: number }[];

  /** Solids of rigid bodies with others. */
  readonly meets: readonly ILooseNear[];

  /** Metres within which they were looked for. */
  readonly near: number;
}
