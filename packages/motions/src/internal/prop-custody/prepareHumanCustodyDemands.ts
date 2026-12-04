import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { STRIKING_ROLL_LIMITS } from "../../internal/striking-held/STRIKING_ROLL_LIMITS";
import { preparePutDownRestingDemand } from "../put-down/preparePutDownRestingDemand";
import { preparePutDownSocketTarget } from "../put-down/preparePutDownSocketTarget";
import { putDownTargetTrack } from "../put-down/putDownTargetTrack";

/*
 * Resolve the placement geometry at the earlier action's entry. The grasp
 * search then supplies only its particular hold and posture.
 */
export function prepareHumanCustodyDemands(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  params: IAutoMovieMotionHumanPutDownPlacement,
): IAutoMovieMotionHumanActionContext.Demands | undefined {
  if (params.type === "world") return preparePutDownRestingDemand(context, params);
  const onto = params.onto;
  const via = onto?.via;
  if (onto === undefined || via === undefined) return undefined;
  if (putDownTargetTrack(context, onto.prop) !== undefined) return undefined;
  const destination: IAutoMovieRigidTransform = preparePutDownSocketTarget(
    { ...context, params },
    onto,
  );
  return (grip) => {
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool = grip.tool({
      tip: via,
    });
    const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareParent(
      tool.held!.frame,
    )(destination);
    return [
      {
        posture: grip.posture,
        tool,
        frame: { point: frame.position, rotation: frame.rotation },
        back: 0,
        bound: STRIKING_ROLL_LIMITS.MISS,
      },
    ];
  };
}
