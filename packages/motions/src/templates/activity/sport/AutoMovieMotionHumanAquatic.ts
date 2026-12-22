import type {
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanAquaticCrew } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Actions on a level water plane. */
export namespace AutoMovieMotionHumanAquatic {
  /** A chain play before its occurrence is located on the performer. */
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Swim whole cycles. The named stroke supplies its own measured duration. */
  export function swim(props: IAutoMovieMotionHumanSwim.IParams): IPlay {
    const { kind, water, turn, manner } = props;
    const count: number = props.count ?? (kind === "falter" ? 1 : 3);
    return {
      name: "swim",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "swim", name: "stroke" },
        parts: [],
        policy: {
          family: "swim",
          interrupts: {
            swim: [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 }],
          },
        },
      },
      binding: {
        timing: {
          phases: Array.from(
            { length: count },
            (_: unknown, index: number): IAutoMovieMotionHumanPhases.IPhase => ({
              name: `cycle${index + 1}`,
              length: {
                type: "operation",
                operation: { type: "input", name: "stroke" },
                ...(index === 0 ? {} : { start: `stroke${index + 1}` }),
                ...(index + 1 === count ? {} : { end: `stroke${index + 2}` }),
              },
            }),
          ),
          names: { end: "relax" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          stroke: AutoMovieMotionHumanBase.swim({
            stroke: kind,
            ...(water === undefined ? {} : { water }),
            cycles: count,
            start: "start",
            end: "end",
            ...(turn === undefined ? {} : { turn }),
          }),
        },
      },
    };
  }

  /** Two rowers on one placed hull, and the stroke the crew is cued from. */
  export interface IDoubleScullProps<
    Instant extends string = string,
  > extends AutoMovieMotionHumanAquaticCrew.IProps<Instant> {
    /** Zero-based stroke of the hull's drive. */
    readonly stroke: number;
  }

  /** The crew's operations and the cues both rowers share. */
  export interface IDoubleScull<Instant extends string = string> {
    /** The operations of the bow and stroke rowers. */
    readonly crew: IAutoMovieMotionHumanAquaticCrew.IStations<
      IAutoMovieMotionHumanAquaticCrew.IRower<Instant>
    >;

    /** The stroke's `catch` and `extraction` and the `nextCatch`. */
    readonly cues: readonly IAutoMovieMotionHumanAquaticCrew.ICue[];
  }

  /**
   * Row a double scull with two rowers on one hull stroke.
   *
   * The hull's drive moves the seats and the oars, and both rowers follow
   * their own stations on it. The drive phase ends at the extraction and the
   * recovery at the next catch (Cuijpers et al.,
   * https://doi.org/10.1111/sms.12800).
   *
   * @param props The hull, the two stations, the rowed interval and the stroke.
   * @returns Each rower's operations and the shared cues.
   */
  export function doubleScull<Instant extends string>(
    props: IDoubleScullProps<Instant>,
  ): IDoubleScull<Instant> {
    const { hull, stroke } = props;
    return {
      crew: AutoMovieMotionHumanAquaticCrew.prepareScull(props),
      cues: [
        { label: "catch", of: hull, event: "catch", index: stroke },
        { label: "extraction", of: hull, event: "extract", index: stroke },
        { label: "nextCatch", of: hull, event: "catch", index: stroke + 1 },
      ],
    };
  }

  /** Surface techniques available for an in-place bout. */
  export type SurfaceKind =
    | "frontCrawl"
    | "breaststroke"
    | "backstroke"
    | "dogPaddle"
    | "treadWater"
    | "float"
    | "falter";

  /** A bout on a horizontal water plane. */
  export interface ISurfaceInPlace {
    /** The stroke, float, or loss of swimming rhythm. */
    kind: SurfaceKind;

    /** The water plane's world height in metres. */
    water: number;

    /** Whole cycles. A falter has one cycle. */
    cycles: number;
  }

  /** Swim an authored number of cycles without waypoints. */
  export function surfaceInPlace(props: ISurfaceInPlace): IPlay {
    return swim({ kind: props.kind, water: props.water, count: props.cycles });
  }

  /** Tread upright at the entry point. */
  export function treadWater(props: Omit<ISurfaceInPlace, "kind">): IPlay {
    return surfaceInPlace({ ...props, kind: "treadWater" });
  }

  /** Float supine at the entry point. */
  export function floating(props: Omit<ISurfaceInPlace, "kind">): IPlay {
    return surfaceInPlace({ ...props, kind: "float" });
  }
}
