import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHeadRest,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionManner,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanHead } from "../../compose/internal/AutoMovieMotionHumanHead";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionHumanTiming } from "../../compose/internal/motionHumanTiming";
import { motionManner } from "../../compose/internal/motionManner";
import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanPerception } from "../../law/internal/HumanPerception";
import { HumanMaterialContact } from "../../posture/internal/HumanMaterialContact";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { HeadRestData } from "./HeadRestData";
import { headRestAim } from "./headRestAim";
import { kissBody } from "./kissBody";
import { requireOtherPerformer } from "./requireOtherPerformer";

/*
 * Rest the head on a partner. The resting head's own region, the temple on the
 * side the partner's region lies unless named, is brought to the partner's
 * region. The body leans from the hips as a kiss does (`kissBody`, seated or on
 * planted feet), the neck flexes and the head bends to the side
 * (`headRestAim`): solved once against the region where the performer sees it
 * at the start, then corrected against the displayed region at the same second
 * during bearing. Free transport uses the perception delay, eased to zero at
 * contact. The head goes down in the free transport time of its travel, rests
 * the authored span on a `head` window on the partner's region loaded with half
 * the weight of the head and neck segments in the body's own mass model, and
 * comes up in the same time. A region the lean, the neck and the side bend
 * cannot bring the head to within `NEAR` is refused with the miss and the
 * angles, so a much shorter partner's shoulder is out of reach standing.
 */
export const headRest: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHeadRest> =
  {
    name: "headRest",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "touch", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "flinch", window: "anytime", blend: "reflex" },
      ],
    }),
    plan: planHeadRest,
  };

/*
 * Rest the head on a partner. The resting head's own region, the temple on the
 * side the partner's region lies unless named, is brought to the partner's
 * region. The body leans from the hips as a kiss does (`kissBody`, seated or on
 * planted feet), the neck flexes and the head bends to the side
 * (`headRestAim`): solved once against the region where the performer sees it
 * at the start, then corrected against the displayed region at the same second
 * during bearing. Free transport uses the perception delay, eased to zero at
 * contact. The head goes down in the free transport time of its travel, rests
 * the authored span on a `head` window on the partner's region loaded with half
 * the weight of the head and neck segments in the body's own mass model, and
 * comes up in the same time. A region the lean, the neck and the side bend
 * cannot bring the head to within `NEAR` is refused with the miss and the
 * angles, so a much shorter partner's shoulder is out of reach standing.
 */
