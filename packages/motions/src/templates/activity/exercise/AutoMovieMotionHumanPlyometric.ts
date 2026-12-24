import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { entered } from "../../../internal/exercise/stations/entered";
import { onSurface } from "../../../internal/exercise/stations/onSurface";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Jumps for power off both feet and onto both feet.
 *
 * Repetition `n` dips from `eccentricStart<n>` to `bottom<n>`, drives from
 * `concentricStart<n>` to `takeoff<n>`, flies to `landed<n>`, gives until `absorbed<n>` and
 * stands at `top<n>`. The way down is the dip and the way up is the drive.
 */
export namespace AutoMovieMotionHumanPlyometric {
  /** A set of jumps. The body stands before each of them and after the last. */
  export interface ISet extends Omit<
    repeatedExercise.IRepetition,
    "enter" | "release"
  > {
    /**
     * Seconds in the air. The body rises above the straight line between the take-off and
     * the landing by `g t² / 8`: 0.31 m in half a second.
     *
     * @exclusiveMinimum 0
     */
    flight: number;

    /**
     * Seconds from the landing to the lowest position that takes it up.
     *
     * @exclusiveMinimum 0
     */
    absorb: number;

    /**
     * Seconds from there to the stand.
     *
     * @exclusiveMinimum 0
     */
    recover: number;

    /**
     * Degrees the knees bend in the dip before the jump; 70 when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /** A set of jumps onto a box, each stepped down from. */
  export interface IBoxJump extends ISet {
    /** The top of the box ahead of the performer. */
    box: IAutoMovieMotionFrameTargetSite;

    /** The foot that goes down first. */
    side: AutoMovieHumanSide;

    /**
     * Seconds of each of the two steps down.
     *
     * @exclusiveMinimum 0
     */
    step: number;

    /**
     * Metres a foot clears the edge of the box on its way down.
     *
     * @exclusiveMinimum 0
     */
    lift: number;
  }

  /** A set of jumps for distance, each from where the last one landed. */
  export interface IBroadJump extends ISet {
    /**
     * Metres from the take-off to the landing of the same foot.
     *
     * @exclusiveMinimum 0
     */
    distance: number;
  }

  /**
   * Jump from the floor onto a box, stand up on it and step down one foot after the other.
   *
   * @param props The set, the box and the foot that goes down first.
   * @returns The set, decided at the last `bottom<n>`. It ends standing on the floor.
   * @see https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/115/box-jumps
   * @see https://www.nasm.org/resource-center/exercise-library/box-jumps
   */
  export function boxJump(props: IBoxJump): IAutoMovieMotionHumanPlay {
    const { box, side, step, lift } = props;
    const last = AutoMovieMotionHumanSide.other(side);
    return jump("boxJump", props, {
      land: SOFT_LANDING,
      after: [
        { name: "stepDown", length: step, at: STOOD }, { name: "stepIn", length: step, at: STOOD },
      ],
      contacts: (n, until) => {
        const floor = (foot: AutoMovieHumanSide, start: string): Contact =>
          ({ effector: { type: "foot", side: foot }, target: entered(foot), lift, start, ...until });
        const on = (foot: AutoMovieHumanSide, end: string): Contact =>
          ({ effector: { type: "foot", side: foot }, target: onSurface(box, foot, "toward"), start: `landed${n}`, end });
        return [
          on(side, `stepDown${n}`), on(last, `stepIn${n}`), floor(side, `stepIn${n}`), floor(last, `top${n}`),
        ];
      },
    });
  }

  /**
   * Jump as far ahead as authored off both feet and land on both, bent.
   *
   * @param props The set and the distance.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see http://bura.brunel.ac.uk/handle/2438/537
   */
  export function broadJump(props: IBroadJump): IAutoMovieMotionHumanPlay {
    const { distance } = props;
    return jump("broadJump", props, {
      // The body leaves the floor leaning the way it goes, and the feet come ahead to land.
      leave: { pitch: 25, joints: { ...bothKnees(5), ...THROWN } },
      land: { pitch: 20, joints: { ...bothKnees(50), ...AHEAD } },
      contacts: (n, until) => SIDES.map((side) => ({
        effector: { type: "foot", side }, start: `landed${n}`, ...until,
        target: beyond(side, n * distance),
      })),
    });
  }

  /**
   * Jump straight up, draw both thighs level under the body and open again to land.
   *
   * @param props The set.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.nasm.org/resource-center/exercise-library/tuck-jump
   */
  export function tuckJump(props: ISet): IAutoMovieMotionHumanPlay {
    return jump("tuckJump", props, {
      land: SOFT_LANDING,
      tuck: {
        pitch: 10,
        joints: {
          // Level thighs under a trunk that leans a little over them.
          leftUpperLeg: { flexion: 100 }, rightUpperLeg: { flexion: 100 }, ...bothKnees(110), ...AHEAD,
        },
      },
      contacts: (n, until) => SIDES.map((side) => ({
        effector: { type: "foot", side }, target: entered(side), start: `landed${n}`, ...until,
      })),
    });
  }

  /** What one kind of jump does beside the dip, the drive and the landing that all share. */
  interface IKind {
    /** The body as the feet leave; tall with the arms up when absent. */
    readonly leave?: Shape;

    /** The body halfway through the flight; the ones around it decide when absent. */
    readonly tuck?: Shape;

    /** The body as the feet land. */
    readonly land: Shape;

    /** What comes between the stand after the landing and the next jump. */
    readonly after?: readonly stagedExercise.IStage[];

    /** Where the feet bear after flight `n`; `until` is when they leave for the next one. */
    contacts(n: number, until: { end?: string }): readonly Contact[];
  }

  function jump(
    name: string,
    props: ISet,
    kind: IKind,
  ): IAutoMovieMotionHumanPlay {
    const { flight, absorb, recover, depth = 70, count } = props;
    const { leave = TALL, tuck, land, after = [], contacts } = kind;
    const dip: Shape = {
      pitch: 40,
      joints: {
        ...bothKnees(depth),
        ...bothArms({ flexion: -45, abduction: 5 }, 10),
      },
    };
    const taken: Shape = { pitch: 40, joints: { ...bothKnees(75), ...AHEAD } };
    const passing = (posture: Shape): stagedExercise.IPosition => ({
      posture,
      stop: false,
    });
    const half = { type: "part", of: flight, share: 0.5 } as const;
    return stagedExercise({
      name, set: props, lowers: "out", ends: "standing",
      rest: STOOD, effort: { posture: dip },
      after: [
        ...(tuck === undefined
          ? [{ name: "takeoff", length: flight, fixed: true as const, at: passing(leave) }]
          : [
              { name: "takeoff", length: half, fixed: true as const, at: passing(leave) },
              { name: "tucked", length: half, fixed: true as const, at: passing(tuck) },
            ]),
        { name: "landed", length: absorb, fixed: true, at: passing(land) },
        { name: "absorbed", length: recover, at: { posture: taken, stop: true } },
        ...after,
      ],
      contacts: () => [
        ...SIDES.map((side): Contact => ({ effector: { type: "foot", side }, end: "takeoff1" })),
        ...Array.from({ length: count }, (_, i) =>
          contacts(i + 1, i + 1 < count ? { end: `takeoff${i + 2}` } : {})).flat(),
      ],
      flights: (n) => ({ start: `takeoff${n}`, end: `landed${n}` }),
      balance: "free",
    });
  }

  /** A sole some metres ahead of where it was entered. */
  function beyond(
    side: AutoMovieHumanSide,
    metres: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: entered(side),
      axes: "heading",
      z: { metres },
    };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const STOOD: stagedExercise.IPosition = { posture: "entered" };

/** The arms level ahead, a counterweight for the hips. */
const AHEAD = bothArms({ flexion: 80, abduction: 5 }, 10);

/** The arms swung up with the drive. */
const THROWN = bothArms({ flexion: 150, abduction: 10 }, 10);

/** Hips, knees and trunk straight as the feet leave the floor. */
const TALL: Shape = { pitch: 5, joints: { ...bothKnees(5), ...THROWN } };

/** Knees that already give as the feet touch, the trunk a little ahead. */
const SOFT_LANDING: Shape = {
  pitch: 20,
  joints: { ...bothKnees(35), ...AHEAD },
};
