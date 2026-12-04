import type {
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTouchStance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import type { IHumanTouchStanceMoves } from "./IHumanTouchStanceMoves";
import { chooseHumanTouchStance } from "./chooseHumanTouchStance";
import { prepareCheckHumanReach } from "../../compose/internal/prepareCheckHumanReach";
import { prepareHumanLeanInto } from "../../compose/internal/prepareHumanLeanInto";
import { prepareHumanRangeDegrees } from "../../compose/internal/prepareHumanRangeDegrees";
import { prepareMotionHumanTouchStanceMoves } from "./prepareMotionHumanTouchStanceMoves";
import { prepareMotionHumanTouchStancePrimitives } from "./prepareMotionHumanTouchStancePrimitives";

/*
 * What the body behind the arm does so a hand reaches a region its arm alone
 * does not: the shoulder girdle lifted and a rise onto the toes for a region
 * above the shoulder, then a lean from the hips for what is still beyond the
 * arm.
 *
 * A person reaching up to a taller person's face, or to a shelf, lifts the
 * shoulder with the arm (the scapula turns up as the arm is raised, Inman,
 * Saunders and Abbott 1944) and then raises the heels, because leaning forward
 * lowers the shoulder and takes it away from a place above it. Each moves by
 * the least angle that brings the wrist within the kept share of the arm, and
 * no further than the shoulder needs to come level with the wrist or than its
 * limit (`GIRDLE`, `RAISE`). What remains is leaned into
 * (`AutoMovieMotionHumanLeanInto`). A region off to the side that the forward
 * lean leaves out of reach is turned toward first: the trunk twists about its
 * long axis by the heading's angle to the line from the shoulder to the wrist,
 * shared by the lumbar and thoracic spine within their twist ranges, as a
 * person turns the chest toward a hand reaching across the body. The lean,
 * solved again on the turned trunk, refuses a region still out of reach at its
 * limit. Two hands' regions off to one side (`faces`) are turned toward from
 * the start, the leaned trunk facing their middle from the shoulders, the turn
 * and the lean solved together to their fixed point, so both arms reach from
 * that side and neither crosses the body.
 */

/*
 * Solve the stance of a stroke.
 * Parameter props: The body, the standing posture, the feet, the hand, the share
 * and the wrist's goal.
 * Returns: The stance.
 * When the wrist is beyond the kept share at the
 * lean's limit, on the first read of the lean.
 */
export function solveHumanTouchStance(
  props: IAutoMovieMotionHumanTouchStance.IProps,
): IAutoMovieMotionHumanTouchStance.IStance {
  const { body, standing, feet } = props;
  const shoulder: "leftShoulder" | "rightShoulder" =
    props.side === "left" ? "leftShoulder" : "rightShoulder";
  const limb: "leftArm" | "rightArm" =
    props.side === "left" ? "leftArm" : "rightArm";
  const {
    moved,
    twisted,
    toward,
    angleTo,
    shoulders,
    planted,
  }: IHumanTouchStanceMoves = prepareMotionHumanTouchStanceMoves({
    props,
    body,
    feet,
    shoulder,
  });

  // The worst of the stroke's start, middle and end on a posture: how far
  // the wrist lies beyond the kept share, and how far above the shoulder.
  const probes: readonly number[] = props.fixed === true ? [0] : [0, 0.5, 1];
  const checked: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, limb);
  function reach(posture: IAutoMovieMotionHumanPosture): IReach {
    let worst: IReach = { beyond: -Infinity, above: 0 };
    for (const ratio of probes) {
      const wrist: IAutoMovieVector3 = props.wrist(posture, ratio);
      const check: IAutoMovieMotionHumanReach.ICheck = checked(posture, wrist);
      const beyond: number = check.distance - props.share * check.length;
      if (beyond > worst.beyond)
        worst = { beyond, above: wrist.y - check.root.y };
    }
    return worst;
  }

  // The girdle first, as it rises with the arm, then the heels.
  const maximumGirdle: number = prepareHumanRangeDegrees(shoulder, "abduction")(
    HUMAN_TOUCH_STANCE_GIRDLE,
  );
  const move: ReturnType<IHumanTouchStanceMoves["moved"]> = moved(feet);
  const girdle: number = least(maximumGirdle, (degrees: number): IReach =>
    reach(move(standing, degrees, 0)),
  );
  const raise: number =
    feet === undefined
      ? 0
      : least(HUMAN_TOUCH_STANCE_RAISE, (degrees: number): IReach =>
          reach(move(standing, girdle, degrees)),
        );

  const upright: IAutoMovieMotionHumanPosture = move(standing, girdle, raise);
  const leanOn: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanLeanInto.ILean = prepareHumanLeanInto({
    body,
    ...(props.balance === true ? { balance: true } : {}),
    side: props.side,
    share: props.share,
    wrist: props.wrist,
    ...(props.arm === undefined ? {} : { arm: props.arm }),
    refuse: props.refuse,
  });

  // Two hands' regions off to one side are faced first (`faces`): the trunk
  // turns toward their middle from the pelvis, so both arms reach from that
  // side. Otherwise the stance is chosen between two candidates in this
  // order (`choose`): the forward lean, then the lean on a trunk turned
  // toward a wrist off to the side, by the heading's angle to the line from
  // the shoulder to the wrist; the turned lean refuses what is still out of
  // reach.
  function leaned(turned: number): ITurned {
    const on: IAutoMovieMotionHumanPosture = twisted(upright, turned);
    const solved: IAutoMovieMotionHumanLeanInto.ILean = leanOn(on);
    return { turn: turned, lean: solved, arrival: solved.pitch(on, 0) };
  }
  const first: ITurned =
    props.faces !== undefined
      ? leaned(angleTo(upright, upright.root, props.faces))
      : chooseHumanTouchStance<Facing, ITurned>({
          candidates: ["ahead", "turned"],
          reach: (facing: Facing): ITurned =>
            leaned(facing === "ahead" ? 0 : toward(upright)),
        });
  let turn: number = first.turn;
  let lean: IAutoMovieMotionHumanLeanInto.ILean = first.lean;
  let arrival: number = first.arrival;
  // The lean pitches the trunk along the pelvis's heading, not the turned
  // chest's, so the shoulders it carries forward see the two regions'
  // middle off to the side again: a disarm's leaned shoulders saw it at 40
  // degrees when the trunk had turned 18 toward it from the pelvis, and
  // the far arm crossed the chest. The turn is therefore the one the
  // leaned body faces the middle with, a fixed point of turning and
  // leaning (successive substitution), read from the shoulders' middle.
  if (props.faces !== undefined)
    for (let pass: number = 0; pass < FACING; ++pass) {
      const leaned: IAutoMovieMotionHumanPosture = lean.tip(
        twisted(upright, turn),
        arrival,
      );
      const next: number = angleTo(leaned, shoulders(leaned), props.faces);
      if (Math.abs(next - turn) <= SETTLED) break;
      const on: IAutoMovieMotionHumanPosture = twisted(upright, next);
      turn = next;
      lean = leanOn(on);
      arrival = lean.pitch(on, 0);
    }
  const risen: IAutoMovieMotionHumanPosture = twisted(upright, turn);
  const leaning: boolean =
    arrival > 0 ||
    probes
      .slice(1)
      .some((ratio: number): boolean => lean.pitch(risen, ratio) > 0);
  const tipped: IAutoMovieMotionHumanPosture = lean.tip(risen, arrival);
  const reached: IAutoMovieMotionHumanPosture =
    feet !== undefined && raise > 0
      ? planted(feet)(tipped, raise)
      : leaning
        ? { ...tipped, root: prepareLowerHumanPosture(body)()(tipped).root }
        : risen;
  return {
    girdle,
    raise,
    leaning,
    risen,
    reached,
    primitives: prepareMotionHumanTouchStancePrimitives({
      props,
      body,
      feet,
      girdle,
      raise,
      turn,
      leaning,
      lean,
      arrival,
      moved,
      twisted,
      planted,
    }),
  };
}

