import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import type { IExerciseMachine } from "../../../internal/exercise/IExerciseMachine";
import { exerciseClock } from "../../../internal/exercise/exerciseClock";
import { machineParts } from "../../../internal/exercise/machineParts";
import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { entered } from "../../../internal/exercise/stations/entered";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Sets on machines whose joints move with the body.
 *
 * | Exercise | The body | What moves |
 * | --- | --- | --- |
 * | `pulldown` | sits, leaning back a little | a bar from overhead to the upper chest |
 * | `seatedRow` | sits upright | a handle from straight arms to the stomach |
 * | `pushdown` | stands upright | the forearms, over elbows at the sides |
 * | `facePull` | stands with soft knees | a rope from straight arms to the face |
 * | `legPress` | leans back in a seat | a plate under both feet |
 * | `legCurl` | lies on its front or sits | the shanks, bending the knees |
 *
 * Every set lifts the weight first: repetition `n` rises from `concentricStart<n>` to `top<n>`
 * and comes back from `eccentricStart<n>` to `bottom<n>`. The travels of the machine's joints
 * are the depth of the movement: the hands or the feet stay on what moves, and the body
 * follows. State them for the performer's size and the machine's.
 */
export namespace AutoMovieMotionHumanMachine {
  /** A set at a machine. */
  export interface ISet extends repeatedExercise.IRepetition {
    /** The machine's subject. */
    on: string;

    /**
     * Seconds to take the handles, in the first half, and to bring the machine to the start of
     * the first repetition, in the second.
     *
     * @exclusiveMinimum 0
     */
    enter: number;
  }

  /** A set in which the hands move the machine. */
  export interface IHandled extends ISet {
    /** The handle each hand holds; both name the same one when they share it. */
    hands: IAutoMovieMotionHumanGymMachine.ISideSites;

    /** The joints of the machine that move, such as the draw of a cable and its aim. */
    travels: readonly IExerciseMachine.ITravel[];
  }

  /** A set of pulldowns. */
  export interface IPulldown extends IHandled {
    /**
     * Degrees the trunk leans back through the set; 15 when absent.
     *
     * @minimum 0
     * @maximum 30
     */
    lean?: number;
  }

  /** A set of leg presses. */
  export interface ILegPress extends ISet {
    /** The seat the performer already sits on. */
    seat: string;

    /** The place of each sole on the plate, where the feet already are. */
    feet: IAutoMovieMotionHumanGymMachine.ISideSites;

    /** The handles beside the seat; the arms stay as they are when absent. */
    hands?: IAutoMovieMotionHumanGymMachine.ISideSites;

    /** The joints of the machine that move, such as the slide of the plate. */
    travels: readonly IExerciseMachine.ITravel[];
  }

  /** A set of leg curls. */
  export interface ILegCurl extends ISet {
    /** The hinge of the arm that the shanks move, whose axis lies at the knees. */
    lever: string;

    /**
     * Degrees the knees are bent at the start, which is how the arm stands at rest, and at the
     * effort. The arm turns by the difference.
     */
    knees: { start: number; effort: number };

    /** How the body rests on the machine. */
    body: IProne | ISeated;

    /** The handles of the machine; the arms stay as they are when absent. */
    hands?: IAutoMovieMotionHumanGymMachine.ISideSites;
  }

  /** On the front, with the knees at the end of the pad. */
  export interface IProne {
    type: "prone";

    /**
     * The middle of the pad's end, +Y out of the pad. Stage the performer before it, facing
     * along the pad.
     */
    pad: IAutoMovieMotionFrameTargetSite;
  }

  /** On a seat, where the performer already sits. */
  export interface ISeated {
    type: "seated";

    /** The pad behind the back, +Y out of it. */
    back: IAutoMovieMotionFrameTargetSite;

    /** Degrees that pad leans back from upright; the trunk is upright when absent. */
    lean?: number;
  }

  /**
   * Pull a bar from overhead down to the upper chest, with the elbows toward the sides.
   *
   * The performer sits before the machine with both feet on the floor.
   *
   * @param props The set, the handles, the joints that move and the lean.
   * @returns The set, decided at the last `top<n>`. It ends seated.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/
   */
  export function pulldown(props: IPulldown): IAutoMovieMotionHumanPlay {
    return seated("pulldown", props, props.lean ?? 15);
  }

