import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IWalkReachGround } from "./IWalkReachGround";
import { type IWalkReachPelvis } from "../locomotion/IWalkReachPelvis";
import { type IWalkReachStance } from "../locomotion/IWalkReachStance";
import { WALK_LEG_ROCKER } from "../locomotion/WALK_LEG_ROCKER";
import { WALK_REACH_CLAIM } from "../locomotion/WALK_REACH_CLAIM";
import { prepareWalkReachShort } from "../locomotion/prepareWalkReachShort";
import { prepareWalkReachStance } from "../locomotion/prepareWalkReachStance";
import { walkReachWeight } from "../locomotion/walkReachWeight";

/**
 * Settle the pelvis against the stances (`walkReach`): lower the root until
 * every bearing stance's claim on it is met, each stance held by
 * `walkReachStance`.
 * Parameter body: The body.
 * Parameter step: The hip's largest vertical step a frame of the caller's planned
 * trajectory, metres, which eases each leg's reach over a soft band
 * (`walkReachShort.prepare`); a hard reach when absent.
 * Returns: The pelvis and each stance as reached, read at:
 * root, the unconstrained root, world metres;
 * planned, the pelvis turned toward this stance (`pelvis`);
 * feet, each foot as scheduled;
 * claims, the lowering a foot claims in place of its faded stance's, metres;
 * rocker, the room under which a stance's heel begins to rise, degrees;
 * `walkLeg.ROCKER` when absent. A gait gives less while it starts and stops:
 * a foot that is not stepping keeps its heel down until its ankle can bend no
 * further.
 * tilt, the pelvis's tilt from upright under its settled heading, given
 * the unlowered root, that heading and the upright hip joints
 * (`walkReachHeld.tilt`): its world rotation and the hip joints it carries. A
 * caller that shows the pelvis tilted (a trunk tipped about the hips) gives
 * it, so the lowering is settled on the hip joints as shown; upright when
 * absent.
 * dorsal, each planted foot's dorsal limit, degrees, by the weight it
 * bears (`walkLeg.dorsal`); an unloaded foot's for a side absent.
 * solved, the root's lowering already solved for this instant in
 * preparation, metres; the stances are then placed under it with no root
 * search. Solved here when absent.
 * pitches, each foot's pitch its stance rule reached at this instant,
 * solved in preparation (`IGround.pitches`); a foot is then placed at it with
 * no search. Solved here for a side absent.
 * round, the weight, 0 to 1, of `walkReach.CLAIM` the claims round
 * over; the gait's amount for a walk, so a stance a walk starts or stops in
 * is lowered by its plain claim; the full width when absent.
 */
