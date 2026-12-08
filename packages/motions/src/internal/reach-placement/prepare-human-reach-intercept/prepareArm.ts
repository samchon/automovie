import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../../authoring/AutoMovieMotionHumanVariation";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareCheckHumanReach } from "../prepareCheckHumanReach";
import type { IArm } from "./IArm";
import type { IFlight } from "./IFlight";
import type { IReading } from "./IReading";

/**
 * A hand read through the reach owner: the palm measured to the prop's centre
 * within the margin (`AutoMovieMotionHumanReach.measure`), half the prop's
 * width added to the slack and taken off the travel, since the palm meets the
 * near surface; and the aimed movement's time over that travel at the
 * performer's skill (`AutoMovieMotionHumanVariation.accuracy`).
 */
export function prepareArm(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  flight: IFlight,
  margin: IAutoMovieMotionGoal.IMargin,
  posture: (t: number) => IAutoMovieMotionHumanPosture | undefined,
): IArm {
  const half: number = flight.width / 2;
  const limb: IAutoMovieMotionHumanReach.Limb =
    side === "left" ? "leftArm" : "rightArm";
  const measure = AutoMovieMotionHumanReach.prepareMeasurePoint(context, {
    limb,
    side,
    effector: { type: "hand", side, surface: "palm" },
    margin,
  });
  const shoulder = prepareCheckHumanReach(context.body, limb);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const toEntry = AutoMovieEngineRigidTransform.preparePoint({
    position: entry.root,
    rotation: humanPostureHeading(entry),
  });
  return {
    side,
    read: (t: number): IReading => {
      const point: IAutoMovieVector3 = flight.point(t);
      const carried: IAutoMovieMotionHumanPosture | undefined = posture(t);
      const measured: IAutoMovieMotionHumanReach.IMeasured = measure(
        carried === undefined
          ? point
          : toEntry(
              AutoMovieEngineRigidTransform.prepareLocalPoint({
                position: carried.root,
                rotation: humanPostureHeading(carried),
              })(point),
            ),
      );
      const slack: number =
        carried === undefined
          ? measured.slack
          : measured.reach - shoulder(carried, point).distance;
      const travel: number = Math.max(0, measured.travel - half);
      const accurate: IAutoMovieMotionHumanVariation.IAccurate =
        AutoMovieMotionHumanVariation.accuracy(context, {
          distance: travel,
          target: flight.width,
        });
      return {
        slack: slack + half,
        travel,
        needed: accurate.duration,
        uses: accurate.uses,
      };
    },
  };
}
