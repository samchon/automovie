import { prepareHumanTouchRegionReader } from "./prepareHumanTouchRegionReader";
import type { LayHumanTouch } from "./LayHumanTouch";
import { prepareHumanTouchLay } from "./prepareHumanTouchLay";
import type { IHumanTouchLaid } from "./IHumanTouchLaid";
import { AutoMovieEngineKinematics, AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchSiteSite,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieVector3,
  IAutoMovieHumanLimbGoal,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieAngleRange,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { readHumanBone } from "../../body/internal/readHumanBone";
import { prepareHumanBendTrunk } from "../../compose/internal/prepareHumanBendTrunk";
import { prepareHumanTouchLaidRest } from "../touch-placement/prepareHumanTouchLaidRest";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/**
 * The touching hand.
 * Parameter context: The action's context.
 * Parameter effector: The part of the hand that touches.
 * Returns: The hand that takes `target`; `params.side` when the author names
 * it.
 */
export function touchSide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  site: IAutoMovieMotionHumanTouchSiteSite | undefined,
): AutoMovieHumanSide {
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  if (p.hand !== undefined) return p.hand;
  if (p.prop !== undefined)
    return context.entry.holds.left === p.prop &&
      context.entry.holds.right !== p.prop
      ? "left"
      : "right";
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "right" ? "left" : "right";
  }

  // Whether a hand would lay on its own arm: a region of the arm it ends.
  function own(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget | undefined,
  ): boolean {
    if (target === undefined || target.kind !== "self") return false;
    const bone: string = body.surfaces.regions[target.region].bone;
    return (
      bone === `${side}UpperArm` ||
      bone === `${side}LowerArm` ||
      bone === `${side}Hand`
    );
  }
  // A hand that would touch its own arm is never chosen, whatever the other
  // hand's strain: an arm cannot lay its hand on itself.
  function barred(side: AutoMovieHumanSide): boolean {
    return own(side, p.target) || own(other(side), p.other);
  }
  if (barred("left") !== barred("right"))
    return barred("right") ? "left" : "right";

  // The trunk both hands are weighed on.
  const trunk: IAutoMovieMotionHumanBend.ITrunk =
    prepareHumanBendTrunk(body)(entry);

  // The strain of one hand laid on one region, as the plan lays it: the hand's
  // region reader and its lay are fixed by the hand.
  function prepareStrain(
    side: AutoMovieHumanSide,
  ): (target: IAutoMovieMotionTarget) => number {
    const placed: ReturnType<typeof prepareHumanTouchRegionReader> =
      prepareHumanTouchRegionReader(context, bones, side, p.target, site);
    const lay: LayHumanTouch = prepareHumanTouchLay(
      context,
      bones,
      effector,
      placed,
    );
    const hang: IAutoMovieVector3 =
      AutoMovieMotionHumanBend.prepareHang(body, side)(entry);
    const solve = AutoMovieMotionHumanBend.prepareSolveAt({
      body,
      side,
      fallback: "hang",
    })({ posture: entry, trunk });
    const strain = AutoMovieMotionHumanBend.prepareStrain({ body, side });
    return (target: IAutoMovieMotionTarget): number => {
      const laid: IHumanTouchLaid = lay(side, target);
      const rest = prepareHumanTouchLaidRest(
        body,
        side,
        effector,
        laid.tangent,
        "arm",
      );
      const goal: IAutoMovieHumanLimbGoal = rest(
        entry,
        placed(target, false)(entry, 0),
        hang,
      );
      const moment: Parameters<typeof strain>[0] = {
        posture: entry,
        trunk,
        point: goal.point,
        ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
      };
      return strain(moment, solve(goal));
    };
  }
  // One hand's strain on one region: a hand on its own arm is infinite and is
  // not prepared; any other is prepared at its first use and kept for its
  // second.
  function strain(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget,
    held: ((target: IAutoMovieMotionTarget) => number) | undefined,
  ): IStrained {
    if (own(side, target)) return { value: Infinity, held };
    const reader: (target: IAutoMovieMotionTarget) => number =
      held ?? prepareStrain(side);
    return { value: reader(target), held: reader };
  }
  // The left hand's cost is its strain on the target and the right hand's on
  // the other region; the right hand's, the other way about.
  const leftOnTarget: IStrained = strain("left", p.target, undefined);
  const rightOnOther: IStrained | undefined =
    p.other === undefined ? undefined : strain("right", p.other, undefined);
  const rightOnTarget: IStrained = strain(
    "right",
    p.target,
    rightOnOther?.held,
  );
  const leftOnOther: IStrained | undefined =
    p.other === undefined
      ? undefined
      : strain("left", p.other, leftOnTarget.held);
  const left: number =
    leftOnTarget.value + (rightOnOther === undefined ? 0 : rightOnOther.value);
  const right: number =
    rightOnTarget.value + (leftOnOther === undefined ? 0 : leftOnOther.value);
  // Feasibility first: a hand whose goal no elbow place allows loses to
  // one whose goal is held, whatever the other's strain. Its resolution is
  // infinite, so the tie below would keep it.
  if ((left === Infinity) !== (right === Infinity))
    return right === Infinity ? "left" : "right";
  return right - left >
    prepareResolution(body, "left")(left) +
      prepareResolution(body, "right")(right)
    ? "left"
    : "right";
}

/*
 * A strain and the reader of the hand that gave it, when one was prepared.
 */
interface IStrained {
  value: number;
  held: ((target: IAutoMovieMotionTarget) => number) | undefined;
}

/*
 * How far a strain can move while every angle it reads moves within
 * `AutoMovieEngineRomTolerance`, the resolution to which the elbow search and the fits
 * resolve a joint's angle, so two strains closer than the sum of theirs are one
 * strain. Each of the strain's `n` terms is `(d / H)^2`, `d` an angle's
 * distance from the hanging arm's and `H` its axis's half range
 * (`AutoMovieMotionHumanBend.solve`): a change `e` in `d` moves a term by at
 * most `2 |d| e / H^2 + e^2 / H^2`, and the whole strain `S`, by Cauchy-Schwarz
 * over the terms with the least half range `h`, by at most `2 sqrt(n S) e / h +
 * n (e / h)^2`. The terms are the shoulder's three axes, the forearm's twist
 * and the wrist's flexion, their ranges read from the rig (`getConstraint`) as
 * the elbow search reads them.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: For a strain, unitless, the bound, unitless; `Infinity` for an
 * infinite strain.
 */
function prepareResolution(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (strain: number) => number {
  function range(
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieJointConstraint | null {
    return AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
  }
  const shoulder: IAutoMovieJointConstraint | null = range(`${side}UpperArm`);
  const halves: number[] = [
    shoulder?.flexion,
    shoulder?.abduction,
    shoulder?.twist,
    range(`${side}LowerArm`)?.twist,
    range(`${side}Hand`)?.flexion,
  ]
    .filter(
      (r: IAutoMovieAngleRange | null | undefined): r is IAutoMovieAngleRange =>
        r !== null && r !== undefined && r.max > r.min,
    )
    .map((r: IAutoMovieAngleRange): number => (r.max - r.min) / 2);
  const n: number = halves.length;
  const e: number =
    n === 0 ? 0 : AutoMovieEngineRomTolerance / Math.min(...halves);
  return (strain: number): number => {
    if (strain === Infinity) return Infinity;
    if (n === 0) return 0;
    return 2 * Math.sqrt(n * strain) * e + n * e * e;
  };
}
