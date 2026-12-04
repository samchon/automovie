import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkLocomoteSwingsSwing } from "../../compose/locomotion/IWalkLocomoteSwingsSwing";
import { type IWalkReachPelvis } from "../../compose/locomotion/IWalkReachPelvis";
import type { IWalkStepsPlanResult } from "../../compose/locomotion/IWalkStepsPlanResult";
import { WALK_LEG_ROCKER } from "../../compose/locomotion/WALK_LEG_ROCKER";
import { prepareWalkReachGround } from "../../compose/locomotion/prepareWalkReachGround";
import { prepareWalkReachPelvis } from "../../compose/locomotion/prepareWalkReachPelvis";
import { walkRootDistalShare } from "../../compose/locomotion/walkRootDistalShare";

/*
 * Limit the walking pelvis's rise above the two adjacent double-support
 * heights.
 * Parameter plan: The original alternating footfalls, amounts and unlowered root.
 * Parameter body: The performer's segment masses and measured leg length.
 * Parameter lift: Swing ankle height expressed in hip heights.
 * Parameter pelvis: The three pelvic joint angles at an action second, in degrees.
 * Parameter claim: The existing two-link knee-floor bound for this body.
 * Returns: The original horizontal root with its walking height bounded by both
 * planted legs and a reader of each landing's residual claim.
 */
export function prepareWalkSupportHeight(
  plan: Pick<IWalkStepsPlanResult, "stances" | "end" | "foot" | "root" | "yaw" | "amount">,
  body: IAutoMovieMotionHumanBody,
  lift: number,
  pelvis: (t: number) => readonly [number, number, number],
  claim: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  swings: readonly IWalkLocomoteSwingsSwing[],
): ISupport {
  const times: number[] = plan.stances
    .map(
      (
        stance: IAutoMovieMotionHumanWalkSteps.IPlan["stances"][number],
      ): number => stance.start,
    )
    .filter((time: number): boolean => time > 0)
    .sort((a: number, b: number): number => a - b);
  times.unshift(0);
  times.push(plan.end);

  // Perry and Burnfield report a 4–5 cm whole-body vertical excursion.
  const rise: number =
    (0.04 + 0.05) / 2 -
    walkRootDistalShare(body) * lift * body.measure.hipHeight;
  const pelvisAt: ReturnType<typeof prepareWalkReachPelvis> =
    prepareWalkReachPelvis(body);
  const ground: ReturnType<typeof prepareWalkReachGround> =
    prepareWalkReachGround(body);
  function feetAt(
    t: number,
  ): Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  > {
    return { left: plan.foot("left", t), right: plan.foot("right", t) };
  }
  function support(t: number): number {
    const feet: ReturnType<typeof feetAt> = feetAt(t);
    const raw: IAutoMovieVector3 = plan.root(t);
    const hips: readonly [number, number, number] = pelvis(t);
    const frame: IWalkReachPelvis = pelvisAt(raw, plan.yaw(t), hips, feet);
    const amount: number = plan.amount(t);
    return ground(
      raw,
      frame,
      feet,
      {},
      WALK_LEG_ROCKER * amount,
      undefined,
      {},
      undefined,
      {},
      amount,
    ).root.y;
  }
  // Each double-support height is a constant of the schedule, settled once
  // as the walk is planned.
  const knots: readonly IKnot[] = times.map(
    (time: number): IKnot => ({ time, height: support(time) }),
  );
  const duration: number = plan.end;
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!.time,
      "next",
    );
  const rootAt: ISupport["root"] = (t: number, film?: number): IAutoMovieVector3 => {
    const root: IAutoMovieVector3 = plan.root(t, film);
    const amount: number = plan.amount(t);
    if (amount === 0 || t < knots[0]!.time || t >= duration) return root;
    const place: number = segment(t);
    const start: IKnot = knots[place]!;
    const end: IKnot = knots[place + 1]!;
    const u: number = (t - start.time) / (end.time - start.time);
    if (u === 0)
      return {
        ...root,
        y: root.y - amount * Math.max(0, root.y - start.height),
      };
    const through: number = u * u * (3 - 2 * u);
    const limit: number =
      start.height +
      (end.height - start.height) * through +
      rise * Math.sin(Math.PI * u) ** 2;
    return { ...root, y: root.y - amount * Math.max(0, root.y - limit) };
  };
  // Each footfall's residual lowering is read directly from the stance it
  // lands in at its heel strike, which a swing's departure velocity,
  // clearance and middle path cannot affect: one scalar per footfall,
  // settled once as the walk is planned.
  // Each footfall's lowering, in the stances' order.
  const landings: readonly ILanding[] = plan.stances.flatMap(
    (
      stance: IAutoMovieMotionHumanWalkSteps.IPlan["stances"][number],
    ): ILanding[] => {
      if (stance.start <= 0) return [];
      const feet: ReturnType<typeof feetAt> = feetAt(stance.start);
      const frame: IWalkReachPelvis = pelvisAt(
        rootAt(stance.start),
        plan.yaw(stance.start),
        pelvis(stance.start),
        feet,
      );
      return [
        {
          side: stance.side,
          time: stance.start,
          lowering: claim(
            frame.hips[stance.side],
            feet[stance.side].placement.ankle,
          ),
        },
      ];
    },
  );
  const lowering: Record<AutoMovieHumanSide, (number | undefined)[]> = {
    left: [],
    right: [],
  };
  // A second two footfalls of one side land at is the later one's.
  for (const { side, place, on } of swings) {
    let selected: ILanding | undefined;
    for (let i: number = landings.length - 1; i >= 0; --i) {
      const landing: ILanding = landings[i]!;
      if (landing.side !== side || landing.time !== on) continue;
      selected = landing;
      break;
    }
    lowering[side][place] = selected?.lowering;
  }
  return { root: rootAt, lowering };
}

/*
 * A double support's second and the pelvis's height there.
 */
interface IKnot {
  time: number;
  height: number;
}

/*
 * A footfall's foot, the second it lands at and its residual lowering.
 */
interface ILanding {
  side: AutoMovieHumanSide;
  time: number;
  lowering: number;
}

/*
 * Walking pelvis height and the approaching ankle's claim at touchdown.
 */
interface ISupport {
  /*
   * The scheduled horizontal path at its contact-constrained height.
   */
  root: IWalkStepsPlanResult["root"];

  /*
   * Residual lowering at each footfall, metres, in its foot's schedule.
   */
  lowering: Readonly<Record<AutoMovieHumanSide, readonly (number | undefined)[]>>;
}
