import type { IHeadRestAim } from "./IHeadRestAim";
import { prepareHeadRestAim } from "./prepareHeadRestAim";
import type { IHeadRestAimSolution } from "./IHeadRestAimSolution";
import { HEAD_REST_NEAR } from "./HEAD_REST_NEAR";
import type { IHumanTouchClockContact } from "../touch-contact/IHumanTouchClockContact";
import { prepareHumanTouchClockPhrase } from "../touch-contact/prepareHumanTouchClockPhrase";
import type { IHeadRestAimAngles } from "./IHeadRestAimAngles";
import { HEAD_REST_SLIDE } from "./HEAD_REST_SLIDE";
import { HEAD_REST_RESTING } from "./HEAD_REST_RESTING";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanHeadRest,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanJoints,
  IAutoMovieHumanLimbGoal,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerception } from "../../law/internal/HumanPerception";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanMaterialContactPair } from "../../posture/internal/prepareHumanMaterialContactPair";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { prepareKissBody } from "../kiss/prepareKissBody";
import { requireOtherPerformer } from "../../touch/internal/requireOtherPerformer";

/**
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
  AutoMovieMotionHumanRefusal.Bound.least("hold", p.hold, 0, "s");
  requireOtherPerformer(
    context.subject,
    p.partner,
    "a head rests on another performer",
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const surface: Pick<IAutoMovieMotionHumanTarget.IPlace, "point"> =
    context.prepareAim({
      kind: "person",
      subject: p.partner,
      region: p.region,
    })(context.offset);
  const at: IAutoMovieVector3 = surface.point;
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const heading = turn(entry.yaw);
  const temple: AutoMovieHumanoidRegion = side(context, at, heading);
  const own: AutoMovieHumanoidRegion = p.own ?? temple;
  // The side of the body the partner's region lies on.
  const near: AutoMovieHumanSide =
    temple === "templeLeft" ? "left" : "right";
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
  const aim: IHeadRestAim = prepareHeadRestAim(
    body,
    entry,
    stance,
    seated,
    own,
  );
  const solved: IHeadRestAimSolution = aim.solve(at);
  const ownTrunk = prepareHumanTrunkRegion({ body, region: own });
  const entered: IAutoMovieVector3 = ownTrunk(entry).point;
  if (solved.miss > HEAD_REST_NEAR) {
    // Where the region lies from the head's region at entry, in the performer's frame: left, up, ahead.
    const away: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn(-entry.yaw),
      AutoMovieEngineVector3.subtract(at, entered),
    );
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: p.region,
      feasible: {
        kind: "range",
        minimum: null,
        maximum: HEAD_REST_NEAR,
        unit: "m",
      },
      reason: `the ${own} stays ${(solved.miss * 1000).toFixed(0)} mm from the partner's ${p.region} at a lean of ${solved.pitch.toFixed(0)} degrees forward and ${solved.roll.toFixed(0)} to the side, the neck flexed ${solved.flexion.toFixed(0)} and bent ${solved.tilt.toFixed(0)} to the side; the region lies ${(away.x * 1000).toFixed(0)} mm to the left, ${(away.y * 1000).toFixed(0)} mm up and ${(away.z * 1000).toFixed(0)} mm ahead of the ${own} at entry`,
      fix: "sit or stand nearer, or rest on a region within the lean's reach",
    });
  }
  const clock: IHumanTouchClockContact = prepareHumanTouchClockPhrase(context, {
    reach: {
      type: "transport",
      reach: AutoMovieEngineVector3.distance(entered, at),
    },
    hold: p.hold,
    manner: p.manner,
    contactEvents: true,
  });
  const share: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const aimed: (t: number) => IHeadRestAimAngles = prepareFollowing(
    context,
    p,
    aim.follow(solved),
    share,
  );
  const duration: number = clock.end;
  // The arm on the partner's side, and the heading's forward unit it slides
  // along.
  const limb: PlanHeadRestPlanLimb = near === "left" ? "leftArm" : "rightArm";
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    { x: 0, y: 0, z: 1 },
  );
  const lean = prepareKissBody(body, stance, seated);
  const flex = prepareHumanHeadShare(0);
  const tilt = prepareHumanHeadShare(1);
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseUnder(context, duration),
    clock,
    primitives: [
      {
        channels: ["root", "trunk", "head"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const s: IHeadRestAimAngles = aimed(t);
          const k: number = share(t);
          const leaned: IAutoMovieMotionHumanPosture = lean(posture, s, k);
          const flexion: IAutoMovieMotionHumanJoints.Angles =
            flex(s.flexion * k);
          const bend: IAutoMovieMotionHumanJoints.Angles =
            tilt(s.tilt * k);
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
        channels: [limb],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
          if (goal === undefined) return posture;
          const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            forward,
            HEAD_REST_SLIDE * share(t),
          );
          const slid: IAutoMovieHumanLimbGoal = {
            ...goal,
            point: AutoMovieEngineVector3.add(goal.point, ahead),
            bend: AutoMovieEngineVector3.add(goal.bend, ahead),
          };
          return {
            ...posture,
            limbs:
              limb === "leftArm"
                ? { ...posture.limbs, leftArm: slid }
                : { ...posture.limbs, rightArm: slid },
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
  const ownBones: IHumanPoseBones = preparePoseBones(body, [ownBone]);
  const otherBones: readonly AutoMovieHumanoidBone[] = [otherBone];
  const partnerBones = partner.prepareBones(otherBones);
  const pair: ReturnType<typeof prepareHumanMaterialContactPair> =
    prepareHumanMaterialContactPair(body, ownBone, partner.body, otherBone);
  const resolve = prepareResolveHumanPosture(body);
  const ownRegion = StrikingBody.prepareRegion(body, own);
  const partnerRegion = StrikingBody.prepareRegion(partner.body, p.region);
  const variations = clock.variations === undefined
    ? {}
    : { variations: clock.variations };
  return {
    ...plan,
    ...variations,
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const { prepare: _prepare, ...prepared } = plan.prepare?.() ?? plan;
      const ready: number = clock.time("ready");
      const relax: number = clock.time("relax");
      function fit(
        t: number,
      ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
        const a: IAutoMovieResolvedBones = ownBones(
          resolve(prepared.posture(t)).pose,
        );
        const b: IAutoMovieResolvedBones = partnerBones(context.offset + t);
        return pair(
          a,
          b,
          ownRegion(a).normal,
          partnerRegion(b).normal,
          HEAD_REST_NEAR,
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
      return {
        ...prepared,
        ...variations,
        contacts: [
          ...prepared.contacts,
          {
            part: "head",
            kind: "bear",
            region: own,
            load: load(body),
            start: ready / duration,
            end: relax / duration,
            support: { kind: "person", subject: p.partner, region: p.region },
            material,
          },
        ],
      };
    },
  };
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
  return (HEAD_REST_RESTING * head) / model.mass;
}

/*
 * The aim at each second. A bearing contact reads current material, whereas
 * free transport gradually restores the feedback delay.
 */
function prepareFollowing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadRest>,
  p: IAutoMovieMotionHumanHeadRest,
  follow: (to: IAutoMovieVector3) => IHeadRestAimAngles,
  bearing: (t: number) => number,
): (t: number) => IHeadRestAimAngles {
  const target: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: p.partner,
    site: p.region,
  };
  const frame = AutoMovieMotionHumanFrame.prepareAt(
    { ...context, offset: 0 },
    { target },
  );
  return (t: number): IHeadRestAimAngles => {
    const delay: number = HumanPerception.HELD * (1 - bearing(t));
    return follow(frame(context.offset + t - delay).position);
  };
}

/*
 * The temple on the side of the performer the partner's region lies.
 */
function side(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadRest>,
  at: IAutoMovieVector3,
  heading: Parameters<typeof AutoMovieEngineQuaternion.rotateVector>[0],
): AutoMovieHumanoidRegion {
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    { x: 1, y: 0, z: 0 },
  );
  const head: IAutoMovieVector3 = prepareHumanTrunkRegion({
    body: context.body,
    region: "crown",
  })(context.entry.posture).point;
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
