import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionRide,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionRide,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { readSupportObservation } from "../carrier-support/readSupportObservation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { prepareRideFrame } from "./planHumanRide-operations/prepareRideFrame";
import { prepareRideSample } from "./planHumanRide-operations/prepareRideSample";
import { rideContacts } from "./planHumanRide-operations/rideContacts";
import { upTilt } from "./planHumanRide-operations/upTilt";

/**
 * A carried base's plan: the entry's root in the carrying site's frame, leaning
 * with the site's acceleration and back against its tilt.
 */
export function planHumanRide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  if (props.feet !== undefined && props.posture !== "stand")
    return refuseHumanMotion({
      kind: "parameter",
      axis: "feet",
      value: props.posture,
      reason: `two foot sites carry a standing body, not a ${props.posture} one`,
      fix: "use posture stand with feet, or ride one site without feet",
    }, context.offset);
  const frame: ReturnType<typeof prepareRideFrame> = prepareRideFrame(
    context,
    props,
  );
  if (!frame.success) return frame;
  const opening: ReturnType<typeof frame.value> = frame.value(0);
  let site: IAutoMovieRigidTransform;
  if (opening.success) site = opening.value;
  else {
    if (opening.value === null)
      return withContactWarnings({ ...opening, value: null }, frame);
    site = opening.value;
  }
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // The root's frame in the site's frame at the start: site⁻¹ · root.
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    site.rotation,
  );
  const offset: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(site)({
      position: entry.root,
      rotation: humanPostureHeading(entry),
    });
  // The lean share the law states, or the defaults table's, its use reported.
  const leaned: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.share === undefined
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "ride.leanShare",
        })
      : undefined;
  const share: number = props.share ?? leaned!.value;
  const carry: (
    site: IAutoMovieMotionFrameSample,
  ) => IAutoMovieMotionRide.IResult = AutoMovieCoreMotionRide.prepareBase({
    offset,
    share,
    gravity: AutoMovieCoreGravity.STANDARD,
  });
  const sample: ReturnType<typeof prepareRideSample> =
    prepareRideSample(frame.value, share, site, opening.success);
  const attitude: number = props.attitude ?? 0;
  const plan: IHumanPlan = {
    end: props.phases.end,
    events: [],
    contacts: opening.success ? rideContacts(context, props) : [],
    ...(leaned === undefined ? {} : { defaults: [leaned.use] }),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const site: IAutoMovieMotionFrameSample | null = readSupportObservation(context, sample(t));
      if (site === null) return entry;
      const now: IAutoMovieRigidTransform = site.transform;
      const carried: IAutoMovieMotionRide.IResult = carry(site);
      // The seat response: the share of the site's tilt since the start the
      // body leans back against, the tilt being the turn of the world's up.
      const tilt: IAutoMovieQuaternion =
        attitude === 0
          ? IDENTITY
          : AutoMovieCoreQuaternion.prepareSlerp(
              IDENTITY,
              AutoMovieCoreQuaternion.inverse(
                upTilt(
                  AutoMovieCoreQuaternion.multiply(now.rotation, inverse),
                ),
              ),
            )(attitude);
      const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        tilt,
        carried.lean,
      );
      // The lean and the response pivot the body about the site's point.
      const pivot: IAutoMovieVector3 = now.position;
      const root: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        pivot,
        AutoMovieCoreQuaternion.rotateVector(
          turn,
          AutoMovieCoreVector3.subtract(carried.root.position, pivot),
        ),
      );
      return {
        ...entry,
        root,
        ...humanPostureHeadingAngles(
          AutoMovieCoreQuaternion.multiply(turn, carried.root.rotation),
        ),
      };
    },
  };
  return withContactWarnings({ ...opening, value: plan }, frame);
}
