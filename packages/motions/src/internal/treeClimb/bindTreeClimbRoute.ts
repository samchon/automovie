import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { BEAT } from "./tree-climb-route-forms/BEAT";
import type { IHold } from "./tree-climb-route/IHold";
import type { IRoute } from "./tree-climb-route/IRoute";
import type { IStance as ITreeClimbRouteStance } from "./tree-climb-route/IStance";
import type { IBranch } from "./tree-limbs/IBranch";
import type { ITree } from "./tree-limbs/ITree";
import { limit } from "./tree-limbs/limit";
import { refusal } from "./tree-limbs/refusal";
import type { ITreeClimbRouteBody } from "./bind-tree-climb-route/ITreeClimbRouteBody";

/** Check the ordered branch loads and bind each timed stance to its placements. */
export function bindTreeClimbRoute(
  body: ITreeClimbRouteBody,
  tree: ITree,
  stances: readonly ITreeClimbRouteStance[],
): IRoute {
  const weight: number = body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const staged: IHold[] = [];
  const out: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (const { holds, event, prefer } of stances) {
    const share: number = weight / Math.max(1, holds.length);
    for (const hold of holds) {
      if (hold.branch === undefined) continue;
      const branch: IBranch = tree.branches[hold.branch.index]!;
      const bound: number = limit(branch, hold.branch.out);
      if (share > bound)
        throw refusal(
          "branch",
          hold.branch.index,
          `branch ${hold.branch.index} bears ${bound.toFixed(0)} N ${hold.branch.out.toFixed(2)} m out, but the ${hold.part} loads it with ${share.toFixed(0)} N`,
        );
    }
    out.push({
      contacts: holds.map(
        (hold: IHold): IAutoMovieMotionHumanSupport.IContact => ({
          part: hold.part,
          kind: hold.kind,
          target: { kind: "prop", subject: tree.subject, point: hold.key },
        }),
      ),
      duration: BEAT,
      event,
      ...(prefer === undefined ? {} : { prefer }),
    });
    staged.push(...holds);
  }
  return { stances: out, staged };
}
