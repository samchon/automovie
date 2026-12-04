import { EMBRACE_FROM_BEHIND_TORSO } from "./EMBRACE_FROM_BEHIND_TORSO";
import { EMBRACE_FROM_BEHIND_TIPS } from "./EMBRACE_FROM_BEHIND_TIPS";
import { EMBRACE_FROM_BEHIND_NEAR } from "./EMBRACE_FROM_BEHIND_NEAR";
import { prepareHumanTouchClockPhrase } from "../touch-contact/prepareHumanTouchClockPhrase";
import type { IEmbraceFromBehindPlacement } from "./IEmbraceFromBehindPlacement";
import { solveEmbraceFromBehind } from "./solveEmbraceFromBehind";
import { readEmbraceFromBehindNeck } from "./readEmbraceFromBehindNeck";
import { EMBRACE_FROM_BEHIND_LEAN } from "./EMBRACE_FROM_BEHIND_LEAN";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineKinematics,
  AutoMovieEngineSwivelArcs,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanEmbraceFromBehind,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPerformerReader,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieResolvedBone,
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmPhraseVisit } from "../../compose/internal/humanArmPhraseVisit";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareHumanArmTargetOrigin } from "../../compose/internal/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { prepareHumanRiseLegs } from "../../compose/internal/prepareHumanRiseLegs";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_FRAME_STEP } from "../../posture/internal/HUMAN_ARM_FRAME_STEP";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { humanAuditModelSegments } from "../../posture/internal/humanAuditModelSegments";
import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import { prepareAlignHumanHandSurface } from "../../posture/internal/prepareAlignHumanHandSurface";
import { prepareHumanCollidersReading } from "../../posture/internal/prepareHumanCollidersReading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { embraceTrunkClear } from "./embraceTrunkClear";
import { prepareKissBody } from "../kiss/prepareKissBody";
import { prepareTouchPartnerRest } from "../../touch/internal/prepareTouchPartnerRest";
import { requireOtherPerformer } from "../../touch/internal/requireOtherPerformer";

/**
 * Embrace a partner from behind. The stance and the head are one problem,
 * solved once (`solve`): the chin on the partner's shoulder, toward the
 * shoulder's region, and the chest on the partner's back, each contact collider
 * on collider as the audit reads two bodies (Mordatch, Todorov and Popović
 * 2012's contact violation), the bodies kept within the skin by trajopt's
 * collision term; the stance by the root's advance and shift on the planted
 * feet (the kiss's lean model, `kissBody`), with the knees' sink (up to
 * `SINK`), the lean's pitch and roll (the kiss's), the heels' raise (the kiss's
 * `RAISE`) and the neck's flexion, side bend, turn and protraction (the neck's
 * and head's ranges), by sco's trust-region SQP (`HumanSequentialConvex`). A
 * chin left farther than `NEAR` from the shoulder, a chest farther than `NEAR`
 * from the back, or bodies deeper in each other than the skin through the hold
 * (`embraceTrunkClear`) is refused with the measure. The hands meet on the
 * partner's abdomen, one placement for both: each palm on the partner's own
 * abdominal surface on its side of the midline (a ray from the abdomen's own
 * station). The flat fingertips turn toward the midline as far as their
 * actual geometry can go while staying a skin contact short of it. Both
 * arms are laid as one trajectory (`trajectoryArmGoal`) around every segment of the
 * partner the audit reads, the palms lying on the abdomen's. The places are
 * read where the partner stands at the start, the partner's segments the arms
 * keep clear of at every second the trajectory is planned on. Loaded windows: the
 * chest on the partner's torso bone it bears on (`LEAN`), the chin on the
 * shoulder, the palms on the abdomen.
 */
export const embraceFromBehind: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanEmbraceFromBehind> =
  {
    name: "embraceFromBehind",
    interrupts: {},
    plan: planEmbraceFromBehind,
  };

