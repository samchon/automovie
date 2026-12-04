import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingLegGoals } from "../striking-legs/prepareStrikingLegGoals";
import { prepareStrikingTrunkBones } from "../striking-body/prepareStrikingTrunkBones";
import { readStrikingRegionFrame } from "../striking-body/readStrikingRegionFrame";
import { readStrikingGuardBones } from "../striking-actions/readStrikingGuardBones";
import { measureStrikingFistRadius } from "../striking-contact/measureStrikingFistRadius";
import { readStrikingStanceJoints } from "../striking-guard/readStrikingStanceJoints";
import { readStrikingEntryFeet } from "../striking-target/readStrikingEntryFeet";
import { readStrikingEntryLead } from "../striking-target/readStrikingEntryLead";
import { prepareStrikingGuard } from "../striking-guard/prepareStrikingGuard";
import type { IStrikingDefenceTiming } from "./IStrikingDefenceTiming";
import type { IStrikingDefenceFootwork } from "./IStrikingDefenceFootwork";
import type { IStrikingDefenceSight } from "./IStrikingDefenceSight";
import { prepareStrikingDefenceWeight } from "./prepareStrikingDefenceWeight";
import { prepareStrikingDefenceRamp } from "./prepareStrikingDefenceRamp";
import { prepareStrikingDefenceGoals } from "./prepareStrikingDefenceGoals";
import { readStrikingDefenceSide } from "./readStrikingDefenceSide";

