import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { walkWalking } from "../locomotion/walkWalking";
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
    (props.facing?.type === "toward" && props.facing.turn !== undefined) ||
    (context.tempo !== undefined && context.tempo !== 1);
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
