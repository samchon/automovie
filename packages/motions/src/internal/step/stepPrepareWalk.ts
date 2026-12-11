import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { walkWalking } from "../locomotion/walkWalking";
import { prepareHumanTravelAvoidance } from "../travel-clearance/prepareHumanTravelAvoidance";
import { admitUnsteadyWalk } from "./admitUnsteadyWalk";

/**
 * Prepare a walking route with a named pace and its complete foot schedule.
 */
export function stepPrepareWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWalkParams,
): IAutoMovieMotionHumanStep.IPreparedWalk {
  const { from, feet }: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  admitUnsteadyWalk(props);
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
  const avoidance: ReturnType<typeof prepareHumanTravelAvoidance<IAutoMovieMotionHumanWalkParams>> | undefined = useGaitClock || props.avoid === undefined
    ? undefined
    : prepareHumanTravelAvoidance({ ...context, params: props }, Math.sqrt(
        WALK_FROUDE[props.pace ?? "normal"] *
          AutoMovieEngineGravity.STANDARD *
          context.body.measure.hipHeight,
      ));
  const prepare = (
    route: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
  ): IAutoMovieMotionHumanStep.IPreparedWalk =>
    prepareWalk(context, route.params, useGaitClock);
  return avoidance === undefined
    ? prepareWalk(context, props, useGaitClock)
    : avoidance.select(prepare, ({ base, phases }) => {
        const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
          AutoMovieMotionHumanEvaluator.prepareRead(context.body, {
            ...base, end: phases.end, interrupts: {},
          });
        return {
          read: (t: number): IAutoMovieVector3 =>
            read(t, [], ["root"], context.entry.posture).root,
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

function prepareWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWalkParams,
  useGaitClock: boolean,
): IAutoMovieMotionHumanStep.IPreparedWalk {
  const walk: IAutoMovieMotionHumanStep.IGaitPart | IAutoMovieMotionHumanStep.IPreparedLocomotion =
    useGaitClock
      ? AutoMovieMotionHumanStep.gait({ ...context, params: props }, {
          gait: {
            ...walkWalking(WALK_FROUDE[props.pace ?? "normal"]),
            ...(props.limp === undefined ? {} : { limp: props.limp }),
            ...(props.width === undefined ? {} : { width: props.width }),
            ...(props.unevenness === undefined
              ? {}
              : { unevenness: props.unevenness }),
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
  const phases: IAutoMovieMotionHumanStep.IPreparedWalk["phases"] =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: walk.end, fixed: true, event: false }],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    "place" in walk ? walk.place({ phases, start: "start", end: "end" }) : walk;
  return { phases, base };
}
