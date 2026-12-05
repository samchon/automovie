import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";
import type { ITree as ITreeLimbsTree } from "./tree-limbs/ITree";
import type { IStance as ITreeClimbRouteStance } from "./tree-climb-route/IStance";
import type { IRoute as ITreeClimbRouteRoute } from "./tree-climb-route/IRoute";
import type { IHold as ITreeClimbRouteHold } from "./tree-climb-route/IHold";
import type { IBranch as ITreeLimbsBranch } from "./tree-limbs/IBranch";
import { limit as treeLimbsLimit } from "./tree-limbs/limit";
import { refusal as treeLimbsRefusal } from "./tree-limbs/refusal";
import { BEAT as TREE_CLIMB_ROUTE_FORMS_BEAT } from "./tree-climb-route-forms/BEAT";

/** Check the ordered branch loads and bind each timed stance to its placements. */
export function bindTreeClimbRoute(
  body: ITreeClimbRouteBody,
  tree: ITreeLimbsTree,
  stances: readonly ITreeClimbRouteStance[],
): ITreeClimbRouteRoute {
  const weight: number = body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const staged: ITreeClimbRouteHold[] = [];
  const out: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (const { holds, event, prefer } of stances) {
    const share: number = weight / Math.max(1, holds.length);
    for (const hold of holds) {
      if (hold.branch === undefined) continue;
      const branch: ITreeLimbsBranch = tree.branches[hold.branch.index]!;
      const bound: number = treeLimbsLimit(branch, hold.branch.out);
      if (share > bound)
        throw treeLimbsRefusal(
          "branch",
          hold.branch.index,
          `branch ${hold.branch.index} bears ${bound.toFixed(0)} N ${hold.branch.out.toFixed(2)} m out, but the ${hold.part} loads it with ${share.toFixed(0)} N`,
        );
    }
    out.push({
      contacts: holds.map(
        (hold: ITreeClimbRouteHold): IAutoMovieMotionHumanSupport.IContact => ({
          part: hold.part,
          kind: hold.kind,
          target: { kind: "prop", subject: tree.subject, point: hold.key },
        }),
      ),
      duration: TREE_CLIMB_ROUTE_FORMS_BEAT,
      event,
      ...(prefer === undefined ? {} : { prefer }),
    });
    staged.push(...holds);
  }
  return { stances: out, staged };
}

interface ITreeClimbRouteBody {
  massModel: Pick<IAutoMovieMotionHumanBody["massModel"], "mass">;
}
