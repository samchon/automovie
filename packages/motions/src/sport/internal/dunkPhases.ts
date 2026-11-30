import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDunk,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { DunkData } from "./DunkData";

/*
 * The ground preparation and recovery follow the performer's manner. The
 * two airborne windows keep their solved durations and the ball traverses
 * the ring during the remainder of the rise after release.
 */
export function dunkPhases(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDunk.IParams>,
  props: dunkPhases.IProps,
): dunkPhases.IResult {
  if (props.rising <= DunkData.MIN_RISE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hoop",
      value: props.rising,
      feasible: {
        kind: "range",
        minimum: DunkData.MIN_RISE,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "the leap leaves no flight time to release the ball over the rim",
      fix: "use a higher rim or redirect the approach into a longer leap",
    });
  const throwing: number = Math.min(
    props.throwing,
    props.rising - DunkData.MIN_RISE,
  );
  const phases: IAutoMovieMotionHumanPhases<dunkPhases.Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "plant",
          length: {
            type: "range",
            range: props.stride ? DunkData.STRIDE_BRAKE : DunkData.STOP_BRAKE,
          },
          event: false,
        },
        {
          name: "load",
          length: {
            type: "range",
            range: props.stride ? DunkData.STRIDE_PUSH : DunkData.STOP_PUSH,
          },
          event: false,
        },
        { name: "takeoff", length: props.rising - throwing, fixed: true },
        { name: "release", length: throwing, fixed: true },
        { name: "grab", length: props.hang, fixed: true },
        { name: "letGo", length: props.dropping, fixed: true },
        { name: "land", length: { type: "range", range: DunkData.ABSORB } },
      ],
      manner: context.params.manner,
    });
  return { phases, throwing };
}

export namespace dunkPhases {
  export type Instant =
    | "start"
    | "plant"
    | "load"
    | "takeoff"
    | "release"
    | "grab"
    | "letGo"
    | "land"
    | "end";

  export interface IProps {
    stride: boolean;
    hang: number;
    rising: number;
    dropping: number;
    throwing: number;
  }

  export interface IResult {
    phases: IAutoMovieMotionHumanPhases<Instant>;
    throwing: number;
  }
}