/*
 * Embrace a partner from behind. The stance and the head are one problem,
 * solved once (`solve`): the chin on the partner's shoulder, toward the
 * shoulder's region, and the chest on the partner's back, each contact collider
 * on collider as the audit reads two bodies (Mordatch, Todorov and Popović
 * 2012's contact violation), the bodies kept within the skin by trajopt's
 * collision term; the stance by the root's advance and shift on the planted
 * feet (the kiss's lean model, `kissBody`), with the knees' sink (up to
 * `SINK`), the lean's pitch and roll (the kiss's), the heels' raise (the kiss's
 * `RAISE`) and the neck's flexion, side bend, turn and protraction (the neck's
 * and head's ranges), by sco's trust-region SQP (`HumanSequentialConvex`). A
 * chin left farther than `NEAR` from the shoulder, a chest farther than `NEAR`
 * from the back, or bodies deeper in each other than the skin through the hold
 * (`embraceTrunkClear`) is refused with the measure. The hands meet on the
 * partner's abdomen, one placement for both: each palm on the partner's own
 * abdominal surface on its side of the midline (a ray from the abdomen's own
 * station). The flat fingertips turn toward the midline as far as their
 * actual geometry can go while staying a skin contact short of it. Both
 * arms are laid as one trajectory (`trajectoryArmGoal`) around every segment of the
 * partner the audit reads, the palms lying on the abdomen's. The places are
 * read where the partner stands at the start, the partner's segments the arms
 * keep clear of at every second the trajectory is planned on. Loaded windows: the
 * chest on the partner's torso bone it bears on (`LEAN`), the chin on the
 * shoulder, the palms on the abdomen.
 */
