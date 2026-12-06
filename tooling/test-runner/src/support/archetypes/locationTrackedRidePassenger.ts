import { AutoMovieEngineBeat } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanSeated,
  IAutoMoviePropSpec,
  IAutoMovieStageActor,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";

import { planHumanAction } from "../../../../../packages/motions/src/internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import { humanRideRide } from "../../../../../packages/motions/src/internal/rider-placement/riding/humanRideRide";
import { locationTrackedRideFixture } from "./locationTrackedRideFixture";
import { motionHumanBody } from "../human/motionHumanBody";

/**
 * The existing seated ride law consumes the same baked carrier transform as
 * scene playback.
 */
export function locationTrackedRidePassenger(
  fixture: ReturnType<typeof locationTrackedRideFixture>,
): {
  film: AutoMovieMotionHumanPerformance;
  actor: Pick<IAutoMovieStageActor, "node" | "position" | "facingDeg">;
  body: ReturnType<typeof motionHumanBody>;
} {
  const { environment, carrier } = fixture;
  const car: IAutoMovieModel = environment.runtime.props.find(
    (prop: IAutoMoviePropSpec): boolean => prop.node === carrier,
  )!.model;
  const baked: ReturnType<
    typeof AutoMovieEngineBeat.prepareBakedTransformFromClipsAt
  > = AutoMovieEngineBeat.prepareBakedTransformFromClipsAt(
    environment.runtime.objectMotions,
    carrier,
  );
  function placed(time: number): IAutoMovieMotionHumanObject.IPlacement {
    const frame: IAutoMovieTransform = baked(time)!;
    return { position: frame.translation, rotation: frame.rotation };
  }
  const opening: IAutoMovieMotionHumanObject.IPlacement = placed(0);
  const seat: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.prepareSeat(car, "seat")(opening);
  const body: ReturnType<typeof motionHumanBody> = motionHumanBody("m-average");
  const actor: Pick<IAutoMovieStageActor, "node" | "position" | "facingDeg"> = {
    node: "passenger",
    position: { ...seat.at, y: 0.38, z: seat.at.z + 0.2 },
    facingDeg: seat.yaw,
  };
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "tracked-ride",
      props: [AutoMovieMotionHumanObject.prop(carrier, car, opening, placed)],
      performers: [
        {
          subject: actor.node,
          body,
          at: actor.position,
          yaw: actor.facingDeg,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject(actor.node)
        .play({
          name: "sit",
          template: AutoMovieMotionHumanEveryday.sit,
          params: { seat },
        })
        .play({
          name: "ride",
          template: ride,
          params: { on: carrier, duration: 12 },
        }).node,
    });
  return { film, actor, body };
}

/** Prepare the seated ride on its original clock and support path. */
function ride(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
): IAutoMovieMotionHumanPrepared {
  const law = humanRideRide;
  const motion = planHumanAction(law.plan(context), context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "ride", length: motion.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    interrupts: law.interrupts,
    yields: law.yields,
  });
}
