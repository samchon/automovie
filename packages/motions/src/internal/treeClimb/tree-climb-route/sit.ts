import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { ITree as ITreeLimbsTree } from "../tree-limbs/ITree";
import type { IStance as ITreeClimbRouteStance } from "./IStance";
import type { IBranch as ITreeLimbsBranch } from "../tree-limbs/IBranch";
import type { IHold as ITreeClimbRouteHold } from "./IHold";
import { ASTRIDE as TREE_CLIMB_ROUTE_FORMS_ASTRIDE } from "../tree-climb-route-forms/ASTRIDE";

/**
 * Sit astride a branch from standing on it: the hands keep their holds above
 * while the feet leave the branch, the body hanging from them, then the seat
 * comes down onto the branch's seat with the legs either side.
 * Parameter tree: The tree.
 * Parameter standing: The stance stood in on the branch.
 * Parameter index: The branch.
 * Returns: The hang and the astride stance.
 */
export function sit(
  tree: ITreeLimbsTree,
  standing: ITreeClimbRouteStance,
  index: number,
): ITreeClimbRouteStance[] {
  const branch: ITreeLimbsBranch = tree.branches[index]!;
  const seatOut: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(branch.seat, branch.root),
    branch.direction,
  );
  const hands: ITreeClimbRouteHold[] = standing.holds.filter(
    (hold: ITreeClimbRouteHold): boolean => hold.kind === "grip",
  );
  return [
    { holds: hands, event: "lift", prefer: TREE_CLIMB_ROUTE_FORMS_ASTRIDE },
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
      prefer: TREE_CLIMB_ROUTE_FORMS_ASTRIDE,
    },
  ];
}