  /**
   * Pull a handle to the stomach with an upright trunk and the elbows close to the ribs.
   *
   * The performer sits before the machine. The feet stay where they are, on the floor or on
   * the machine's plates.
   *
   * @param props The set, the handles and the joints that move.
   * @returns The set, decided at the last `top<n>`. It ends seated.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/48/seated-row/
   */
  export function seatedRow(props: IHandled): IAutoMovieMotionHumanPlay {
    return seated("seatedRow", props, 0);
  }

  /**
   * Press a handle down from a high pulley by straightening the elbows at the sides.
   *
   * @param props The set, the handles and the joints that move.
   * @returns The set, decided at the last `top<n>`. It ends standing.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pressdown/
   */
  export function pushdown(props: IHandled): IAutoMovieMotionHumanPlay {
    return standing("pushdown", props, 0, towardHip);
  }

  /**
   * Pull a rope to the face with the elbows out at the height of the shoulders.
   *
   * @param props The set, the ends of the rope and the joints that move.
   * @returns The set, decided at the last `top<n>`. It ends standing.
   * @see https://www.nasm.org/resource-center/exercise-library/face-pull
   */
  export function facePull(props: IHandled): IAutoMovieMotionHumanPlay {
    return standing("facePull", props, SOFT, () => ({ type: "level" }));
  }

