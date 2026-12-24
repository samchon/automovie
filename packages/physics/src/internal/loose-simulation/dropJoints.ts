import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { listMeets } from "./listMeets";
import { loseJoints } from "./loseJoints";

/**
 * Let links come off their joints at a second, whatever parted them.
 *
 * Each keeps place, attitude and speeds, because it was a body with six
 * freedoms before. Its solids overlapped those of its carrier by design, so
 * both sides push each other only after they were apart.
 *
 * @param dropped Numbers of the joints. One that is off already changes
 *   nothing.
 */
export function dropJoints(
  one: ILooseCase,
  state: ILooseState,
  dropped: readonly number[],
  second: number,
): { readonly one: ILooseCase; readonly state: ILooseState } {
  const lost: ReadonlyMap<number, readonly number[]> = new Map(
    dropped.flatMap((joint) => {
      const { first, freedoms, off } = one.joints[joint];
      return off === null
        ? [[joint, [...state.turns.subarray(first, first + freedoms.length)]]]
        : [];
    }),
  );
  if (lost.size === 0) return { one, state };
  const next: ILooseCase = loseJoints(one, lost, second);
  function keysOf(from: ILooseCase): readonly number[] {
    return listMeets(from, second).map(
      ({ a, b }) => a * one.solids.length + b,
    );
  }
  const before: ReadonlySet<number> = new Set(keysOf(one));
  return {
    one: next,
    state: {
      ...state,
      loosed: new Set([
        ...state.loosed,
        ...keysOf(next).filter((key) => !before.has(key)),
      ]),
      step: 0,
    },
  };
}
