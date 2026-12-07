import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionRide,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionRide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { prepareHumanFrameScope } from "../reference-frames/prepareHumanFrameScope";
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
): IHumanPlan {
  if (props.feet !== undefined && props.posture !== "stand")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "feet",
      value: props.posture,
      reason: `two foot sites carry a standing body, not a ${props.posture} one`,
      fix: "use posture stand with feet, or ride one site without feet",
    });
  const { offset: start } = context;
  const carrier: (t: number) => IAutoMovieRigidTransform = prepareRideFrame(
    context,
    prepareHumanFrameScope(context)(),
    props,
  );
  const site: IAutoMovieRigidTransform = carrier(start);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // The root's frame in the site's frame at the start: site⁻¹ · root.
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    site.rotation,
  );
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(site)({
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
  ) => IAutoMovieMotionRide.IResult = AutoMovieEngineMotionRide.prepareBase({
    offset,
    share,
    gravity: AutoMovieEngineGravity.STANDARD,
  });
  const sample: (time: number) => IAutoMovieMotionFrameSample =
    prepareRideSample(carrier, share);
  const attitude: number = props.attitude ?? 0;
  return {
    end: props.phases.end,
    events: [],
    contacts: rideContacts(context, props),
    ...(leaned === undefined ? {} : { defaults: [leaned.use] }),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const site: IAutoMovieMotionFrameSample = sample(start + t);
      const now: IAutoMovieRigidTransform = site.transform;
      const carried: IAutoMovieMotionRide.IResult = carry(site);
      // The seat response: the share of the site's tilt since the start the
      // body leans back against, the tilt being the turn of the world's up.
      const tilt: IAutoMovieQuaternion =
        attitude === 0
          ? IDENTITY
          : AutoMovieEngineQuaternion.prepareSlerp(
              IDENTITY,
              AutoMovieEngineQuaternion.inverse(
                upTilt(
                  AutoMovieEngineQuaternion.multiply(now.rotation, inverse),
                ),
              ),
            )(attitude);
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        tilt,
        carried.lean,
      );
      // The lean and the response pivot the body about the site's point.
      const pivot: IAutoMovieVector3 = now.position;
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(carried.root.position, pivot),
        ),
      );
      return {
        ...entry,
        root,
        ...humanPostureHeadingAngles(
          AutoMovieEngineQuaternion.multiply(turn, carried.root.rotation),
        ),
      };
    },
  };
}