  /**
   * Press a plate away with both feet by straightening the hips and the knees.
   *
   * The performer already sits against the back of the seat with both feet on the plate, and
   * keeps that posture above the hips.
   *
   * @param props The set, the seat, the plate, the handles and the joints that move.
   * @returns The set, decided at the last `top<n>`. It ends seated.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/
   */
  export function legPress(props: ILegPress): IAutoMovieMotionHumanPlay {
    const { on, seat, feet, release, manner } = props;
    const clock = exerciseClock({ ...props, lowers: "back" });
    const machine = machineParts(props, clock, {
      leaves: release !== undefined,
    });
    const site = (name: string): IAutoMovieMotionFrameTargetSite => ({
      type: "site",
      entity: on,
      site: name,
    });
    return {
      name: "legPress",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "seat", operation: "ride" },
        parts: machine.parts,
        policy: { decisive: clock.decisive },
      },
      binding: {
        timing: {
          phases: clock.phases,
          names: clock.names,
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          seat: AutoMovieMotionHumanBase.ride<string>({
            site: site(seat),
            posture: "seat",
            feet: { left: site(feet.left), right: site(feet.right) },
          }),
        },
        groups: machine.groups,
      },
    };
  }

  /**
   * Bend both knees against a padded roller, lying on the front or sitting.
   *
   * On the front the performer kneels onto the end of the pad and lies down along it over
   * `enter`, and stands up again over `release`. In a seat the feet leave the floor and come
   * back to it.
   *
   * @param props The set, the arm of the machine, the bend of the knees and how the body rests.
   * @returns The set, decided at the last `top<n>`. After a `release` it ends standing, or
   *   seated where it was entered seated.
   * @see https://www.nasm.org/resource-center/exercise-library/lying-leg-curl
   * @see https://www.nasm.org/resource-center/exercise-library/seated-leg-curl
   */
  export function legCurl(props: ILegCurl): IAutoMovieMotionHumanPlay {
    const { on, lever, knees, body, hands, release } = props;
    const machine: IExerciseMachine = {
      on,
      hands,
      travels: [{ joint: lever, effort: knees.effort - knees.start }],
    };
    const planted = (from: string, back: string): Contact[] => SIDES.flatMap((
      side,
    ): Contact[] => [
      { effector: { type: "foot", side }, end: from },
      ...(release === undefined ? [] : [{ effector: { type: "foot" as const, side }, target: entered(side), start: back }]),
    ]);
    const common = {
      name: "legCurl",
      set: props,
      lowers: "back",
      balance: "free",
      layers: (clock: exerciseClock.IClock) =>
        machineParts(machine, clock, { leaves: release !== undefined }),
    } as const;
    if (body.type === "seated") {
      const { back, lean = 0 } = body;
      // Level thighs under a trunk that leans back.
      const bent = (flexion: number): stagedExercise.IPosition => ({
        posture: {
          pitch: -lean,
          joints: { ...FLAT, ...bothHips(90 - lean), ...bothKnees(flexion) },
        },
      });
      return stagedExercise({
        ...common,
        ends: "seated",
        rest: bent(knees.start),
        effort: bent(knees.effort),
        contacts: ({ first, closes }) => [
          ...planted("entering", "leaving"),
          { effector: { type: "pelvis", point: "seat" } },
          {
            effector: { type: "back" },
            target: back,
            start: first,
            ...(release === undefined ? {} : { end: closes }),
          },
        ],
      });
    }
    const flat = (flexion: number): stagedExercise.IPosition =>
      ({
        posture: {
          pitch: 90,
          joints: { ...FLAT, ...bothHips(0), ...bothKnees(flexion) },
        },
      });
    /** On the pad, ahead of its end by lengths of the performer's own body. */
    const along = (
      x: number,
      z?: IAutoMovieMotionFrameTargetProportional.ILength["shares"],
    ): IAutoMovieMotionFrameTarget => ({
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from: body.pad, shares: { hipHalfWidth: x } },
      y: { from: body.pad },
      z: { from: body.pad, ...(z === undefined ? {} : { shares: z }) },
    });
    const lain = {
      start: "entering",
      ...(release === undefined ? {} : { end: "leaving" }),
    };
    return stagedExercise({
      ...common, ends: release === undefined ? "lying" : "standing",
      rest: flat(knees.start), effort: flat(knees.effort),
      // The shanks still hang before the end of the pad.
      entering: flat(90), leaving: flat(90),
      contacts: () => [
        ...planted("entering", "leaving"),
        ...SIDES.map((side): Contact => ({
          effector: { type: "knee", side }, target: along(side === "left" ? 1 : -1), ...lain,
        })),
        // A thigh and three quarters of the trunk ahead of the knees.
        { effector: { type: "chest" }, target: along(0, { thigh: 1, shoulderHeight: 0.75, hipHeight: -0.75 }), ...lain },
      ],
    });
  }

  /** Pull with both arms from a seat. */
  function seated(
    name: string,
    props: IHandled,
    lean: number,
  ): IAutoMovieMotionHumanPlay {
    const sits: stagedExercise.IPosition = {
      posture: { pitch: -lean, joints: FLAT },
    };
    return stagedExercise({
      name,
      set: props,
      layers: moves(props, towardHip),
      lowers: "back",
      ends: "seated",
      balance: "free",
      rest: sits,
      effort: sits,
      contacts: () => [...FEET, { effector: { type: "pelvis", point: "seat" } }],
    });
  }

  /** Move both arms over feet that stand still. */
  function standing(
    name: string, props: IHandled, knees: number, elbow: machineParts.ISet["elbow"],
  ): IAutoMovieMotionHumanPlay {
    const stands: stagedExercise.IPosition = {
      posture: { pitch: 0, joints: { ...FLAT, ...bothKnees(knees) } },
    };
    return stagedExercise({
      name,
      set: props,
      layers: moves(props, elbow),
      lowers: "back",
      ends: "standing",
      rest: stands,
      effort: stands,
      contacts: () => FEET,
    });
  }

  /** The machine that the hands of a set hold. */
  function moves(
    props: IHandled,
    elbow: machineParts.ISet["elbow"],
  ): NonNullable<stagedExercise.IProps["layers"]> {
    return (clock) => machineParts(props, clock, {
      leaves: props.release !== undefined,
      ...(elbow === undefined ? {} : { elbow }),
    });
  }

  /** Both thighs alike against the trunk. */
  function bothHips(flexion: number): Shape["joints"] {
    return { leftUpperLeg: { flexion }, rightUpperLeg: { flexion } };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Both feet stay where they were entered. */
const FEET: readonly Contact[] = SIDES.map((side) => ({
  effector: { type: "foot", side },
}));

/** The trunk in its own rest, neither bent nor arched. */
const FLAT: Shape["joints"] = { spine: { flexion: 0 }, chest: { flexion: 0 } };

/** Degrees a joint is bent that is not locked. */
const SOFT = 15;

/** An elbow that points to the hip of its own side stays beside the trunk. */
function towardHip(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanReach.IElbow {
  return { type: "pole", target: { type: "place", name: "hipSeat", side } };
}
