import type {
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanPartSwim,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanAquaticCrew } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Actions on a level water plane. */
export namespace AutoMovieMotionHumanAquatic {
  /**
   * Swim whole cycles. The cycle's duration comes from the named stroke, or from
   * the rhythm of a swimmer who treads water.
   */
  export function swim(
    props: IAutoMovieMotionHumanSwim.IParams,
  ): IAutoMovieMotionHumanPlay {
    const { kind, water, count, turn, manner } = props;
    const rhythm = props.rhythm ??
      (kind === "treadWater" ? EGGBEATER : undefined);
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
            swim: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
              },
            ],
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
            ...(rhythm === undefined ? {} : { rhythm }),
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
  export function surfaceInPlace(
    props: ISurfaceInPlace,
  ): IAutoMovieMotionHumanPlay {
    return swim({ kind: props.kind, water: props.water, count: props.cycles });
  }

  /** A bout of treading water. */
  export interface ITreadWater extends Omit<ISurfaceInPlace, "kind"> {
    /**
     * The movement of one cycle. When absent, a measured eggbeater kick with
     * one scull of the hands to each kick, 0.51 s long.
     *
     * The default is not fitted to the height of the performer: a child and a tall
     * adult get the same period and the same angles. State a rhythm for each when
     * they should differ.
     */
    rhythm?: IAutoMovieMotionHumanPartSwim.IRhythm;
  }

  /** Tread upright at the entry point. */
  export function treadWater(props: ITreadWater): IAutoMovieMotionHumanPlay {
    return swim({
      kind: "treadWater",
      water: props.water,
      count: props.cycles,
      rhythm: props.rhythm ?? EGGBEATER,
    });
  }

  /** Float supine at the entry point. */
  export function floating(
    props: Omit<ISurfaceInPlace, "kind">,
  ): IAutoMovieMotionHumanPlay {
    return surfaceInPlace({ ...props, kind: "float" });
  }
}

/**
 * One cycle of the eggbeater kick with the hands sculling at the surface. It
 * begins with the left knee straightest and the hands farthest out.
 *
 * The kick is the mean of twelve water polo players who held themselves high out
 * of the water, rested: 0.51 s a cycle, the two legs in opposite phases
 * (Oliveira, "Technique and muscle activity of the water polo eggbeater kick at
 * different levels of fatigue", University of Edinburgh, Figures 5.1, 5.7 and
 * 5.9, dominant side; https://era.ed.ac.uk/handle/1842/15782). Two sines about a
 * mean pass within 2 degrees of each curve, read every eighth of the cycle. The
 * foot's adduction is left out, since the foot has no such axis.
 *
 * The scull is that of ten swimmers upright at chin level: the elbow bends 65
 * degrees at the outer turn and 103 at the inner one, at rates that make a cycle
 * of 0.52 s, one to a kick (Gomes et al. 2014, Tables 4 and 5,
 * https://www.scielo.br/j/motriz/a/rcF4g5vvqQYXK8qMZx8jZ4h/). The wrist's 0.21 m
 * sideways and 0.16 m forward, on a forearm of 0.146 of their 1.52 m of stature,
 * are a turn of the upper arm from 1 to 74 degrees outward. The upper arms stay
 * still, the forearms level and the palms toward the bottom (Homma and Homma
 * 2006, Rev Port Cien Desp 6, Supl. 2, 220-223). A forearm that points outward
 * with the elbow at 65 degrees is level when the arm stands 25 from the side.
 *
 * @todo The engine has no body in a fluid. When lift, drag and buoyancy carry a
 *   swimmer, replace these joint angles by the paths of the feet and hands
 *   relative to the trunk, and let the engine find the joints and the height.
 */
const EGGBEATER: IAutoMovieMotionHumanPartSwim.IRhythm = {
  period: 0.51,
  joints: [
    ...kick("left", 0),
    ...kick("right", Math.PI),
    ...scull("left"),
    ...scull("right"),
  ],
};

/** One leg's kick, `lead` radians ahead of the left one. */
function kick(
  side: "left" | "right",
  lead: number,
): readonly IAutoMovieMotionHumanPartSwim.IJoint[] {
  return [
    {
      bone: `${side}UpperLeg`,
      flexion: { mean: 46.9, waves: waves(lead, [14.7, -0.21], [1.6, -2.25]) },
      abduction: { mean: 34 },
      twist: { mean: -20.3, waves: waves(lead, [13.5, -0.04], [9.8, -1.2]) },
    },
    {
      bone: `${side}LowerLeg`,
      flexion: { mean: 91.3, waves: waves(lead, [49.5, -1.62], [3, -1.41]) },
    },
    {
      bone: `${side}Foot`,
      flexion: { mean: -21.8, waves: waves(lead, [22.9, -2.87], [5.3, -2.36]) },
      abduction: { mean: 0.6, waves: waves(lead, [13.4, -2.82], [2.6, -2.12]) },
    },
  ];
}

/** One arm's scull. Both hands go in and out together. */
function scull(
  side: "left" | "right",
): readonly IAutoMovieMotionHumanPartSwim.IJoint[] {
  return [
    {
      bone: `${side}UpperArm`,
      flexion: { mean: 0 },
      abduction: { mean: 25 },
      twist: { mean: 37.3, waves: waves(0, [36.5, Math.PI / 2]) },
    },
    {
      bone: `${side}LowerArm`,
      flexion: { mean: 84, waves: waves(0, [19, -Math.PI / 2]) },
      twist: { mean: 90 },
    },
  ];
}

/** Sines of one and then two periods a cycle, each in degrees and radians. */
function waves(
  lead: number,
  ...sines: readonly (readonly [amplitude: number, phase: number])[]
): readonly IAutoMovieMotionHumanPartSwim.IWave[] {
  return sines.map(([amplitude, phase], index) => ({
    beats: index + 1,
    phase: phase + (index + 1) * lead,
    amplitude,
  }));
}