function planEmbraceFromBehind(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanEmbraceFromBehind>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanEmbraceFromBehind = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  AutoMovieMotionHumanRefusal.Bound.above("hold", p.hold, 0, "s");
  requireOtherPerformer(
    context.subject,
    p.partner,
    "a performer embraces another performer",
  );
  const shoulder: AutoMovieHumanoidRegion =
    (p.shoulder ?? "left") === "left" ? "shoulderLeft" : "shoulderRight";
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const carrying: AutoMovieHumanoidBone = partner.body.surfaces.regions[shoulder].bone;
  const bellyBone: AutoMovieHumanoidBone = partner.body.surfaces.regions.abdomen.bone;
  const bones: IAutoMovieResolvedBones = partner.prepareBones([
    ...EMBRACE_FROM_BEHIND_TORSO,
    carrying,
    bellyBone,
  ])(context.offset);

  // Bind the partner's entry colliders once for the stance residuals. Godot's
  // GodotConvexPolygonShape3D::_setup similarly prepares the fixed geometry
  // before get_closest_point_to supplies each new probe.
  const torso: IAutoMovieResolvedBones = listResolvedBones(
    EMBRACE_FROM_BEHIND_TORSO.flatMap((bone) => {
      const resolved = bones[AutoMovieEngineBoneIndex[bone]];
      return resolved === undefined ? [] : [resolved];
    }),
  );
  const readColliders = prepareHumanCollidersReading(partner.body);
  const backDistance = readColliders(torso).segment;
  function back(
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IDistance {
    return backDistance(point, point);
  }
  // The chin rests on the top of the shoulder, the shoulder's region:
  // rested halfway to the neck's side, the head lay in the partner's neck.
  const rest: IAutoMovieVector3 = StrikingBody.prepareRegion(partner.body, shoulder)(
    bones,
  ).point;
  // The shoulder the head rests on: the colliders of the region's bone.
  const topDistance = readColliders(
    listResolvedBones([bones[AutoMovieEngineBoneIndex[carrying]]!]),
  ).segment;
  function top(
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IDistance {
    return topDistance(point, point);
  }
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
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

  // Place both palms from the same abdominal station. A parallel ray outside
  // a narrow abdomen can land on the partner's arm instead of the torso.
  const belly: IAutoMovieMotionHumanStrikingBody.IRegionResult =
    StrikingBody.prepareRegion(partner.body, "abdomen")(bones);
  const abdomen: IAutoMovieResolvedBone =
    bones[
      AutoMovieEngineBoneIndex[bellyBone]
    ]!;
  const leftward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    abdomen.worldRotation,
    { x: 1, y: 0, z: 0 },
  );
  const upright: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    abdomen.worldRotation,
    { x: 0, y: 1, z: 0 },
  );
  function digits(
    side: AutoMovieHumanSide,
  ): IAutoMovieHumanoidSurfaces.IFrame[] {
    return EMBRACE_FROM_BEHIND_TIPS.map(
      (
        tip: IAutoMovieMotionHumanHand.DigitSurface,
      ): IAutoMovieHumanoidSurfaces.IFrame =>
        body.surfaces.regions[`${tip}${side === "left" ? "Left" : "Right"}`],
    );
  }
  const tipsBySide: Record<
    AutoMovieHumanSide,
    IAutoMovieHumanoidSurfaces.IFrame[]
  > = { left: digits("left"), right: digits("right") };
  const flat: IAutoMovieResolvedBones = body.poseResolution.prepareTuples(
    [
      "leftHand",
      "rightHand",
      ...tipsBySide.left.map((tip) => tip.bone),
      ...tipsBySide.right.map((tip) => tip.bone),
    ],
  )({
    ...HumanHandShape("left", "flat"),
    ...HumanHandShape("right", "flat"),
  })({ skeleton: body.skeleton.id, root: null });
  const leftPalm = HumanHand.prepareOffset(body, "left", "palm", "flat")();
  const tips: number =
    body.measure.hand -
    AutoMovieEngineVector3.length(leftPalm.point) +
    EMBRACE_FROM_BEHIND_NEAR;
  function place(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    const sign: number = side === "left" ? 1 : -1;
    const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      leftward,
      -sign,
    );
    const site: IAutoMovieMotionHumanStrikingBody.IRegionResult =
      StrikingBody.prepareRegion(partner.body, "abdomen", {
        up: 0,
        out: sign * tips,
      })(bones);
    const palm: IAutoMovieMotionHumanHand.IFrame = side === "left"
      ? leftPalm
      : HumanHand.prepareOffset(body, side, "palm", "flat")();
    const hand: IAutoMovieResolvedBone =
      flat[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!;
    const inverse: ReturnType<typeof AutoMovieEngineQuaternion.inverse> =
      AutoMovieEngineQuaternion.inverse(hand.worldRotation);
    const offsets: IAutoMovieVector3[] = tipsBySide[side].map(
      (tip: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
                tip,
              )(flat[AutoMovieEngineBoneIndex[tip.bone]]!),
              hand.worldPosition,
            ),
          ),
          palm.point,
        ),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      site.normal,
      -1,
    );
    const room: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(belly.point, site.point),
      inward,
    );
    const forward: IAutoMovieVector3 | undefined = embraceForward(
      palm,
      offsets,
      normal,
      inward,
      upright,
      room - EMBRACE_FROM_BEHIND_NEAR,
    );
    if (forward === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "region",
        value: room,
        reason: `the ${side} palm on the abdomen leaves ${Math.round(1000 * room)} mm for its flat fingers to face the midline`,
        fix: "place the embrace lower on a wider part of the abdomen",
      });
    return prepareHumanArmTargetTarget(
      body,
      side,
      "palm",
      "flat",
    )({
      point: site.point,
      rotation: prepareAlignHumanHandSurface(palm)({ normal, forward }),
      bend: AutoMovieMotionHumanBend.prepareHang(body, side, 0.2)(entry),
    });
  }

  const chin: IAutoMovieVector3 = prepareHumanTrunkRegion({ body, region: "chin" })(
    entry,
  ).point;
  const approach: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(chin, rest),
  );
  const clock: IAutoMovieMotionClock = prepareHumanTouchClockPhrase(context, {
    reach: approach,
    hold: p.hold,
    manner: p.manner,
  });
  const share: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const duration: number = clock.end;

  // The lean and the chin are solved against the partner as the partner
  // stands at every frame of the hold, where the audit reads the two.
  const held: number[] = [];
  for (
    let t: number = clock.time("ready");
    t < clock.time("relax");
    t += HUMAN_ARM_FRAME_STEP
  )
    held.push(context.offset + t);
  held.push(context.offset + clock.time("relax"));
  const solved: IEmbraceFromBehindPlacement = solveEmbraceFromBehind(
    body,
    entry,
    stance,
    { back, top, rest },
    p.partner,
    embraceTrunkClear(body, partner, held),
  );
  const leaning: {
    pitch: number;
    roll: number;
    raise: number;
    sink: number;
    advance: number;
    shift: number;
  } = {
    pitch: solved.pitch,
    roll: solved.roll,
    raise: solved.raise,
    sink: solved.sink,
    advance: solved.advance,
    shift: solved.shift,
  };
  const pose: IAutoMovieResolvedBones = preparePoseBones(body, ["leftHand", "rightHand"])(
    context.entry.pose,
  );
  const lean = prepareKissBody(body, stance, false);
  const frame: IAutoMovieMotionHumanFrame = {
    origin: entry.root,
    yaw: entry.yaw,
  };
  function arm(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
    const target: IAutoMovieMotionHumanArmTarget.ITarget = place(side);
    return {
      ...humanArmPhraseVisit({
        body,
        clock,
        side,
        origin: prepareHumanArmTargetOrigin(body, side, "palm")(pose, frame),
        target: (): IAutoMovieMotionHumanArmTarget.ITarget => target,
      }),
      reads: ["root", `${side}Arm`, `${side}Hand`],
    };
  }
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseUnder(context, duration),
    clock,
    primitives: [
      {
        channels: ["root", "trunk"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture =>
          lean(posture, leaning, share(t)),
      },
      // Risen heels, the feet on their forefeet, as the kiss rises.
      ...(solved.raise > 0
        ? prepareHumanRiseLegs({
            body,
            stance,
            start: 0,
            end: duration,
            degrees: (t: number): number => solved.raise * share(t),
          })
        : []),
      {
        channels: ["head"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture =>
          readEmbraceFromBehindNeck(posture, solved, share(t)),
      },
      arm("left"),
      arm("right"),
    ],
    contact: "stroke",
  });
  // The arms reach around the partner's waist and back: each arm's goal
  // carries the partner's trunk, thighs and arms as the partner stands
  // at that second, the abdomen's segments and their neighbours as the
  // ones the palm lies on, the rest as ones the arm keeps clear of, as a
  // touch's do (`touchHold.others`). The partner is read at every second
  // the trajectory is planned on, so a partner who sways while held is kept
  // clear where the audit reads them, not where they stood at the start.
  // The arms keep clear of every segment of the partner the audit reads
  // (`humanAuditModelSegments`), the abdomen's they rest on excepted.
  const around: readonly AutoMovieHumanoidBone[] = humanAuditModelSegments(
    partner.body,
  );
  const partnerBones = partner.prepareBones(around);
  const resting = prepareTouchPartnerRest(
    partner.body,
    around,
    "abdomen",
    body.measure.hand,
  );
  function prepareEncircled(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) => {
      const shown: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...shown.limbs,
      };
      if (limbs.leftArm === undefined && limbs.rightArm === undefined)
        return shown;
      const now: IAutoMovieResolvedBones = partnerBones(context.offset + t);
      const { clear, rests } = resting(now)();
      for (const limb of ["leftArm", "rightArm"] as const) {
        const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
        if (goal !== undefined)
          limbs[limb] = {
            ...goal,
            clear: [...(goal.clear ?? []), ...clear],
            rests: [...(goal.rests ?? []), ...rests],
          };
      }
      return { ...shown, limbs };
    };
  }
  function wrap(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
    const { prepare: _prepare, ...prepared } = source;
    return {
      ...prepared,
      posture: prepareEncircled(source.posture),
      preparePosture: (channels) =>
        prepareEncircled(source.preparePosture?.(channels) ?? source.posture),
    };
  }
  const encircled: IAutoMovieMotionHumanActionPlan = {
    ...wrap(plan),
    ...(plan.prepare === undefined
      ? {}
      : { prepare: () => wrap(plan.prepare!()) }),
  };
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    plan: encircled,
    side: "left",
    span: {
      start: 0,
      ready: clock.time("ready"),
      relax: clock.time("relax"),
      end: duration,
    },
    with: [
      {
        side: "right",
      },
    ],
  });
  const from: number = clock.time("ready") / duration;
  const to: number = clock.time("relax") / duration;
  const contacts: readonly IAutoMovieMotionHumanContactWindow[] = [
      {
        part: "chest",
        kind: "bear",
        region: "sternum",
        load: EMBRACE_FROM_BEHIND_LEAN,
        start: from,
        end: to,
        support: {
          kind: "person",
          subject: p.partner,
          bone: solved.chest,
        },
      },
      {
        part: "head",
        kind: "bear",
        region: "chin",
        start: from,
        end: to,
        support: { kind: "person", subject: p.partner, region: shoulder },
      },
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
          part: side === "left" ? "leftHand" : "rightHand",
          kind: "bear",
          region: side === "left" ? "palmLeft" : "palmRight",
          start: from,
          end: to,
          support: {
            kind: "person",
            subject: p.partner,
            region: "abdomen",
          },
        }),
      ),
  ];
  function withContacts(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
    const { prepare, ...plan } = source;
    return {
      ...plan,
      contacts: [...source.contacts, ...contacts],
      ...(prepare === undefined ? {} : { prepare: () => withContacts(prepare()) }),
    };
  }
  return withContacts(traced);
}

