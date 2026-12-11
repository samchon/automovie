import {
  AutoMovieEngineMotionBallistic,
  AutoMovieEngineMotionHydrodynamics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareFloat as humanWaterPrepareFloat } from "../aquatic-motion/human-water/prepareFloat";
import { prepareStroke as humanWaterPrepareStroke } from "../aquatic-motion/human-water/prepareStroke";
import { prepareSum as humanWaterPrepareSum } from "../aquatic-motion/human-water/prepareSum";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { plan as swimStrokePlan } from "./swim-stroke/plan";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Prepare an immersed swim from prescribed shapes and still-water loads. */
export function prepareImmersedSwim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): IAutoMovieMotionHumanPreparedPart {
  AutoMovieMotionHumanEntry.base(context, ["immersed"]);
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "leftHand" });
  AutoMovieMotionHumanEntry.free(context, { side: "right", axis: "rightHand" });
  const { body, entry, params } = context;
  const { stroke, water } = params;
  const duration: number = HumanMotionBound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const speed: number = HumanMotionBound.least(
    "speed",
    params.speed ?? 0,
    0,
    "m/s",
  );
  const density: number = HumanMotionBound.above(
    "water.density",
    water.density ?? AutoMovieEngineMotionHydrodynamics.WATER,
    0,
    "kg/m³",
  );
  if (stroke !== undefined)
    HumanMotionBound.within("speed", speed, 0, 0, "m/s");

  const keys: IAutoMovieMotionHumanActionPlan = swimStrokePlan({
    body,
    entry: entry.posture,
    stroke: stroke ?? "float",
    water: water.surface,
    cycles: 1,
    stationary: true,
    tempo: 1,
  });
  const shape: IAutoMovieMotionHumanPosture = keys.posture(0);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bones: IAutoMovieResolvedBones = bonesOf(resolve(shape).pose);
  const lift: number | null = humanWaterPrepareFloat(body, { ...water, density })(
    bones,
  );
  if (lift === null)
    throw createHumanMotionAbort({
      kind: "base",
      axis: "water.density",
      value: density,
      reason: `the fully submerged profile cannot displace its ${body.profile.mass} kg at this density`,
      fix: "use a buoyant profile or a medium that can support it",
    });

  if (stroke === undefined) {
    const afloat: IAutoMovieMotionHumanPosture = {
      ...shape,
      root: { ...shape.root, y: shape.root.y + lift },
    };
    return prepareHumanPlan({
      end: duration,
      events: [{ name: "afloat", time: 0 }],
      contacts: [],
      hands: ["left", "right"],
      base: entry.base,
      posture: speed === 0 ? () => afloat : prepareCoast(afloat, lift),
    });
  }

  const direction: IAutoMovieVector3 = humanFrameForward(shape.yaw);
  const progress: (t: number) => number =
    AutoMovieMotionHumanPhases.prepareProgress({
      from: 0,
      to: duration,
      shape: "linear",
    });
  const keyEnd: number = keys.end;
  const keyScale: number = duration / keyEnd;
  const keyAt: IAutoMovieMotionHumanActionPlan.Read = (
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture =>
    keys.posture(progress(t) * keyEnd, projection);
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    humanWaterPrepareStroke(body, waterAt(lift))({
      duration,
      direction,
      bonesAt: (t: number): IAutoMovieResolvedBones =>
        t === 0 ? bones : bonesOf(resolve(keyAt(t)).pose),
    });
  return prepareHumanPlan({
    end: duration,
    events: keys.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        time: event.time === keyEnd ? duration : event.time * keyScale,
      }),
    ),
    contacts: [],
    hands: ["left", "right"],
    base: entry.base,
    posture(
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture {
      const key: IAutoMovieMotionHumanPosture = keyAt(t, projection);
      return {
        ...key,
        root: AutoMovieEngineVector3.add(
          { ...key.root, y: key.root.y + lift },
          AutoMovieEngineVector3.scale(direction, trajectory.at(t).x[0]!),
        ),
      };
    },
  });

  /** Keep drag depths in the unlifted shape's frame. */
  function waterAt(height: number): IAutoMovieMotionHumanWater {
    return { ...water, surface: water.surface - height, density };
  }

  /** Prepare drag along the held shape's head-first heading. */
  function prepareCoast(
    afloat: IAutoMovieMotionHumanPosture,
    height: number,
  ): (t: number) => IAutoMovieMotionHumanPosture {
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      humanFrameForward(afloat.yaw),
      -1,
    );
    const drag: IAutoMovieVector3 = humanWaterPrepareSum(body, waterAt(height))(
      bones,
      direction,
    ).drag;
    const factor: number = -AutoMovieEngineVector3.dot(drag, direction) /
      body.profile.mass;
    const coast: (t: number) => AutoMovieEngineMotionBallistic.ICoast =
      AutoMovieEngineMotionBallistic.prepareDragCoast(speed, factor);
    return (t: number): IAutoMovieMotionHumanPosture => ({
      ...afloat,
      root: AutoMovieEngineVector3.add(
        afloat.root,
        AutoMovieEngineVector3.scale(direction, coast(t).distance),
      ),
    });
  }
}
