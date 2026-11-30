import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/*
 * The dunk's discipline data: its skill ranges, placements and the postures
 * its stances stay nearest (`dunk`).
 */
export namespace DunkData {
  /*
   * The centre-of-mass rise of a running jump, metres: a novice's
   * countermovement jump (0.40 m, physically active male students, Markovic
   * et al. 2004, J Strength Cond Res 18:551) to an elite player's running
   * vertical (0.89 m, the NBA Draft Combine's mean maximum vertical leap).
   */
  export const RISE: IAutoMovieMotionHumanVariation.IRange = {
    key: "dunk.rise",
    novice: 0.4,
    elite: 0.89,
    unit: "m",
    source: {
      type: "cited",
      citation:
        "Markovic et al. 2004, J Strength Cond Res 18:551 (novice CMJ); NBA Draft Combine maximum vertical leap mean (elite)",
    },
  };

  /*
   * The take-off's seconds on the floor, split at the deepest load: a
   * two-foot jump stop's braking and push (0.12 and 0.13), a one-foot
   * stride's (0.08 and 0.09). Vint and Hinrichs 1996 (J Appl Biomech 12:338)
   * compare one- and two-foot running jumps without the dunk's ball.
   */
  export const STOP_BRAKE: IAutoMovieMotionHumanVariation.IRange = seconds(
    "dunk.stop.brake",
    0.12,
    "the braking time of a two-foot jump-stop take-off in measured dunks",
  );
  export const STOP_PUSH: IAutoMovieMotionHumanVariation.IRange = seconds(
    "dunk.stop.push",
    0.13,
    "the propulsive time of a two-foot jump-stop take-off in measured dunks",
  );
  export const STRIDE_BRAKE: IAutoMovieMotionHumanVariation.IRange = seconds(
    "dunk.stride.brake",
    0.08,
    "the braking time of a one-foot stride take-off in measured dunks",
  );
  export const STRIDE_PUSH: IAutoMovieMotionHumanVariation.IRange = seconds(
    "dunk.stride.push",
    0.09,
    "the propulsive time of a one-foot stride take-off in measured dunks",
  );

  /*
   * Seconds from the ball's release above the ring to the hands on it, the
   * time the ball takes through the opening.
   */
  export const THROW: IAutoMovieMotionHumanVariation.IRange = seconds(
    "dunk.throw",
    0.1,
    "the release-to-grip interval in measured dunks",
  );

  /*
   * Seconds of the landing's give and recovery.
   */
  export const ABSORB: IAutoMovieMotionHumanVariation.IRange = seconds(
    "dunk.absorb",
    0.35,
    "the duration of a dunk landing's give and recovery",
  );

  /*
   * Every range the discipline declares.
   */
  export const RANGES: readonly IAutoMovieMotionHumanVariation.IRange[] = [
    RISE,
    STOP_BRAKE,
    STOP_PUSH,
    STRIDE_BRAKE,
    STRIDE_PUSH,
    THROW,
    ABSORB,
  ];

  /*
   * How far the apex clears the hang's height, metres, so the hands meet the
   * ring just after the top of the arc, as a dunker grabs it on the way down
   * (provisional, missing: the root's height at the ring contact against its
   * apex in measured dunks).
   */
  export const APEX: number = 0.04;

  /*
   * The least seconds the rise before the release may last.
   */
  export const MIN_RISE: number = 0.05;

  /*
   * The ball's centre above the ring's opening at the release, metres: a
   * size-7 ball's radius (0.12 m, FIBA Official Basketball Rules, Equipment
   * 3.4.1) and a ball's clearance of the metal (provisional).
   */
  export const LIFT: number = 0.25;

  /*
   * How far below the opening the throw aims, metres: through the net's depth
   * (0.40 to 0.45 m, FIBA Basketball Equipment 2.4).
   */
  export const NET: number = 0.45;

  /*
   * Seconds a dunker hangs from the ring when the scene states none, and the
   * least a slap of the ring holds it (provisional, missing: measured hang and
   * slap durations).
   */
  export const HANG: number = 0.4;
  export const SLAP: number = 0.1;

  /*
   * How far toward the court the root hangs from the grip, and how much
   * farther the feet land, metres (provisional, missing: hang and landing
   * places in measured dunks).
   */
  export const HANG_OUT: number = 0.15;
  export const LAND_OUT: number = 0.2;

  /*
   * The let-go's push off the ring, as an apex above the hang, metres
   * (provisional).
   */
  export const PUSH_OFF: number = 0.02;

  /*
   * How far the root sinks below its standing height at the landing's deepest
   * give, metres (provisional, missing: dunk landing kinematics; drop landings
   * flex the knees 60 to 80 degrees, Self and Paine 2001, Med Sci Sports
   * Exerc 33:1338).
   */
  export const CROUCH: number = 0.15;

  /*
   * The landing feet's spacing across the court line, metres (provisional).
   */
  export const FEET_APART: number = 0.3;

  /*
   * The postures the stances stay nearest, clinical degrees (flexion,
   * abduction, twist): the loaded and extended jump-stop plant, the hang with
   * the legs relaxed, the landing's give and the upright recovery.
   */
  export const LOADED: Pose = legs(25, [60, 70], [60, 70]);
  export const EXTENDED: Pose = legs(5, [5, 5], [5, 5]);
  export const HANGING: Pose = legs(0, [15, 25], [15, 25]);
  export const LANDING: Pose = legs(20, [55, 65], [55, 65]);
  export const UPRIGHT: Pose = { pitch: 0, roll: 0, joints: {} };

  /*
   * A stride take-off's posture on its plant foot: loaded, the plant leg
   * flexed (hip 45, knee 50) as the swing leg comes through (hip 30, knee 70);
   * at the take-off, the plant leg extended (hip and knee 5) as it leaves the
   * floor and the swing knee driven up (hip 80, knee 90), the free leg's drive
   * of a one-foot running jump (Vint and Hinrichs 1996).
   */
  export function driven(plant: AutoMovieHumanSide, extended: boolean): Pose {
    const planted: readonly [number, number] = extended ? [5, 5] : [45, 50];
    const swing: readonly [number, number] = extended ? [80, 90] : [30, 70];
    return plant === "left"
      ? legs(extended ? 5 : 15, planted, swing)
      : legs(extended ? 5 : 15, swing, planted);
  }
}

/*
 * A stance's preferred posture.
 */
type Pose = NonNullable<IAutoMovieMotionHumanBase.IHangStance["prefer"]>;

/*
 * A forward tilt with each leg's hip and knee flexion.
 */
function legs(
  pitch: number,
  left: readonly [hip: number, knee: number],
  right: readonly [hip: number, knee: number],
): Pose {
  return {
    pitch,
    roll: 0,
    joints: {
      leftUpperLeg: [left[0], 0, 0],
      leftLowerLeg: [left[1], 0, 0],
      rightUpperLeg: [right[0], 0, 0],
      rightLowerLeg: [right[1], 0, 0],
    },
  };
}

/*
 * A provisional range of seconds, the same for every skill until measured.
 */
function seconds(
  key: string,
  value: number,
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key,
    novice: value,
    elite: value,
    unit: "s",
    source: { type: "provisional", missing },
  };
}