function planHeadRest(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadRest>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanHeadRest = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  HumanBound.least("hold", p.hold, 0, "s");
  requireOtherPerformer(
    context.subject,
    p.partner,
    "a head rests on another performer",
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const surface: Pick<IAutoMovieMotionHumanTarget.IPlace, "point"> =
    context.aim(
      { kind: "person", subject: p.partner, region: p.region },
      context.start,
    );
  const at: IAutoMovieVector3 = surface.point;
  const own: AutoMovieHumanoidRegion = p.own ?? side(context, at);
  // The side of the body the partner's region lies on.
  const near: AutoMovieHumanSide =
    side(context, at) === "templeLeft" ? "left" : "right";
  const stance: IAutoMovieMotionHumanRise.Stance = {
    left: {
      ankle: context.entry.feet.left.ankle,
      rotation: context.entry.feet.left.rotation,
    },
    right: {
      ankle: context.entry.feet.right.ankle,
      rotation: context.entry.feet.right.rotation,
    },
  };
  const seated: boolean = context.entry.supports.some(
    (s: IAutoMovieMotionHumanEntryState.ISupport): boolean => s.kind === "seat",
  );
  const aim: headRestAim.IAim = headRestAim.prepare(
    body,
    entry,
    stance,
    seated,
    own,
  );
  const solved: headRestAim.ISolved = aim.solve(at);
  if (solved.miss > HeadRestData.NEAR) {
    // Where the region lies from the head's region at entry, in the performer's frame: left, up, ahead.
    const away: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, -entry.yaw),
      AutoMovieEngineVector3.subtract(
        at,
        HumanTrunk.region(body, entry, own).point,
      ),
    );
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: p.region,
      feasible: {
        kind: "range",
        minimum: null,
        maximum: HeadRestData.NEAR,
        unit: "m",
      },
      reason: `the ${own} stays ${(solved.miss * 1000).toFixed(0)} mm from the partner's ${p.region} at a lean of ${solved.pitch.toFixed(0)} degrees forward and ${solved.roll.toFixed(0)} to the side, the neck flexed ${solved.flexion.toFixed(0)} and bent ${solved.tilt.toFixed(0)} to the side; the region lies ${(away.x * 1000).toFixed(0)} mm to the left, ${(away.y * 1000).toFixed(0)} mm up and ${(away.z * 1000).toFixed(0)} mm ahead of the ${own} at entry`,
      fix: "sit or stand nearer, or rest on a region within the lean's reach",
    });
  }
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const approach: number = motionHumanTiming.transport(
    AutoMovieEngineVector3.distance(
      HumanTrunk.region(body, entry, own).point,
      at,
    ),
  );
  const timed: IAutoMovieMotionClock = motionManner.time(
    motionClock.phrase({
      prepare: approach,
      attack: 0,
      hold: p.hold,
      retract: approach,
    }),
    modifiers,
  );
  const clock: IAutoMovieMotionClock = motionClock(timed.duration, [
    ...timed.instants,
    { name: "contact", seconds: timed.at("ready") },
    { name: "part", seconds: timed.at("relax") },
  ]);
  function share(seconds: number): number {
    return clock.envelope(["start", "ready"], ["relax", "end"], seconds);
  }
  const aimed: (seconds: number) => headRestAim.ISolved = following(
    context,
    p,
    aim.follow(solved),
    share,
  );
  const duration: number = clock.duration;
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: AutoMovieMotionHumanBase.under(context, duration),
    clock,
    primitives: [
      {
        channels: ["root", "trunk", "head"],
        from: 0,
        to: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieMotionHumanPosture => {
          const s: headRestAim.ISolved = aimed(seconds);
          const k: number = share(seconds);
          const leaned: IAutoMovieMotionHumanPosture = kissBody(
            body,
            posture,
            stance,
            s,
            k,
            seated,
          );
          const flexion: IAutoMovieMotionHumanJoints.Angles =
            AutoMovieMotionHumanHead.share(0, s.flexion * k);
          const bend: IAutoMovieMotionHumanJoints.Angles =
            AutoMovieMotionHumanHead.share(1, s.tilt * k);
          function added(
            bone: PlanAddedBone,
          ): readonly [number, number, number] {
            const held: readonly [number, number, number] = posture.joints[
              bone
            ] ?? [0, 0, 0];
            return [
              held[0] + flexion[bone]![0],
              held[1] + bend[bone]![1],
              held[2],
            ];
          }
          return {
            ...leaned,
            joints: {
              ...leaned.joints,
              neck: added("neck"),
              head: added("head"),
            },
          };
        },
      },
      // The arm on the partner's side slides its hand down the thigh
      // toward the knee as the body leans, carrying that upper arm forward
      // of the partner's instead of into it.
      {
        channels: [near === "left" ? "leftArm" : "rightArm"],
        from: 0,
        to: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieMotionHumanPosture => {
          const limb: PlanHeadRestPlanLimb =
            near === "left" ? "leftArm" : "rightArm";
          const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
          if (goal === undefined) return posture;
          const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.fromAxisAngle(
                { x: 0, y: 1, z: 0 },
                entry.yaw,
              ),
              { x: 0, y: 0, z: 1 },
            ),
            HeadRestData.SLIDE * share(seconds),
          );
          return {
            ...posture,
            limbs: {
              ...posture.limbs,
              [limb]: {
                ...goal,
                point: AutoMovieEngineVector3.add(goal.point, ahead),
                bend: AutoMovieEngineVector3.add(goal.bend, ahead),
              },
            },
          };
        },
      },
    ],
    contact: "contact",
  });
  const ownBone: AutoMovieHumanoidBone = body.surfaces.regions[own].bone;
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const otherBone: AutoMovieHumanoidBone =
    partner.body.surfaces.regions[p.region].bone;
  const ownBones: ReturnType<typeof poseBones.prepare> = poseBones.prepare(
    body,
    new Set([ownBone]),
  );
  const otherBones: ReadonlySet<AutoMovieHumanoidBone> = new Set([otherBone]);
  const pair: ReturnType<typeof HumanMaterialContact.preparePair> =
    HumanMaterialContact.preparePair(body, ownBone, partner.body, otherBone);
  const result: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    prepare: (): void => {
      plan.prepare?.();
      const ready: number = clock.at("ready");
      const relax: number = clock.at("relax");
      function fit(
        time: number,
      ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
        const a: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = ownBones(
          resolveHumanPosture(body, plan.posture(time)),
        );
        const b: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
          partner.bones(context.start + time, otherBones);
        return pair(
          a,
          b,
          StrikingBody.region(body, a, own).normal,
          StrikingBody.region(partner.body, b, p.region).normal,
          HeadRestData.NEAR,
        )?.first;
      }
      const material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
        fit(ready);
      if (
        material === undefined ||
        fit((ready + relax) / 2) === undefined ||
        fit(relax) === undefined
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "region",
          value: p.region,
          reason:
            "the displayed head cannot keep bearing on the partner's material",
          fix: "stage the partner's shoulder or chest within the neck's supported range",
        });
      result.contacts = [
        ...plan.contacts,
        {
          part: "head",
          kind: "bear",
          region: own,
          load: load(body),
          from: clock.at("ready") / duration,
          to: clock.at("relax") / duration,
          support: { kind: "person", subject: p.partner, region: p.region },
          material,
        },
      ];
    },
  };
  return result;
}

