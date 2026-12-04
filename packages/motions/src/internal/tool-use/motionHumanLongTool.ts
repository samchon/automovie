import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanLongTool,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { HumanHandAxis } from "../../posture/internal/HumanHandAxis";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import {
  prepareHumanHandAlignment,
} from "../../posture/internal/prepareHumanHandAlignment";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanHeldPoint } from "../../compose/internal/prepareHumanHeldPoint";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";
import type { ILongToolStroke } from "./ILongToolStroke";
import type { ILongToolStrokePose } from "./ILongToolStrokePose";
import { prepareLongToolStroke } from "./prepareLongToolStroke";
import { selectHeldPropHand } from "../prop-custody/selectHeldPropHand";
import { prepareToolWorkPhase } from "./prepareToolWorkPhase";

/* Prepare both arms as one held tool trajectory over planted feet. */
export function motionHumanLongTool(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLongTool.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params } = context;
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    params.count ?? 3,
  );
  const trail: AutoMovieHumanSide =
    params.hand ?? selectHeldPropHand(entry.holds, params.prop, undefined);
  const lead: AutoMovieHumanSide = trail === "left" ? "right" : "left";
  const yaw: number = entry.posture.yaw;
  const axes: (v: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });

  // The held tool: its face and line in the trailing hand's frame.
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    trail,
    params.prop,
  );
  const face: IAutoMovieMotionHumanHeld.IPointResult =
    prepareHumanHeldPoint(held)("face");
  const length: number = AutoMovieEngineVector3.length(face.point);
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    face.point,
    1 / length,
  );
  const align: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ) => IAutoMovieQuaternion = prepareHumanHandAlignment({
    normal: line,
    forward: face.direction,
  });

  // The body where it stands.
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    "hips",
    "chest",
    "leftUpperArm",
    "rightUpperArm",
  ])(entry.pose);
  const hips: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const leftShoulder: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
  const rightShoulder: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const trailShoulder: IAutoMovieVector3 =
    trail === "left" ? leftShoulder : rightShoulder;
  const leadShoulder: IAutoMovieVector3 =
    trail === "left" ? rightShoulder : leftShoulder;
  const stroke: ILongToolStroke = prepareLongToolStroke({
    stroke: params.stroke,
    at: params.at,
    to: params.to,
    length,
    forward: axes({ x: 0, y: 0, z: 1 }),
    leadward: axes({ x: lead === "left" ? 1 : -1, y: 0, z: 0 }),
    chest: bones[AutoMovieEngineBoneIndex.chest]!.worldPosition,
    hips,
    trail: trailShoulder,
    lead: leadShoulder,
  });
  // The shoulder to the closed hand's grip: the arm and half the hand.
  const arm: number =
    body.measure.upperArm + body.measure.forearm + body.measure.hand / 2;
  // The trunk bows toward a low work point about the hips, which brings
  // the shoulder forward and down: the contact is reached from there.
  const down: number = Math.max(
    0,
    Math.min(1, (hips.y - params.at.y) / body.measure.hipHeight),
  );
  const bowed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hips,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(
            { x: 0, y: 1, z: 0 },
            axes({ x: 0, y: 0, z: 1 }),
          ),
        ),
      )(BOW * down),
      AutoMovieEngineVector3.subtract(trailShoulder, hips),
    ),
  );
  const far: number = AutoMovieEngineVector3.distance(stroke.contact, bowed);
  if (far > REACH_LIMIT * arm)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: far,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: REACH_LIMIT * arm,
        unit: "m",
      },
      reason: `the ${params.prop}'s grip at contact lies ${far.toFixed(2)} m from the trailing shoulder, beyond the ${(REACH_LIMIT * arm).toFixed(2)} m the arm reaches`,
      fix: "stand the performer nearer the work point",
    });

  const period: number = stroke.period;
  const recover: number = REACH + cycles * period;
  const duration: number = recover + REACH;
  function ratio(t: number): number {
    return t / duration;
  }
  const events: IAutoMovieMotionEvent[] = [{ name: "ready", time: REACH }];
  for (let k: number = 1; k <= cycles; k++)
    for (const mark of stroke.marks)
      events.push({
        name: `${mark.name}${k}`,
        time: REACH + (k - 1 + mark.share) * period,
      });
  events.push({ name: "recover", time: recover });

  const phaseAt: (t: number) => number = prepareToolWorkPhase(
    REACH,
    recover,
    period,
    0,
  );
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Foot`,
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      }),
    ),
    {
      part: `${lead}Hand`,
      kind: "grip",
      start: ratio(REACH),
      end: ratio(recover),
      support: { kind: "prop", subject: params.prop, carries: false },
    },
  ];
  const trailGrip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    trail,
    "grip",
  )();
  const leadGrip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    lead,
    "grip",
  )();
  const alignLead: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ) => IAutoMovieQuaternion = prepareHumanHandAlignment(leadGrip);

  // The sunk root and the planted legs under it, the same all along.
  const deepest: number = BOW * down;
  const root: IAutoMovieVector3 = {
    ...entry.posture.root,
    y: entry.posture.root.y - SINK * body.measure.stature * down,
  };
  const stood: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
    ...entry.posture,
    root,
  };
  const leftLeg: IAutoMovieHumanLimbGoal = prepareHumanLegGoal(body, "left")(
    stood,
    entry.feet.left,
    true,
  );
  const rightLeg: IAutoMovieHumanLimbGoal = prepareHumanLegGoal(body, "right")(
    stood,
    entry.feet.right,
    true,
  );
  const elbow: ReturnType<typeof prepareElbow> = prepareElbow(
    trailShoulder,
    stroke.leadward,
  );
  const closed: ReturnType<typeof prepareClosed> = prepareClosed(
    leadGrip.point,
    alignLead,
    stroke.chest,
  );

  function posture(t: number): IAutoMovieMotionHumanPosture {
    const pose: ILongToolStrokePose = stroke.pose(phaseAt(t));
    // The trailing hand holds the tool laid on the stroke's line.
    const rotation: IAutoMovieQuaternion = align({
      normal: pose.line,
      forward: pose.facing,
    });
    const trailArm: IAutoMovieHumanLimbGoal = {
      point: AutoMovieEngineVector3.subtract(
        pose.grip,
        AutoMovieEngineQuaternion.rotateVector(rotation, trailGrip.point),
      ),
      rotation,
      contact: trailGrip.point,
      bend: elbow(pose.grip),
    };
    // The lead hand closes on the line at its slide, from the body's side.
    const leadArm: IAutoMovieHumanLimbGoal = closed(
      AutoMovieEngineVector3.add(
        pose.grip,
        AutoMovieEngineVector3.scale(pose.line, pose.slide),
      ),
      pose.line,
    );
    return {
      ...entry.posture,
      root: { ...root },
      pitch: entry.posture.pitch + deepest * pose.reach,
      limbs: {
        ...entry.posture.limbs,
        leftLeg,
        rightLeg,
        ...(trail === "left"
          ? { leftArm: trailArm, rightArm: leadArm }
          : { rightArm: trailArm, leftArm: leadArm }),
      },
    };
  }
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events,
    contacts,
    posture,
  };
  return trajectoryArmGoal({
    context,
    plan,
    side: trail,
    rest: prepareHumanArmAnglesAngles(trail)(entry.pose),
    grasp: ["hand"],
    with: [
      {
        side: lead,
        rest: prepareHumanArmAnglesAngles(lead)(entry.pose),
        grasp: ["hand"],
      },
    ],
    span: { start: 0, ready: REACH, relax: duration - REACH, end: duration },
  });
}

/*
 * A hand closed round a line at a point, the palm toward it from the chest's
 * side.
 */
function prepareClosed(
  contact: IAutoMovieVector3,
  align: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ) => IAutoMovieQuaternion,
  chest: IAutoMovieVector3,
): (
  point: IAutoMovieVector3,
  line: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  return (
    point: IAutoMovieVector3,
    line: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      chest,
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        toward,
        AutoMovieEngineVector3.scale(
          line,
          AutoMovieEngineVector3.dot(toward, line),
        ),
      ),
    );
    const rotation: IAutoMovieQuaternion = align({ normal, forward: line });
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    );
    return {
      point: wrist,
      rotation,
      contact,
      bend: AutoMovieEngineVector3.add(
        wrist,
        AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(normal, -0.2), {
          x: 0,
          y: -0.15,
          z: 0,
        }),
      ),
    };
  };
}

/*
 * The trailing elbow's hint: below the middle of the arm, out toward its own
 * side.
 */
function prepareElbow(
  shoulder: IAutoMovieVector3,
  leadward: IAutoMovieVector3,
): (grip: IAutoMovieVector3) => IAutoMovieVector3 {
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(leadward, -0.15),
    { x: 0, y: -0.15, z: 0 },
  );
  return (grip: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      {
        x: grip.x + (shoulder.x - grip.x) * 0.5,
        y: grip.y + (shoulder.y - grip.y) * 0.5,
        z: grip.z + (shoulder.z - grip.z) * 0.5,
      },
      out,
    );
}

/*
 * Seconds the hands take to bring the tool from where it is held to the
 * stroke's start, and back after: provisional.
 */
const REACH: number = 0.6;

/*
 * The farthest a trailing hand's grip reaches from its shoulder at a stroke's
 * contact, over the arm's length to the grip: provisional, a straight arm with
 * the shoulder drawn forward.
 */
const REACH_LIMIT: number = 1.05;

/*
 * The deepest a trunk bows toward a low work point, degrees: provisional.
 */
const BOW: number = 45;

/*
 * How far the pelvis sinks for work at the ground, over stature: provisional, a
 * wide working stance.
 */
const SINK: number = 0.06;
