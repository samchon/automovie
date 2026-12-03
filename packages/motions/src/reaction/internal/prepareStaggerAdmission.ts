import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLegChain,
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareWalkReachGround } from "../../compose/locomotion/prepareWalkReachGround";
import { readHumanBone } from "../../body/internal/readHumanBone";
import { prepareFitHumanLegSwivel } from "../../posture/internal/prepareFitHumanLegSwivel";
import { preparePlaceHumanLeg } from "../../posture/internal/preparePlaceHumanLeg";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import { staggerBounds } from "./staggerBounds";
import { prepareStaggerDorsal } from "./prepareStaggerDorsal";
import type { IStaggerDorsalFoot } from "./IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import { staggerKnots } from "./staggerKnots";
import { staggerLean } from "./staggerLean";
import { staggerRecover } from "./staggerRecover";
import { prepareWalkReachPelvis } from "../../compose/locomotion/prepareWalkReachPelvis";
import { walkReachPrepareSwing } from "../../compose/locomotion/walkReachPrepareSwing";
import type { IWalkReachGround } from "../../compose/locomotion/IWalkReachGround";
import { WALK_REACH_EXTENSION } from "../../compose/locomotion/WALK_REACH_EXTENSION";
import { prepareWalkLegTrailing } from "../../compose/locomotion/prepareWalkLegTrailing";
import { prepareWalkLegClearanceExcess } from "../../compose/locomotion/prepareWalkLegClearanceExcess";
import { prepareWalkLegCapsules } from "../../compose/locomotion/prepareWalkLegCapsules";
import type {
  IWalkLegCapsulesPrepared,
} from "../../compose/locomotion/IWalkLegCapsulesPrepared";
import type {
  IWalkLegCapsulesCapsule,
} from "../../compose/locomotion/IWalkLegCapsulesCapsule";
import type { IWalkFootEnd } from "../../compose/locomotion/IWalkFootEnd";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * Prepare whether a stagger's legs hold its recovery at the given instants
 * (`staggerRecover`): at each, the pelvis carried by the centre of mass's
 * trajectory less the trunk's shift of it (`staggerLean`; the hips read upright,
 * the trunk's tilt about them left out of the legs' reading) and lowered to the
 * height its planted legs allow (`walkReachGround`, the walk's own closed-form
 * claim of each leg's reach with its knee `walkReach`'s least bend), and every
 * planted leg then solved as the two-bone chain it is: its hip-to-ankle
 * distance within the thigh and shank, its knee's flexion inside the rig's knee
 * range (by the cosine law on the measured thigh and shank), and its thigh no
 * further behind the hip than the hip's extension allows (`walkLeg.trailing`
 * against `walkReach.EXTENSION`); a foot touching down must also end its swing
 * inside the swing's own leg ranges (`walkReach.swing`, to
 * `staggerBounds.SETTLED`). Where the feet cross, the two planted legs, each
 * posed by the posture's own leg fit, must keep within the tangle audit's give
 * of each other (`walkLegClearance.excess`, `walkLegClearance.BOUND`).
 *
 * The admission decides every instant it reads: each test is a closed-form
 * reading of the legs under one pelvis, so no instant is left undecided and no
 * stance trajectory is solved.
 * Parameter body: The body.
 * Parameter entry: The posture the push meets.
 * Parameter bend: The centre of mass's shift per sine of the trunk's pitch and roll
 * (`staggerKnots.bending`).
 * Parameter crossing: Whether the feet cross at the instants to read, so the two
 * planted legs' clearance is read.
 * Returns: The stage that takes the recovery's steps, the centre of mass's
 * trajectory from the entry's, the extrapolated centre of mass and the entry's
 * centre, at seconds since the action's start, and returns the reader of
 * whether every planted leg holds at the seconds to read, since the action's
 * start.
 */
