import type { IWalkStationPlan } from "../../compose/locomotion/IWalkStationPlan";
import type { WalkStationHorizontalPoint } from "../../compose/locomotion/WalkStationHorizontalPoint";
import type { WalkTempoRead } from "./WalkTempoRead";

/** A nominal stepping plan whose station can read the paired film second. */
export interface IWalkTempoPlan extends IWalkStationPlan {
  posture: WalkTempoRead;
  preparePosture?: (
    channels: Parameters<NonNullable<IWalkStationPlan["preparePosture"]>>[0],
  ) => WalkTempoRead;
  horizontalRoot?: (t: number, film?: number) => WalkStationHorizontalPoint;
}
