import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { walkWalking } from "../locomotion/walkWalking";

/**
 * Prepare a walking route with a named pace and its complete foot schedule.
 */
export function stepPrepareWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWalkParams,
): IAutoMovieMotionHumanStep.IPreparedWalk {
  const { from, feet }: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  admitUnsteady(props);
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

/** Refuse an unsteady walk option outside the range its gait clock keeps. */
function admitUnsteady(props: IAutoMovieMotionHumanWalkParams): void {
  const ranges: readonly [
    axis: string,
    value: number | undefined,
    minimum: number,
    maximum: number,
    open: boolean,
  ][] = [
    ["limp.share", props.limp?.share, 0, 0.2, true],
    ["width", props.width, 0, 0.4, true],
    ["unevenness", props.unevenness, 0, 4, false],
  ];
  for (const [axis, value, minimum, maximum, open] of ranges)
    if (
      value !== undefined &&
      !(
        (open ? value > minimum : value >= minimum) &&
        value <= maximum
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        feasible: { kind: "range", minimum, maximum, unit: "" },
        reason: `the walk's ${axis} ${value} lies outside ${open ? "(" : "["}${minimum}, ${maximum}]`,
        fix: `give ${axis} within ${open ? "(" : "["}${minimum}, ${maximum}]`,
      });
}