export function prepareStaggerAdmission(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
  bend: Record<StaggerAdmissionBendEntry, IAutoMovieVector3>,
  crossing: boolean,
): (walk: IStaggerAdmissionWalk) => (instants: readonly number[]) => boolean {
  const entered: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = StrikingTarget.feet(entry);
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const fullReach: number = thigh + shank + 1e-9;
  const squaredReach: number = thigh ** 2 + shank ** 2;
  const scale: number = 2 * thigh * shank;
  const flexion: Record<AutoMovieHumanSide, number> = {
    left: kneeFlexion("left"),
    right: kneeFlexion("right"),
  };
  function kneeFlexion(side: AutoMovieHumanSide): number {
    return (
      AutoMovieEngineKinematics.getConstraint(
        `${side}LowerLeg`,
        readHumanBone(body, `${side}LowerLeg`)?.constraint ?? null,
      )?.flexion?.max ?? 180
    );
  }
  const dorsal: ReturnType<typeof prepareStaggerDorsal> =
    prepareStaggerDorsal(body);
  const initial: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalPlant>> = {
    left: dorsal.place.left(entered.left),
    right: dorsal.place.right(entered.right),
  };
  const groundOf: ReturnType<typeof prepareWalkReachGround> =
    prepareWalkReachGround(body);
  const pelvisOf: ReturnType<typeof prepareWalkReachPelvis> =
    prepareWalkReachPelvis(body);
  const trailingOf: ReturnType<typeof prepareWalkLegTrailing> =
    prepareWalkLegTrailing(body);
  const swing: Record<AutoMovieHumanSide, ReturnType<typeof walkReachPrepareSwing>> = {
    left: walkReachPrepareSwing(body, "left"),
    right: walkReachPrepareSwing(body, "right"),
  };

  // Crossed legs clear in closed form: each leg a two-bone chain whose knee
  // lies on its circle about the hip-to-ankle axis toward its knee hint
  // (`staggerKnots.kneePole`), and each thigh and shank the bounding capsule
  // of every probe of its segment (`walkLegCapsules.prepare`). Capsules
  // that keep apart hold every probe apart, so the legs clear; only legs
  // whose capsules meet are posed by the posture's own fit and read as the
  // tangle audit reads them. The premise is the fit's knee lying in the
  // plane of its hint, which the fit's own hint asks of it.
  // Only a crossed double support needs the leg collision geometry.
  const clearance: IWalkLegCapsulesPrepared | undefined = crossing
    ? prepareWalkLegCapsules(body)
    : undefined;
  const poles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof staggerKnots.prepareKneePole>
  > = {
    left: staggerKnots.prepareKneePole(body, "left"),
    right: staggerKnots.prepareKneePole(body, "right"),
  };
  const apart: ReturnType<typeof prepareApart> | undefined =
    clearance === undefined
      ? undefined
      : prepareApart(poles, thigh, shank, clearance.capsules);
  const excess: ReturnType<typeof prepareWalkLegClearanceExcess> | undefined =
    clearance === undefined ? undefined : prepareWalkLegClearanceExcess(clearance);
  const fit = clearance === undefined ? undefined : {
    left: prepareFitHumanLegSwivel(body, "left"),
    right: prepareFitHumanLegSwivel(body, "right"),
  };
  const place = clearance === undefined ? undefined : {
    left: preparePlaceHumanLeg(body, "left"),
    right: preparePlaceHumanLeg(body, "right"),
  };
  return (walk: IStaggerAdmissionWalk) => {
    const lean: ReturnType<typeof staggerLean> = staggerLean(
      body,
      entry,
      walk,
      bend,
    );
    const schedule: Record<AutoMovieHumanSide, staggerRecover.IFoot> = {
      left: staggerRecover.prepareFoot(walk.steps, "left"),
      right: staggerRecover.prepareFoot(walk.steps, "right"),
    };
    const landings: readonly IStaggerDorsalPlant[] = walk.steps.map(
      (step: staggerRecover.IStep): IStaggerDorsalPlant =>
        dorsal.place[step.side](step.to),
    );
    function landed(side: AutoMovieHumanSide, t: number): IStaggerDorsalPlant {
      const place: number | undefined = schedule[side].landed(t);
      return place === undefined ? initial[side] : landings[place]!;
    }
    return (instants: readonly number[]): boolean => {
      for (const t of instants) {
        // The feet as the steps schedule them, a swinging foot read where it
        // left with its share, as the displayed feet are (`StaggerFeet`).
        const feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot> = {
          left: { ...landed("left", t) },
          right: { ...landed("right", t) },
        };
        for (const side of ["left", "right"] as const) {
          const place: number | undefined = schedule[side].swinging(t);
          if (place !== undefined) {
            const step: staggerRecover.IStep = walk.steps[place]!;
            const ratio: number = (t - step.start) / (step.land - step.start);
            feet[side] = {
              placement: step.from,
              toes: 0,
              swing: {
                u: ratio,
                off: step.start,
                on: step.land,
              },
              ratio,
              step,
            };
          }
        }

        // The pelvis on the centre of mass's trajectory less the trunk's shift of
        // it (`staggerLean`), lowered as the legs ask.
        const root: IAutoMovieVector3 = lean(t).root;
        const ground: IWalkReachGround = groundOf(
          root,
          pelvisOf(
            root,
            entry.posture.yaw,
            entry.posture.joints.hips ?? [0, 0, 0],
            feet,
          ),
          feet,
          {},
          undefined,
          undefined,
          dorsal.read(walk.pressure(t), feet),
        );
        const planted: AutoMovieHumanSide[] = (
          ["left", "right"] as const
        ).filter(
          (side: AutoMovieHumanSide): boolean => feet[side].swing === undefined,
        );
        const trailing: ReturnType<typeof trailingOf> = trailingOf(ground.yaw);
        const settled: Partial<Record<AutoMovieHumanSide, IWalkFootEnd>> = {};
        for (const side of planted) {
          const hip: IAutoMovieVector3 = ground.hips[side];
          const foot: IWalkFootEnd = ground.stances[side]().end;
          settled[side] = foot;
          const ankle: IAutoMovieVector3 = foot.ankle;
          const reach: number = AutoMovieEngineVector3.distance(hip, ankle);
          if (reach > fullReach) return false;

          // The knee's flexion by the cosine law: 180 degrees less the angle
          // between the thigh and the shank at the knee.
          const inner: number = Math.acos(
            Math.min(
              1,
              Math.max(
                -1,
                (squaredReach - reach ** 2) / scale,
              ),
            ),
          );
          if (180 - (inner * 180) / Math.PI > flexion[side]) return false;
          if (
            trailing(hip, ankle) > WALK_REACH_EXTENSION
          )
            return false;

          // A foot touching down here ends its swing where the swing's own leg
          // ranges hold it (`walkReach.swing`), or the displayed swing, held
          // short of it, would snap onto it at the touch-down.
          if (schedule[side].touching(t) !== undefined) {
            const swung: IWalkFootEnd = swing[side](ground, {
              placement: { ankle: foot.ankle, rotation: foot.rotation },
              toes: foot.toes,
            });
            if (
              AutoMovieEngineVector3.distance(swung.ankle, foot.ankle) >
              staggerBounds.SETTLED
            )
              return false;
          }
        }

        // Crossed feet: the two planted legs as the posture's fit poses them,
        // their knees toward the hints the posture gives them.
        if (
          apart !== undefined &&
          excess !== undefined &&
          fit !== undefined &&
          place !== undefined &&
          planted.length === 2
        ) {
          if (apart(ground, settled as Record<AutoMovieHumanSide, IWalkFootEnd>)) continue;
          const pelvis: IAutoMovieQuaternion =
            ground.pelvis ??
            humanPostureHeading({ yaw: ground.yaw, pitch: 0, roll: 0 });
          const legs: IAutoMovieMotionHumanWalkLegClearance.ILeg[] = [];
          for (const side of planted) {
            const foot: IWalkFootEnd = settled[side]!;
            const pole: IAutoMovieVector3 = poles[side](
              ground.root,
              ground.yaw,
              humanFootHeading(foot.rotation),
            );
            const swivel: IAutoMovieMotionHumanLegChain.ISwivel =
              fit[side](
                pelvis,
                ground.hips[side],
                foot.ankle,
                pole,
                foot.rotation,
              );
            const posed: IAutoMovieMotionHumanLegChain.IPosed | null =
              place[side](
                pelvis,
                ground.hips[side],
                foot.ankle,
                swivel,
              );
            if (posed === null) return false;
            legs.push({ ...posed, side, rotation: foot.rotation });
          }
          if (
            excess(legs[0]!, legs[1]!) >
            AutoMovieEngineFilmTolerance.SELF
          )
            return false;
        }
      }
      return true;
    };
  };
}

