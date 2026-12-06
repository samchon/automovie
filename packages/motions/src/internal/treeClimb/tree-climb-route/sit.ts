import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { ITree } from "../tree-limbs/ITree";
import type { IStance } from "./IStance";
import type { IBranch } from "../tree-limbs/IBranch";
import type { IHold } from "./IHold";
import { ASTRIDE } from "../tree-climb-route-forms/ASTRIDE";

/**
 * Sit astride a branch from standing on it.
 *
 * The hands keep their holds above while the feet leave the branch, the body
 * hanging from them, then the seat comes down onto the branch's seat with the
 * legs either side.
 *
 * @param tree The tree.
 * @param standing The stance stood in on the branch.
 * @param index The branch.
 * @returns The hang and the astride stance.
 */
export function sit(
  tree: ITree,
  standing: IStance,
  index: number,
): IStance[] {
  const branch: IBranch = tree.branches[index]!;
  const seatOut: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(branch.seat, branch.root),
    branch.direction,
  );
  const hands: IHold[] = standing.holds.filter(
    (hold: IHold): boolean => hold.kind === "grip",
  );
  return [
    { holds: hands, event: "lift", prefer: ASTRIDE },
    {
      holds: [
        {
          part: "seat",
          kind: "bear",
          key: `seat${index}`,
          point: branch.seat,
          normal: { x: 0, y: 1, z: 0 },
          branch: { index, out: seatOut },
        },
        ...hands,
      ],
      event: "astride",
      prefer: ASTRIDE,
    },
  ];
}