/*
 * The nearest orientation to across the abdomen whose flat fingertips stay
 * on the palm's side. The anatomical ray fixes the abdominal point and its
 * normal before any arm moves. Rodrigues' fixed-axis rotation (Lynch and
 * Park, Modern Robotics, §3.2.3, Eq. 3.51) keeps the normal component of each
 * fingertip fixed. The other two components project onto the midline direction
 * as `a cos(turn) + b sin(turn)`. Each tip excludes one open interval per
 * revolution. The closest angle outside their union still points toward the
 * midline.
 * ://hades.mech.northwestern.edu/images/7/7e/MR-2up-v2.pdf
 * @see https://hades.mech.northwestern.edu/images/7/7e/MR-2up-v2.pdf
 */
function embraceForward(
  palm: IAutoMovieMotionHumanHand.IFrame,
  offsets: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  inward: IAutoMovieVector3,
  upright: IAutoMovieVector3,
  room: number,
): IAutoMovieVector3 | undefined {
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    inward,
    normal,
    -AutoMovieEngineVector3.dot(inward, normal),
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.dot(tangent, tangent) > 0
      ? tangent
      : AutoMovieEngineVector3.addScaled(
          upright,
          normal,
          -AutoMovieEngineVector3.dot(upright, normal),
        ),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    normal,
    forward,
  );
  const rise: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    across,
    AutoMovieEngineVector3.dot(across, upright) >= 0 ? 1 : -1,
  );
  const restForward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      palm.forward,
      palm.normal,
      -AutoMovieEngineVector3.dot(palm.forward, palm.normal),
    ),
  );
  const restSide: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    palm.normal,
    restForward,
  );
  const upSide: IAutoMovieVector3 = AutoMovieEngineVector3.cross(normal, rise);
  const riseForward: number = AutoMovieEngineVector3.dot(inward, rise);
  const riseLateral: number = AutoMovieEngineVector3.dot(inward, upSide);
  const acrossForward: number = AutoMovieEngineVector3.dot(inward, forward);
  const acrossLateral: number = AutoMovieEngineVector3.dot(inward, across);
  const perpendicular: number = AutoMovieEngineVector3.dot(inward, normal);
  const ranges: [number, number][] = [];
  for (const tip of offsets) {
    const along: number = AutoMovieEngineVector3.dot(tip, restForward);
    const lateral: number = AutoMovieEngineVector3.dot(tip, restSide);
    const arc: IAutoMovieSwivelArcs.IArc | "all" | null =
      AutoMovieEngineSwivelArcs.above(
        {
          a: AutoMovieEngineVector3.dot(tip, palm.normal) * perpendicular,
          b: along * acrossForward + lateral * acrossLateral,
          c: along * riseForward + lateral * riseLateral,
        },
        room,
      );
    if (arc === "all") return undefined;
    if (arc === null) continue;
    for (const cycle of [-360, 0, 360])
      ranges.push([arc.from + cycle, arc.to + cycle]);
  }
  const up: number = firstOpenTurn(ranges);
  if (up === 0) return forward;
  const down: number = firstOpenTurn(
    ranges.map(([from, to]): [number, number] => [-to, -from]),
  );
  const turn: number = up <= down ? up : -down;
  if (Math.abs(turn) > 90) return undefined;
  const radians: number = turn * AutoMovieEngineQuaternion.DEG2RAD;
  return AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.scale(forward, Math.cos(radians)),
    rise,
    Math.sin(radians),
  );
}

/*
 * The first nonnegative angle outside the union of the open intervals.
 */
function firstOpenTurn(ranges: [number, number][]): number {
  let angle: number = 0;
  for (const [from, to] of ranges.sort(([a], [b]): number => a - b)) {
    if (from >= angle) break;
    angle = Math.max(angle, to);
  }
  return angle;
}