/*
 * The share of the body's weight a resting head lays on the partner: `RESTING`
 * of the head and neck segments' share of the body's own mass model.
 */
function load(body: IAutoMovieMotionHumanActionContext["body"]): number {
  const model: IAutoMovieResolveCenterOfMass.IModel =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMass(
      body.skeleton,
      body.profile,
    );
  const head: number = model.segments
    .filter(
      (s: IAutoMovieResolveCenterOfMass.ISegment): boolean =>
        s.bone === "head" || s.bone === "neck",
    )
    .reduce(
      (sum: number, s: IAutoMovieResolveCenterOfMass.ISegment): number =>
        sum + s.mass,
      0,
    );
  return (HeadRestData.RESTING * head) / model.mass;
}

/*
 * The aim at each second. A bearing contact reads current material, whereas
 * free transport gradually restores the feedback delay.
 */
function following(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadRest>,
  p: IAutoMovieMotionHumanHeadRest,
  follow: (to: IAutoMovieVector3) => headRestAim.ISolved,
  bearing: (seconds: number) => number,
): (seconds: number) => headRestAim.ISolved {
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const bone: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      partner.body.surfaces.regions[p.region].bone,
    ]);
  return (seconds: number): headRestAim.ISolved => {
    const delay: number = HumanPerception.HELD * (1 - bearing(seconds));
    const felt: IAutoMovieVector3 = StrikingBody.region(
      partner.body,
      partner.bones(context.start + seconds - delay, bone),
      p.region,
    ).point;
    return follow(felt);
  };
}

/*
 * The temple on the side of the performer the partner's region lies.
 */
function side(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadRest>,
  at: IAutoMovieVector3,
): AutoMovieHumanoidRegion {
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      context.entry.posture.yaw,
    ),
    { x: 1, y: 0, z: 0 },
  );
  const head: IAutoMovieVector3 = HumanTrunk.region(
    context.body,
    context.entry.posture,
    "crown",
  ).point;
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(at, head),
    left,
  ) >= 0
    ? "templeLeft"
    : "templeRight";
}

/*
 * The alternatives of `PlanAddedBone`'s site.
 */
type PlanAddedBone = "neck" | "head";

/*
 * The alternatives of `PlanHeadRestPlanLimb`'s site.
 */
type PlanHeadRestPlanLimb = "leftArm" | "rightArm";
