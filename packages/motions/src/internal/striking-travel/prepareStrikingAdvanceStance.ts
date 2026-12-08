import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "../body-kinematics/HUMAN_POSTURE_KNEE";
import {
  prepareCarryHumanPosture,
} from "../body-kinematics/prepareCarryHumanPosture";
import {
  prepareLowerHumanPosture,
} from "../body-kinematics/prepareLowerHumanPosture";
import {
  prepareLiftedStrikingLegGoals,
} from "../striking-legs/prepareLiftedStrikingLegGoals";
import {
  readStrikingEntryFeet,
} from "../striking-target/readStrikingEntryFeet";
import { CARRY } from "./prepare-striking-advance-stance/CARRY";
import type {
  StoodContext,
} from "./prepare-striking-advance-stance/StoodContext";

/** Prepare the lowered posture and both foot goals at each staged travel sample. */
export function prepareStrikingAdvanceStance(
  context: Pick<IAutoMovieMotionHumanActionContext, StoodContext>,
  lead: AutoMovieHumanSide,
  line: IAutoMovieVector3,
): (along: number, raised: number | null) => IAutoMovieMotionHumanPosture {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const feet: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = readStrikingEntryFeet(context.entry);
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const legs: ReturnType<typeof prepareLiftedStrikingLegGoals> =
    prepareLiftedStrikingLegGoals(context.body, feet, lead);
  const left: boolean = lead === "left";
  // The entry posture carried by the frame the pelvis follows, and lowered
  // to where the legs reach their feet.
  const carry: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> =
    prepareCarryHumanPosture({ position: entry.root, rotation: identity })(
      entry,
    );
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(context.body)(HUMAN_POSTURE_KNEE);
  return (
    along: number,
    raised: number | null,
  ): IAutoMovieMotionHumanPosture => {
    const carried: IAutoMovieMotionHumanPosture = carry({
      position: AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(line, CARRY * along),
      ),
      rotation: identity,
    });
    const planted: boolean = raised === null;
    return lower({
      ...carried,
      limbs: {
        ...carried.limbs,
        // The leg goals follow the moment's placed feet.
        ...legs(
          { left: left ? (raised ?? 0) : 0, right: left ? 0 : (raised ?? 0) },
          left
            ? { left: planted, right: true }
            : { left: true, right: planted },
          { x: line.x * along, z: line.z * along },
        ),
      },
    });
  };
}