/*
 * Prepare whether two planted legs' capsules keep apart.
 * Parameter poles: Each leg's knee hint (`staggerKnots.prepareKneePole`).
 * Parameter thigh: The thigh's length, metres.
 * Parameter shank: The shank's length, metres.
 * Parameter capsules: The bounding capsule of each leg segment, by bone.
 * Returns: The reader of whether the capsules of the legs that the ground
 * carries keep apart.
 */
function prepareApart(
  poles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof staggerKnots.prepareKneePole>
  >,
  thigh: number,
  shank: number,
  capsules: IWalkLegCapsulesPrepared["capsules"],
): (ground: IWalkReachGround, feet: Record<AutoMovieHumanSide, IWalkFootEnd>) => boolean {
  const thighSquared: number = thigh ** 2;
  const lengths: number = thighSquared - shank ** 2;
  const chains: Record<
    AutoMovieHumanSide,
    readonly [IWalkLegCapsulesCapsule | undefined, IWalkLegCapsulesCapsule | undefined]
  > = {
    left: [
      capsules[AutoMovieEngineBoneIndex.leftUpperLeg],
      capsules[AutoMovieEngineBoneIndex.leftLowerLeg],
    ],
    right: [
      capsules[AutoMovieEngineBoneIndex.rightUpperLeg],
      capsules[AutoMovieEngineBoneIndex.rightLowerLeg],
    ],
  };
  return (ground: IWalkReachGround, feet: Record<AutoMovieHumanSide, IWalkFootEnd>): boolean => {
    const parts: Record<AutoMovieHumanSide, IPartsItemEntry[]> = {
      left: [],
      right: [],
    };
    for (const side of ["left", "right"] as const) {
      const hip: IAutoMovieVector3 = ground.hips[side];
      const foot: IWalkFootEnd = feet[side];
      const ankle: IAutoMovieVector3 = foot.ankle;
      const d: number = Math.max(
        1e-9,
        AutoMovieEngineVector3.distance(hip, ankle),
      );
      const n: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(ankle, hip),
        1 / d,
      );
      const x: number = Math.min(
        thigh,
        Math.max(-thigh, (lengths + d ** 2) / (2 * d)),
      );
      const pole: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        poles[side](
          ground.root,
          ground.yaw,
          humanFootHeading(foot.rotation),
        ),
        hip,
      );
      const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pole,
        AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(pole, n)),
      );
      const size: number = AutoMovieEngineVector3.length(off);
      const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(hip, AutoMovieEngineVector3.scale(n, x)),
        size > 1e-9
          ? AutoMovieEngineVector3.scale(
              off,
              Math.sqrt(Math.max(0, thighSquared - x ** 2)) / size,
            )
          : { x: 0, y: 0, z: 0 },
      );
      const [upper, lower] = chains[side];
      for (const [capsule, from, to] of [
        [upper, hip, knee],
        [lower, knee, ankle],
      ] as const) {
        if (capsule === undefined) return false;
        const dir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(to, from),
        );
        parts[side].push({
          from: AutoMovieEngineVector3.add(
            from,
            AutoMovieEngineVector3.scale(dir, capsule.lo),
          ),
          to: AutoMovieEngineVector3.add(
            from,
            AutoMovieEngineVector3.scale(dir, capsule.hi),
          ),
          radius: capsule.radius,
        });
      }
    }
    for (const one of parts.left)
      for (const other of parts.right)
        if (
          segment(one.from, one.to, other.from, other.to) <
          one.radius + other.radius
        )
          return false;
    return true;
  };
}