/*
 * The most the heels rise, degrees (provisional, the kiss law's limit: past
 * it the foot stands on the toes' tips).
 */
const HUMAN_TOUCH_STANCE_RAISE: number = 35;

/*
 * The share of the shoulder girdle's range of elevation a reach lifts it by
 * at most (provisional: Inman, Saunders and Abbott 1944 give the scapula a
 * third of the arm's elevation; the share was not read from a source).
 */
const HUMAN_TOUCH_STANCE_GIRDLE: AutoMovieMotionHumanRangeLevel = "half";

/*
 * The two facings a one-handed stance is chosen between.
 */
type Facing = "ahead" | "turned";

/*
 * A stance's trunk turn and the lean solved on it.
 */
interface ITurned {
  /*
   * The trunk's turn, degrees.
   */
  turn: number;

  /*
   * The lean on the turned trunk.
   */
  lean: IAutoMovieMotionHumanLeanInto.ILean;

  /*
   * The lean's pitch at the stroke's start.
   */
  arrival: number;
}

/*
 * The most turn-and-lean passes a two-handed facing takes before it keeps its
 * last turn (provisional).
 */
const FACING: number = 6;

/*
 * The change of turn below which a facing has settled, degrees (provisional).
 */
const SETTLED: number = 0.5;

/*
 * A wrist's place against the arm on a posture, metres: beyond the kept share
 * of the arm's length, and above the shoulder joint.
 */
interface IReach {
  /*
   * How far the wrist lies beyond the kept share; not positive within it.
   */
  beyond: number;

  /*
   * How far the wrist lies above the shoulder joint; negative below it.
   */
  above: number;
}

/*
 * The least angle of one freedom that closes a reach upward, degrees: 0 when
 * the wrist is within the share, not above the shoulder, or no nearer at the
 * limit; the limit when even it leaves the wrist beyond the share and above the
 * shoulder; otherwise the bisected angle at which the wrist comes within the
 * share, or, when the limit does not bring it there, at which the shoulder
 * comes level with the wrist, since above that the freedom would take the
 * shoulder away again.
 */
function least(limit: number, at: (degrees: number) => IReach): number {
  const none: IReach = at(0);
  if (none.beyond <= 0 || none.above <= 0) return 0;
  const top: IReach = at(limit);
  if (top.beyond >= none.beyond) return 0;
  function enough(reach: IReach): boolean {
    return top.beyond <= 0 ? reach.beyond <= 0 : reach.above <= 0;
  }
  if (!enough(top)) return limit;
  let low: number = 0;
  let high: number = limit;
  while (high - low > 0.01) {
    const middle: number = (low + high) / 2;
    if (enough(at(middle))) high = middle;
    else low = middle;
  }
  return high;
}
