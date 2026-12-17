import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import { prepareFixedHumanPlan } from "../action-preparation/prepareFixedHumanPlan";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { walkWalking } from "../locomotion/walkWalking";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareHumanTravelAvoidance } from "../travel-clearance/prepareHumanTravelAvoidance";
import { admitUnsteadyWalk } from "./admitUnsteadyWalk";

/**
 * Prepare a walking route with a named pace and its complete foot schedule.
 */
export function stepPrepareWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWalkParams,
): WalkResult {
  const { from, feet }: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const admitted = admitUnsteadyWalk(props);
  if (!admitted.success) return admitted;
  const unsteady: boolean =
    props.limp !== undefined ||
    props.width !== undefined ||
    props.unevenness !== undefined;
  const useGaitClock: boolean =
    unsteady ||
    (from?.family === "run" && !feet.left.planted && !feet.right.planted) ||
    props.manner !== undefined ||
    props.station !== undefined ||
    props.cadence !== undefined ||
    props.on !== undefined ||
    (props.facing?.type === "yaw" && (props.facing.keys?.length ?? 0) > 0) ||
    (props.facing?.type === "toward" && props.facing.turn !== undefined) ||
    (context.tempo !== undefined && context.tempo !== 1);
  // A level route with no peers has no scene-dependent targets. Its own
  // streams, body, entry and clock determine the complete foot schedule.
  const handover: IFixedHumanHandover | undefined = context.handover;
  if (
    !useGaitClock &&
    props.avoid === undefined &&
    context.beneath === undefined
  )
    return prepareFixedHumanPlan(context, handover?.fixed?.walk, {
      props,
      subject: context.subject,
      skill: context.skill,
      attributes: context.attributes,
      random: context.random,
      series: context.series,
      obstacles: context.obstacles,
    }, (): WalkResult => prepareWalk({ ...context, params: props }, props, false));
  const avoidance = useGaitClock || props.avoid === undefined
    ? undefined
    : prepareHumanTravelAvoidance({ ...context, params: props }, Math.sqrt(
        WALK_FROUDE[props.pace ?? "normal"] *
          AutoMovieCoreGravity.STANDARD *
          context.body.measure.hipHeight,
      ));
  if (avoidance?.success === false) return avoidance;
  const prepare = (
    route: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
  ): WalkResult => prepareWalk(route, route.params, useGaitClock);
  return avoidance?.value === undefined
    ? prepare({ ...context, params: props })
    : avoidance.value.select(prepare, ({ base, phases }) => {
        const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
          AutoMovieMotionHumanEvaluator.prepareRead(context.body, {
            ...base, end: phases.end, interrupts: {},
          });
        const hips: ReturnType<typeof preparePlacePreparedBone> =
          preparePlacePreparedBone(context.body, "hips");
        return {
          read: (t: number): IAutoMovieVector3 =>
            hips(read(t, [], ["root"], context.entry.posture)).position,
          end: phases.end,
          knots: [
            ...base.events.map(({ time }): number => time),
            ...base.tracks.flatMap((track): readonly number[] =>
              track.type === "root" ? track.position.times : [],
            ),
          ],
        };
      });
}

type WalkResult = IAutoMovieResult<
  IAutoMovieMotionHumanStep.IPreparedWalk,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanStep.IPreparedWalk | null
>;

function prepareWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWalkParams,
  useGaitClock: boolean,
): WalkResult {
  const walk = useGaitClock
    ? AutoMovieMotionHumanStep.gait({ ...context, params: props }, {
      gait: {
        ...walkWalking(WALK_FROUDE[props.pace ?? "normal"]),
        ...(props.limp === undefined ? {} : { limp: props.limp }),
        ...(props.width === undefined ? {} : { width: props.width }),
        ...(props.unevenness === undefined ? {} : { unevenness: props.unevenness }),
      },
      ...(props.on === undefined ? {} : { on: props.on }),
    })
    : AutoMovieMotionHumanStep.prepareLocomote(context, {
    mode: "walk",
    path: [...(props.via ?? []), props.to],
    speed: props.pace ?? "normal",
    ...(props.facing === undefined
      ? {}
      : {
          facing: props.facing.type === "yaw"
            ? props.facing
            : {
                type: "world",
                transform: {
                  position: props.facing.toward,
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
        }),
    ...(props.face === undefined ? {} : { face: props.face }),
    ...(props.stride === undefined ? {} : { stride: props.stride }),
    ...(props.armSwing === undefined ? {} : { armSwing: props.armSwing }),
    ...(props.elbows === undefined ? {} : { elbows: props.elbows }),
  });
  if (!walk.success && walk.value === null) return { ...walk, value: null };
  const scheduled = walk.value!;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanStep.IPreparedWalk["phases"], IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "travel", length: scheduled.end, fixed: true, event: false },
      ],
    });
  if (!clock.success)
    return withContactWarnings({
      ...clock,
      errors: walk.success ? clock.errors : [...walk.errors, ...clock.errors],
    }, walk);
  const phases: IAutoMovieMotionHumanStep.IPreparedWalk["phases"] = clock.value;
  const placed = "place" in scheduled
    ? scheduled.place({ phases, start: "start", end: "end" })
    : { success: true as const, value: scheduled, warnings: [] };
  const warnings: IAutoMovieMotionError[] = [
    ...(walk.warnings ?? []),
    ...(clock.warnings ?? []),
    ...(placed.warnings ?? []),
  ];
  const notes = warnings.length === 0 ? {} : { warnings };
  if (walk.success && placed.success)
    return { success: true, value: { phases, base: placed.value }, ...notes };
  return {
    success: false,
    value: placed.value === null ? null : { phases, base: placed.value },
    errors: [
      ...(walk.success ? [] : walk.errors),
      ...(placed.success ? [] : placed.errors),
    ],
    ...notes,
  };
}