export function prepareWalkReachGround(
  body: IAutoMovieMotionHumanBody,
  step?: number,
): (
  root: IAutoMovieVector3,
  planned: IWalkReachPelvis,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
  claims?: Readonly<Partial<Record<AutoMovieHumanSide, number>>>,
  rocker?: number,
  tilt?: (
    root: IAutoMovieVector3,
    yaw: number,
    joints: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ) => IGroundTilt,
  dorsal?: Readonly<Partial<Record<AutoMovieHumanSide, number>>>,
  solved?: number,
  pitches?: Readonly<Partial<Record<AutoMovieHumanSide, number>>>,
  round?: number,
) => IWalkReachGround {
  const leftStance: ReturnType<typeof prepareWalkReachStance> =
    prepareWalkReachStance(body, "left");
  const rightStance: ReturnType<typeof prepareWalkReachStance> =
    prepareWalkReachStance(body, "right");
  const short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
    prepareWalkReachShort(body, step);
  return (
    root: IAutoMovieVector3,
    planned: IWalkReachPelvis,
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
    >,
    claims: Readonly<Partial<Record<AutoMovieHumanSide, number>>> = {},
    rocker: number = WALK_LEG_ROCKER,
    tilt?: (
      root: IAutoMovieVector3,
      yaw: number,
      joints: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    ) => IGroundTilt,
    dorsal: Readonly<Partial<Record<AutoMovieHumanSide, number>>> = {},
    solved?: number,
    pitches: Readonly<Partial<Record<AutoMovieHumanSide, number>>> = {},
    round: number = 1,
  ): IWalkReachGround => {
    const { yaw, pivots, hips: upright }: IWalkReachPelvis = planned;

    // The tilted hip joints translate uniformly with the lowering.
    const tilted: IGroundTilt | undefined = tilt?.(root, yaw, upright);
    const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> =
      tilted?.hips ?? upright;
    const left: ISide = sided(
      joints.left,
      feet.left,
      claims.left,
      leftStance(feet.left, yaw, pivots.left, rocker, dorsal.left),
      pitches.left,
    );
    const right: ISide = sided(
      joints.right,
      feet.right,
      claims.right,
      rightStance(feet.right, yaw, pivots.right, rocker, dorsal.right),
      pitches.right,
    );
    // The claims round over a width that comes in with the gait, as the
    // forefoot rocker does: a smooth maximum lies above the plain one wherever
    // its arguments are within the width of each other, so at full width it
    // would lower a quiet stance whose legs ask nothing (each knee a few
    // millimetres short of `walkReachShort.KNEE`). With no gait the lowering is
    // the plain maximum, so a walk opens and closes on the stance it stands in.
    const width: number = WALK_REACH_CLAIM * Math.min(1, Math.max(0, round));
    // The lowering is the one that asks for itself: the stances placed against
    // the hips it lowers claim exactly it. Lower hips raise a stance's heel
    // and its claim falls, so what a lowering leaves unclaimed changes sign
    // once between none and the first claim. Under the unlowered hips a
    // stretched leg stands at its straight knee, where the shank's lean turns
    // on a square root; the lowering that asks for itself keeps every knee
    // bent, so none of that reaches the root.
    const smooth: ((a: number, b: number) => number) | undefined =
      width === 0
        ? undefined
        : AutoMovieEngineMotionSampling.prepareSmoothMinimum(width);
    function asked(drop: number, l: boolean, r: boolean): number {
      const ofLeft: number = claim(short, left, l, drop);
      const ofRight: number = claim(short, right, r, drop);
      if (smooth === undefined) return Math.max(ofLeft, ofRight, 0);
      return -smooth(smooth(-ofLeft, -ofRight), 0);
    }
    function settle(l: boolean, r: boolean): number {
      const first: number = asked(0, l, r);
      if (first <= 0) return 0;
      // Without a participating stance, neither claim depends on drop.
      if (!l && !r) return first;
      // Hips lowered by the first claim claim no more than it, so `high` is
      // already the bracket's upper end; the doublings guard a claim that
      // rises with the lowering, as a stance the heel cannot relieve may.
      let high: number = first;
      let over: number = asked(high, l, r) - high;
      for (let k: number = 0; k < DOUBLINGS && over > 0; k++) {
        high *= 2;
        over = asked(high, l, r) - high;
      }
      if (over >= 0) return high;
      return AutoMovieEngineMath.bracketedRoot(
        (d: number): number => {
          if (d === 0) return first;
          if (d === high) return over;
          return asked(d, l, r) - d;
        },
        0,
        high,
        FINE,
      );
    }

    // A fading foot's weight is its share of the settled lowering, not a
    // factor on its claim: a stance trades its heel's rise for the hips'
    // lowering one for one, so over that trade a claim follows the lowering
    // at a slope of one and a factor a little under one on it would carry
    // the fixed point from one end of the trade to the other at once. The
    // lowering with the foot's whole claim and the lowering without it are
    // each well placed, and the weight runs between the two, continuous in
    // the weight by construction and theirs at its two ends.
    function settled(): number {
      let drop: number = 0;
      for (const r of kept(right))
        for (const l of kept(left))
          drop += part(left, l) * part(right, r) * settle(l, r);
      return drop;
    }
    const drop: number = solved ?? settled();
    return {
      yaw,
      root: { ...root, y: root.y - drop },
      hips: { left: lowered(left, drop), right: lowered(right, drop) },
      stances: {
        left: preparePlaced(left, drop),
        right: preparePlaced(right, drop),
      },
      ...(tilted === undefined ? {} : { pelvis: tilted.rotation }),
    };
  };
}