/*
 * The distance between the closest points of two segments (Ericson 2005,
 * section 5.1.9).
 */
function segment(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  r: IAutoMovieVector3,
  s: IAutoMovieVector3,
): number {
  const d1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(q, p);
  const d2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(s, r);
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, r);
  const a: number = AutoMovieEngineVector3.dot(d1, d1);
  const e: number = AutoMovieEngineVector3.dot(d2, d2);
  const f: number = AutoMovieEngineVector3.dot(d2, w);
  const c: number = AutoMovieEngineVector3.dot(d1, w);
  const b: number = AutoMovieEngineVector3.dot(d1, d2);
  const denom: number = a * e - b * b;
  let u: number =
    a > 1e-12 && denom > 1e-12
      ? Math.min(1, Math.max(0, (b * f - c * e) / denom))
      : 0;
  let v: number = e > 1e-12 ? (b * u + f) / e : 0;
  if (v < 0) {
    v = 0;
    u = a > 1e-12 ? Math.min(1, Math.max(0, -c / a)) : 0;
  } else if (v > 1) {
    v = 1;
    u = a > 1e-12 ? Math.min(1, Math.max(0, (b - c) / a)) : 0;
  }
  return AutoMovieEngineVector3.distance(
    AutoMovieEngineVector3.add(p, AutoMovieEngineVector3.scale(d1, u)),
    AutoMovieEngineVector3.add(r, AutoMovieEngineVector3.scale(d2, v)),
  );
}

/*
 * The record of `IPartsItemEntry`'s site.
 */
type IPartsItemEntry = {
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
  radius: number;
};

/*
 * The alternatives of `StaggerAdmissionBendEntry`'s site.
 */
type StaggerAdmissionBendEntry = "pitch" | "roll";

/*
 * The record of `IStaggerAdmissionWalk`'s site.
 */
type IStaggerAdmissionWalk = {
  steps: readonly staggerRecover.IStep[];
  trajectory: (t: number) => IAutoMovieVector3;
  pressure: (t: number) => IAutoMovieVector3;
  extrapolated: (t: number) => IAutoMovieVector3;
  centre: IAutoMovieVector3;
};