/** Prepare the staged body geometry and sample it against the placed incoming line. */
export function prepareStrikingDefenceGeometry(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
  timing: IStrikingDefenceTiming,
  footwork?: IStrikingDefenceFootwork,
): () => IAutoMovieMotionHumanActionPlan.Read {
  const p: IAutoMovieMotionHumanDefend.IParams = context.params;
  const body = context.body;
  const m = body.measure;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.joints,
    ...readStrikingStanceJoints(entry.joints),
  };
  const lead: AutoMovieHumanSide = readStrikingEntryLead(context.entry);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const feet: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = readStrikingEntryFeet(context.entry);

  // What the defender sees: the attacker's limb moving most toward the
  // struck region, and the line from it to the region.
  const own: IAutoMovieResolvedBones = prepareStrikingTrunkBones(body, [
    body.surfaces.regions[timing.region].bone,
  ])(entry);
  // The point within the region is the strike's own, so the defence goes
  // where the strike is aimed.
  const aimed: IAutoMovieHumanoidSurfaces.ITangent | undefined =
    timing.attack.motion.aimed;
  const frame: IAutoMovieHumanoidSurfaces.IFrame = readStrikingRegionFrame(
    body,
    timing.region,
    aimed,
  );
  const regionAt: IAutoMovieHumanoidSurfaces.IPlaceResult =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    )(own[AutoMovieEngineBoneIndex[frame.bone]]!);
  const limbs: AutoMovieHumanoidBone[] =
    timing.attack.family === "punch"
      ? ["leftHand", "rightHand"]
      : timing.attack.family === "kick"
        ? ["leftFoot", "rightFoot"]
        : ["leftLowerLeg", "rightLowerLeg"];
  const requested: readonly AutoMovieHumanoidBone[] = limbs;
  const indices: number[] = limbs.map(
    (bone) => AutoMovieEngineBoneIndex[bone],
  );
  const watched: number = timing.read;
  const past: number = watched - 1 / 24;
  const attackedSide: AutoMovieHumanSide = readStrikingDefenceSide(
    timing.region,
    lead,
  );
  const w: (t: number) => number = prepareStrikingDefenceWeight(timing);
  const releasing: ((t: number) => number) | undefined =
    footwork !== undefined && footwork.release > timing.begin
      ? prepareStrikingDefenceRamp(
          footwork.release,
          timing.begin + timing.movement - footwork.release,
        )
      : undefined;
  const recovering: (t: number) => number = prepareStrikingDefenceRamp(
    timing.hold,
    timing.recovery,
  );
  const trunkLength: number = m.eyeHeight - m.hipHeight;
  const clear: number = m.headRadius + measureStrikingFistRadius(m.hand) + 0.04;
  const checking: AutoMovieHumanSide | undefined =
    p.kind === "check" ? attackedSide : undefined;
  const support: IAutoMovieVector3 | undefined =
    checking === undefined
      ? undefined
      : feet[checking === "left" ? "right" : "left"].ankle;
  const over: IAutoMovieVector3 =
    support === undefined
      ? { x: 0, y: 0, z: 0 }
      : AutoMovieEngineVector3.scale(
          { x: support.x - entry.root.x, y: 0, z: support.z - entry.root.z },
          0.6,
        );
  const shownBones: AutoMovieHumanoidBone[] = [...readStrikingGuardBones(body)];
  if (!shownBones.includes(frame.bone)) shownBones.push(frame.bone);
  if (p.kind === "highBlock") {
    const temple: AutoMovieHumanoidBone =
      body.surfaces.regions[
        attackedSide === "left" ? "templeLeft" : "templeRight"
      ].bone;
    if (!shownBones.includes(temple)) shownBones.push(temple);
  }
  if (p.kind === "check") {
    const hip: AutoMovieHumanoidBone =
      attackedSide === "left" ? "leftUpperLeg" : "rightUpperLeg";
    if (!shownBones.includes(hip)) shownBones.push(hip);
  }
  const trunk = prepareStrikingTrunkBones(body, shownBones);
  const legs = prepareStrikingLegGoals(body, feet, {
    left: checking !== "left",
    right: checking !== "right",
  });
  const guard = prepareStrikingGuard(body, { lead }, {});
  const goalFor = prepareStrikingDefenceGoals(
    { body, kind: p.kind, region: timing.region, aimed, frame },
    attackedSide,
  );
  return function observe(): IAutoMovieMotionHumanActionPlan.Read {
    // Admit the performer with the observation so the waiting pose needs
    // no opponent. Both reads see the attack as currently placed.
    const attacker: IAutoMovieMotionHumanPerformerReader = context.performer(
      timing.attack.subject,
    );
    const opponentAt = attacker.prepareBones(requested);
    const now: IAutoMovieResolvedBones = opponentAt(watched);
    const before: IAutoMovieResolvedBones = opponentAt(past);
    let weapon: IAutoMovieVector3 = now[indices[0]!]!.worldPosition;
    let best: number = -Infinity;
    for (const index of indices) {
      const at: IAutoMovieVector3 = now[index]!.worldPosition;
      const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at,
        before[index]!.worldPosition,
      );
      const toward: number = AutoMovieEngineVector3.dot(
        velocity,
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(regionAt.point, at),
        ),
      );
      if (toward > best) {
        best = toward;
        weapon = at;
      }
    }
    const incoming: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(regionAt.point, weapon),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(up, incoming),
    );
    const outside: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(weapon, regionAt.point),
        across,
      ) > 0
        ? -1
        : 1;
    const sight: IStrikingDefenceSight = {
      incoming,
      across,
      outside,
    };
    const goals = goalFor(sight);

    // Whole-body evasions: the head's displacement in the trunk's lean and
    // the root's dip and shift.
    // The lean that moves the eyes `lateral` off the hips' vertical; a
    // displacement past the trunk's own length is no lean at all.
    function tilt(lateral: number): number {
      return readStrikingDefenceTilt(lateral, trunkLength);
    }
    let shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let roll: number = 0;
    let pitch: number = 0;
    if (p.kind === "slip") {
      shift = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(across, outside * 0.3 * clear),
        {
          x: 0,
          y: -0.02 * m.stature,
          z: 0,
        },
      );
      roll =
        readStrikingDefenceSideRoll(entry.yaw, AutoMovieEngineVector3.scale(across, outside)) *
        tilt(0.7 * clear);
    } else if (p.kind === "roll") {
      shift = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(across, outside * 0.3 * clear),
        {
          x: 0,
          y: -2 * m.headRadius,
          z: 0,
        },
      );
      pitch = 15;
      roll =
        readStrikingDefenceSideRoll(entry.yaw, AutoMovieEngineVector3.scale(across, outside)) *
        tilt(0.5 * clear);
    } else if (p.kind === "sway") {
      shift = AutoMovieEngineVector3.scale(
        { x: incoming.x, y: 0, z: incoming.z },
        0.3 * clear,
      );
      pitch = -tilt(0.7 * clear * 1.5);
    }

    const movement: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shift,
      over,
    );
    function base(k: number, t: number): IAutoMovieMotionHumanPosture {
      return {
        root: AutoMovieEngineVector3.add(
          entry.root,
          AutoMovieEngineVector3.scale(movement, k),
        ),
        yaw: entry.yaw,
        pitch: entry.pitch + pitch * k,
        roll: entry.roll + roll * k,
        joints: { ...joints },
        limbs: footwork?.legs(t) ?? legs(),
      };
    }
    return (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const k: number = w(t);
      const posture: IAutoMovieMotionHumanPosture = base(k, t);
      const bones: IAutoMovieResolvedBones = trunk(posture, projection);

      // Arms and the checking leg as goals on the defender's own body.
      const target: Partial<IAutoMovieMotionHumanPosture["limbs"]> = goals(
        posture,
        bones,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
        ...guard(bones),
      };
      for (const { limb, leg } of REACHED) {
        const goal: IAutoMovieHumanLimbGoal | undefined = target[limb];
        const from: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
        if (goal === undefined || from === undefined) continue;
        const ratio: number =
          leg && releasing !== undefined ? releasing(t) - recovering(t) : k;
        // Each goal starts from the guard of this moment.
        limbs[limb] = {
          point: AutoMovieEngineVector3.prepareLerp(
            from.point,
            goal.point,
          )(ratio),
          bend: AutoMovieEngineVector3.prepareLerp(
            from.bend,
            goal.bend,
          )(ratio),
          ...(from.rotation !== undefined && goal.rotation !== undefined
            ? {
                rotation: AutoMovieEngineQuaternion.prepareSlerp(
                  from.rotation,
                  goal.rotation,
                )(ratio),
              }
            : {}),
          ...(ratio <= 1e-9 && from.planted === true
            ? {
                planted: true,
                ...(from.contact === undefined
                  ? {}
                  : { contact: from.contact }),
              }
            : {}),
        };
      }
      return { ...posture, limbs };
    };
  };
}

function readStrikingDefenceTilt(lateral: number, trunk: number): number {
  if (lateral >= trunk)
    throw new Error(
      `A defence's head displacement of ${lateral.toFixed(3)} m exceeds the trunk's ${trunk.toFixed(3)} m`,
    );
  return (Math.asin(lateral / trunk) * 180) / Math.PI;
}

function readStrikingDefenceSideRoll(yaw: number, direction: IAutoMovieVector3): number {
  const r: number = (yaw * Math.PI) / 180;
  const left: IAutoMovieVector3 = { x: Math.cos(r), y: 0, z: -Math.sin(r) };
  return AutoMovieEngineVector3.dot(direction, left) > 0 ? -1 : 1;
}

const REACHED: readonly {
  limb: "leftArm" | "rightArm" | "leftLeg" | "rightLeg";
  leg: boolean;
}[] = [
  { limb: "leftArm", leg: false },
  { limb: "rightArm", leg: false },
  { limb: "leftLeg", leg: true },
  { limb: "rightLeg", leg: true },
];