/**
 * One leg as the lowering reads it.
 */
interface ISide {
  /**
   * The hip joint under the unlowered root, world metres.
   */
  joint: IAutoMovieVector3;

  /**
   * Its foot's claim on the pelvis.
   */
  weight: number;

  /**
   * The lowering it claims in place of its stance's, metres.
   */
  named: number | undefined;

  /**
   * Whether its stance takes part in the root solve: a named swing claim, or a
   * foot with no stance weight, does not read its stance there.
   */
  bearing: boolean;

  /**
   * Its stance under a hip.
   */
  stance: (hip: IAutoMovieVector3, solved?: number) => IWalkReachStance;

  /**
   * Its pitch solved in preparation, degrees.
   */
  pitch: number | undefined;
}

/**
 * One leg from its scheduled foot and its claim.
 */
function sided(
  joint: IAutoMovieVector3,
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
  named: number | undefined,
  stance: ISide["stance"],
  pitch: number | undefined,
): ISide {
  const weight: number = walkReachWeight(foot);
  return {
    joint,
    weight,
    named,
    bearing: named === undefined && weight > 0,
    stance,
    pitch,
  };
}

/**
 * A leg's hip joint under a lowering, world metres.
 */
function lowered(
  { joint }: ISide,
  drop: number,
): IAutoMovieVector3 {
  return { x: joint.x, y: joint.y - drop, z: joint.z };
}

/**
 * A foot claims its stance's lowering, or `walkReach.CLAIM` under none when it
 * has no share in the lowering being solved.
 */
function claim(
  short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  side: ISide,
  shares: boolean,
  drop: number,
): number {
  if (side.named !== undefined) return side.named;
  if (!shares) return -WALK_REACH_CLAIM;
  return short(
    side.joint,
    side.stance(lowered(side, drop), side.pitch).end.ankle,
  );
}

/**
 * Whether a leg shares in each of the lowerings solved: a fading foot's is
 * solved without it and with it.
 */
function kept({ bearing, weight }: ISide): readonly boolean[] {
  return bearing && weight < 1 ? [false, true] : [bearing];
}

/**
 * A leg's factor on the lowering solved with or without its share.
 */
function part({ bearing, weight }: ISide, shares: boolean): number {
  return bearing && weight < 1 ? (shares ? weight : 1 - weight) : 1;
}

/**
 * A leg's stance at the final lowering: a bearing one placed once, any other
 * where it is read.
 */
function preparePlaced(side: ISide, drop: number): () => IWalkReachStance {
  const hip: IAutoMovieVector3 = lowered(side, drop);
  if (!side.bearing)
    return (): IWalkReachStance => side.stance(hip, side.pitch);
  const stance: IWalkReachStance = side.stance(hip, side.pitch);
  return (): IWalkReachStance => stance;
}

/**
 * A pelvis tilted from upright: its world rotation and the hips it carries.
 */
type IGroundTilt = {
  rotation: IAutoMovieQuaternion;
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;
};

/**
 * The width, metres, to which the root's lowering is solved: a nanometre, under
 * which its error adds less than a micrometre per second to a rate read over a
 * frame.
 */
const FINE: number = 1e-9;

/**
 * A cap on the doublings of the root's bracket past the first claim, a guard
 * and not a tolerance: claims that do not rise as the hips lower never enter
 * the loop (see `ground`), and 2⁸ = 256 times the first claim bounds the
 * guard's cost; a claim still over its lowering after them takes the bracket's
 * end as its lowering.
 */
const DOUBLINGS: number = 8;
