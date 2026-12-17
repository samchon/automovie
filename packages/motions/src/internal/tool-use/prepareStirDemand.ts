import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanUseTool,
} from "@automovie/interface";

import type { GraspTrial } from "../body-kinematics/prepare-human-grasp-search/GraspTrial";
import { GRASP_TRIAL } from "../grasp/GRASP_TRIAL";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareStirCircle } from "./prepareStirCircle";
import { prepareStirTurn } from "./prepareStirTurn";

/**
 * A fixed vessel gives the pickup a future contact circle. A moving vessel
 * needs its eventual clock, so only the actual use may locate its rim.
 */
export function prepareStirDemand(
  params: IAutoMovieMotionHumanUseTool.IParams,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPlaying.IDemand {
  return {
    prop: params.prop,
    side,
    prepare(context) {
      const { on } = params;
      if (on.kind !== "prop" || on.point !== "inside") return undefined;
      const bound = readHumanPropBinding(context, on.subject);
      if (!bound.success || bound.value.prop.motion !== undefined)
        return undefined;
      const { prop } = bound.value;
      if (!prop.fixed && (prop.held || prop.mounted || prop.worn ||
          bound.value.holderAt?.(context.offset) || bound.value.wearerAt?.(context.offset) ||
          bound.value.mountAt?.(context.offset)))
        return undefined;
      const sites = prop.affordances;
      const inside = sites?.find((site) => site.id === "inside");
      const rim = sites?.find((site) => site.id === "rim");
      if (!inside || !rim || (inside.width ?? 0) <= 0 ||
          inside.rides !== undefined || rim.rides !== undefined)
        return undefined;
      const frame = bound.value.frame(context.offset);
      const circle = prepareStirCircle({ frame, inside, rim, forearm: context.body.measure.forearm });
      const turn = prepareStirTurn(context.body, side);
      function directions(yaw: number) {
        const axes = prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
        const forward = axes({ x: 0, y: 0, z: 1 });
        const left = axes({ x: 1, y: 0, z: 0 });
        return {
          yaw, forward, left,
          inward: AutoMovieCoreVector3.scale(left, side === "left" ? -1 : 1),
          work: circle.work(forward),
        };
      }
      let basis: ReturnType<typeof directions> | undefined;
      return (grip) => {
        if (grip.prop !== params.prop || grip.side !== side) return [];
        const spoon = grip.tool({ tip: "face", from: "grip" });
        if (!spoon.success || spoon.value.length <= circle.depth) return [];
        if (!basis || !Object.is(basis.yaw, grip.posture.yaw))
          basis = directions(grip.posture.yaw);
        const trial = (grip as typeof grip & { [GRASP_TRIAL]?: GraspTrial })[GRASP_TRIAL];
        return turn({ ...basis, posture: grip.posture, tool: spoon.value, trial }).demands;
      };
    },
  };
}
