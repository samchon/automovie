import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPartFlightLand,
  IAutoMovieMotionHumanPartFlightTakeoff,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight as Flight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";

/**
 * A jump from one foot or from both, straight up or to a spot, turning on the way where
 * that is asked.
 *
 * It comes down at `touchdown`. With `landing` it stands again at `settled`, and otherwise
 * the play ends in the air with the feet about to touch.
 */
export function jumpPlay(props: jumpPlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, push, landing, manner } = props;
  const parts = jumpPlay.parts(props);
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", name: "push", operation: "flightTakeoff" },
      parts: [{ type: "inputs", name: "leap", over: ["base"], chained: true }],
      policy: { decisive: "takeoff" },
    },
    binding: {
      timing: {
        phases: [
          { name: "push", length: push, event: false },
          {
            name: "takeoff",
            length: { type: "operation", operation: parts.flight },
            fixed: true,
          },
          ...(landing === undefined ? [] : [{ name: "touchdown", length: landing.recover }]),
        ],
        names: { end: landing === undefined ? "touchdown" : "settled" },
        ...(manner === undefined ? {} : { manner }),
      },
      operands: { push: parts.push },
      groups: { leap: parts.leap },
    },
  };
}

/** Companion types and the parts of {@link jumpPlay}. */
export namespace jumpPlay {
  /** One jump, without its clock. */
  export interface IJump {
    /** The feet that push off. */
    readonly feet: IAutoMovieMotionHumanFlight.ITakeoff["feet"];

    /** The rise above the take-off height, metres. */
    readonly apex: number;

    /** The spot it comes down on; where it left when absent. */
    readonly to?: IAutoMovieMotionFrameTarget;

    /** The turns on the way and the shape held through them; none when absent. */
    readonly turning?: {
      readonly turns: IAutoMovieMotionHumanFlight.ITurns;
      readonly shape: "straight" | IAutoMovieMotionHumanExerciseKey.IShape;
    };

    /** Knee flexion at the deepest of the crouch, degrees. */
    readonly depth?: number;

    /** The share of the push spent going down into the crouch. */
    readonly descent?: number;

    /** Whether the arms swing up with the push. */
    readonly arms?: boolean;

    /** How it is absorbed on both feet; the play ends at the touch when absent. */
    readonly landing?: {
      /** The prop landed on; the ground when absent. */
      readonly on?: string;

      /** Seconds until the body stands again. */
      readonly recover: number;
    };
  }

  export interface IProps extends IJump, IAutoMovieMotionHumanTemplateParams {
    readonly name: string;

    /** Seconds of the crouch and the push. */
    readonly push: number;
  }

  /** The operations of a jump on the instants `start`, `takeoff`, `touchdown` and `end`. */
  export interface IParts {
    readonly push: IAutoMovieMotionHumanPartFlightTakeoff<string>;
    readonly flight: IAutoMovieMotionHumanPartFlight<string>;

    /** The flight, and the landing where there is one. */
    readonly leap: readonly (IAutoMovieMotionHumanPartFlight<string> | IAutoMovieMotionHumanPartFlightLand<string>)[];
  }

  /** The push, the flight on the same course and, where it is asked, the landing. */
  export function parts(
    { feet, apex, to, turning, depth, descent, arms, landing }: IJump,
  ): IParts {
    const launch: IAutoMovieMotionHumanFlightCourse = {
      type: "course",
      start: "support",
      apex,
      ...(to === undefined ? {} : { end: to }),
    };
    const arc = {
      start: "takeoff",
      end: landing === undefined ? "end" : "touchdown",
      launch,
      landing: "feet",
      ...(to === undefined ? {} : { land: to }),
    } as const;
    const flight = turning === undefined
      ? Flight.arc<string>(arc)
      : Flight.rotate<string>({ ...arc, ...turning });
    return {
      push: Flight.takeoff<string>({
        start: "start", time: "takeoff", feet, launch,
        ...(depth === undefined ? {} : { depth }), ...(descent === undefined ? {} : { descent }),
        ...(arms === undefined ? {} : { arms }),
      }),
      flight,
      leap: [flight, ...(landing === undefined ? [] : [Flight.land<string>({
        time: "touchdown", end: "end", feet: "both",
        ...(landing.on === undefined ? {} : { on: { kind: "prop", subject: landing.on } }),
      })])],
    };
  }
}
