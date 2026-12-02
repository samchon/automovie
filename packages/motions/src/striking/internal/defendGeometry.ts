import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { StrikingBody } from "./StrikingBody";
import { prepareStrikingGuard } from "./StrikingGuard";
import { StrikingGuardBones } from "./StrikingGuardBones";
import { StrikingLegGoals } from "./StrikingLegGoals";
import { StrikingQuality } from "./StrikingQuality";
import { StrikingStance } from "./StrikingStance";
import { StrikingTarget } from "./StrikingTarget";
import type { defendFootwork } from "./defendFootwork";
import { defendGoals } from "./defendGoals";

/*
 * A built defence: what the defender sees at its read second turned into a
 * posture per second.
 *
 * The defender sees the attacker's moving limb (the hand, foot or shin whose
 * velocity over the last 1/24 s points most toward the struck region) and the
 * line from it to the region on its own body. Whole-body evasions move the head
 * off that line through the trunk's lean and the root's dip and shift: a `slip`
 * leans the head 0.7 of the clearance (the head's radius, the fist's and a 4 cm
 * margin) outside the weapon and shifts the root 0.3 of it, 2 % of stature
 * down; a `roll` drops the root two head radii with a 15 degree forward lean; a
 * `sway` leans back until the head clears. The arms and the checking leg go to
 * goals on the defender's own body (defendGoals), reached from the guard
 * with the movement's minimum-jerk share and left again over the recovery. A
 * check stands over the supporting foot, the root moved 0.6 of the way to its
 * ankle. The shares are provisional.
 */
export namespace defendGeometry {
  /*
   * How far into its movement a defence is at a second: in on a minimum-jerk
   * share over the movement from the start, out over the recovery from the
   * hold.
   * Parameter timing: The defence's start, movement, hold and recovery, seconds.
   * Returns: For the defence's seconds, 0 to 1.
   */
  export function prepareWeight(
    timing: Pick<ITiming, "begin" | "movement" | "hold" | "recovery">,
  ): (t: number) => number {
    const into: (t: number) => number = prepareRamp(
      timing.begin,
      timing.movement,
    );
    const out: (t: number) => number = prepareRamp(
      timing.hold,
      timing.recovery,
    );
    return (t: number): number => into(t) - out(t);
  }

  /*
   * A minimum-jerk share over a length from a start.
   * Parameter start: Where the share begins, seconds.
   * Parameter length: How long it lasts, seconds.
   * Returns: For the seconds, the share.
   */
  export function prepareRamp(
    start: number,
    length: number,
  ): (t: number) => number {
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => share((t - start) / length);
  }

  /*
   * The trunk's tilt that carries the head a lateral distance: its arcsine over
   * the trunk's length.
   * Parameter lateral: The head's displacement, metres.
   * Parameter trunk: The trunk's length, eyes to hips, metres.
   * Returns: Degrees.
   * When the displacement reaches the trunk's length.
   */
  export function tilt(lateral: number, trunk: number): number {
    if (lateral >= trunk)
      throw new Error(
        `A defence's head displacement of ${lateral.toFixed(3)} m exceeds the trunk's ${trunk.toFixed(3)} m`,
      );
    return (Math.asin(lateral / trunk) * 180) / Math.PI;
  }

  /*
   * A defence's timing, seconds from its start unless stated.
   */
  export interface ITiming {
    /*
     * The struck region.
     */
    region: AutoMovieHumanoidRegion;

    /*
     * The strike.
     */
    attack: IAutoMovieMotionHumanPlacedAction;

    /*
     * The movement's start.
     */
    begin: number;

    /*
     * The movement's duration.
     */
    movement: number;

    /*
     * When the return starts.
     */
    hold: number;

    /*
     * The return's duration.
     */
    recovery: number;

    /*
     * The whole defence's end.
     */
    end: number;

    /*
     * Film second the defender reads the strike.
     */
    read: number;
  }

  /*
   * A built defence.
   */
  export interface IGeometry {
    /*
     * The complete posture at action-relative seconds, borrowing only this
     * synchronous body's optional FK/ROM sources.
     */
    posture: IAutoMovieMotionHumanActionPlan["posture"];

    /*
     * The feet's contact windows.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];
  }

  /*
   * Build a defence's geometry from what the defender sees at its read second.
   * Parameter context: The action's context.
   * Parameter timing: The defence's timing.
   * Parameter footwork: Any pending touchdown inherited by this defence.
   * Returns: The geometry.
   */
  export function build(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
    timing: ITiming,
    footwork?: defendFootwork.ISupport,
  ): IGeometry {
    const p: IAutoMovieMotionHumanDefend.IParams = context.params;
    const body = context.body;
    const m = body.measure;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...entry.joints,
      ...StrikingStance.joints(entry.joints),
    };
    const lead: AutoMovieHumanSide = StrikingTarget.lead(context.entry);
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const feet: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = StrikingTarget.feet(context.entry);

    // What the defender sees: the attacker's limb moving most toward the
    // struck region, and the line from it to the region.
    const own: IAutoMovieResolvedBones = StrikingBody.prepareTrunk(body, [
      body.surfaces.regions[timing.region].bone,
    ])(entry);
    // The point within the region is the strike's own, so the defence goes
    // where the strike is aimed.
    const aimed: IAutoMovieHumanoidSurfaces.ITangent | undefined =
      timing.attack.motion.aimed;
    const frame: IAutoMovieHumanoidSurfaces.IFrame = StrikingBody.frame(
      body,
      timing.region,
      aimed,
    );
    const regionAt: IAutoMovieHumanoidSurfaces.IPlaceResult =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        frame,
      )(own[AutoMovieEngineBoneIndex[frame.bone]]!);
    const attacker: IAutoMovieMotionHumanPerformerReader = context.performer(
      timing.attack.subject,
    );

    const limbs: AutoMovieHumanoidBone[] =
      timing.attack.family === "punch"
        ? ["leftHand", "rightHand"]
        : timing.attack.family === "kick"
          ? ["leftFoot", "rightFoot"]
          : ["leftLowerLeg", "rightLowerLeg"];
    // Each family names two distinct bones.
    const requested: readonly AutoMovieHumanoidBone[] = limbs;
    const now: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]> =
      attacker.bones(timing.read, requested);
    const before: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]> =
      attacker.bones(timing.read - 1 / 24, requested);
    let weapon: IAutoMovieVector3 =
      now[AutoMovieEngineBoneIndex[limbs[0]!]]!.worldPosition;
    let best: number = -Infinity;
    for (const bone of limbs) {
      const at: IAutoMovieVector3 =
        now[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at,
        before[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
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
    const attackedSide: AutoMovieHumanSide = attacked(timing.region, lead);
    const sight: defendGoals.ISight = {
      incoming,
      across,
      outside,
      attackedSide,
    };
    const fist: number = StrikingQuality.fist(m.hand);

    // The arms' and the checking leg's goals, for what the defender saw.
    const goals: ReturnType<typeof defendGoals.prepareAt> =
      defendGoals.prepareAt({
        body,
        kind: p.kind,
        region: timing.region,
        aimed,
        sight,
        frame,
      });
    // The movement's share in, and out again after the strike has passed.
    const w: (t: number) => number = defendGeometry.prepareWeight(timing);
    // The legs' own share, from the inherited release, out again over the
    // recovery.
    const releasing: ((t: number) => number) | undefined =
      footwork !== undefined && footwork.release > timing.begin
        ? defendGeometry.prepareRamp(
            footwork.release,
            timing.begin + timing.movement - footwork.release,
          )
        : undefined;
    const recovering: (t: number) => number = defendGeometry.prepareRamp(
      timing.hold,
      timing.recovery,
    );

    // Whole-body evasions: the head's displacement in the trunk's lean and
    // the root's dip and shift.
    const trunkLength: number = m.eyeHeight - m.hipHeight;
    const clear: number = m.headRadius + fist + 0.04;
    // The lean that moves the eyes `lateral` off the hips' vertical; a
    // displacement past the trunk's own length is no lean at all.
    function tilt(lateral: number): number {
      return defendGeometry.tilt(lateral, trunkLength);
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
        sideRoll(entry.yaw, AutoMovieEngineVector3.scale(across, outside)) *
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
        sideRoll(entry.yaw, AutoMovieEngineVector3.scale(across, outside)) *
        tilt(0.5 * clear);
    } else if (p.kind === "sway") {
      shift = AutoMovieEngineVector3.scale(
        { x: incoming.x, y: 0, z: incoming.z },
        0.3 * clear,
      );
      pitch = -tilt(0.7 * clear * 1.5);
    }

    // The stance legs, with the checking leg's foot leaving the floor.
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
    const movement: IAutoMovieVector3 = AutoMovieEngineVector3.add(shift, over);
    const shownBones: AutoMovieHumanoidBone[] = [...StrikingGuardBones(body)];
    if (!shownBones.includes(frame.bone)) shownBones.push(frame.bone);

    if (
      p.kind === "highBlock" &&
      !shownBones.includes(
        body.surfaces.regions[
          attackedSide === "left" ? "templeLeft" : "templeRight"
        ].bone,
      )
    )
      shownBones.push(
        body.surfaces.regions[
          attackedSide === "left" ? "templeLeft" : "templeRight"
        ].bone,
      );
    if (p.kind === "check" && !shownBones.includes(`${attackedSide}UpperLeg`))
      shownBones.push(`${attackedSide}UpperLeg`);
    const trunk: ReturnType<typeof StrikingBody.prepareTrunk> =
      StrikingBody.prepareTrunk(body, shownBones);
    const legs: ReturnType<typeof StrikingLegGoals.prepare> =
      StrikingLegGoals.prepare(body, feet, {
        left: checking !== "left",
        right: checking !== "right",
      });
    // The guard's gloves on the trunk the defence shows.
    const guard: ReturnType<typeof prepareStrikingGuard> = prepareStrikingGuard(
      body,
      { lead },
      {},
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
    return {
      contacts: windows(checking, timing, footwork),
      posture: (
        t: number,
        _channels?: readonly AutoMovieMotionHumanChannel[],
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
            leg && releasing !== undefined
              ? releasing(t) - recovering(t)
              : k;
          // Each goal starts from the guard of this moment.
          limbs[limb] = {
            point: AutoMovieEngineVector3.prepareLerp(
              from.point,
              goal.point,
            )(ratio),
            bend: AutoMovieEngineVector3.prepareLerp(from.bend, goal.bend)(
              ratio,
            ),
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
      },
    };
  }

  /*
   * The defender's side a region lies on: its own side, or the lead side for a
   * central region.
   * Parameter region: The struck region.
   * Parameter lead: The stance's lead side.
   * Returns: The side.
   */
  export function attacked(
    region: AutoMovieHumanoidRegion,
    lead: AutoMovieHumanSide,
  ): AutoMovieHumanSide {
    return /Left$/.test(region)
      ? "left"
      : /Right$/.test(region)
        ? "right"
        : lead;
  }

  /*
   * The feet's windows: both planted, except a checking leg off the floor from
   * its read to its end.
   * Parameter checking: The checking leg's side, undefined when both feet stay.
   * Parameter timing: The movement's start and the whole duration, seconds.
   * Parameter support: The inherited touchdown and release times, when present.
   * Returns: The windows.
   */
  export function windows(
    checking: AutoMovieHumanSide | undefined,
    timing: Pick<ITiming, WindowsTiming>,
    support?: defendFootwork.ISupport,
  ): IAutoMovieMotionHumanContactWindow[] {
    return (["left", "right"] as const).flatMap(
      (side): IAutoMovieMotionHumanContactWindow[] => {
        const from: number = (support?.touchdown[side] ?? 0) / timing.end;
        const to: number =
          side === checking
            ? (support?.release ?? timing.begin) / timing.end
            : 1;
        function plant(
          from: number,
          to: number,
        ): IAutoMovieMotionHumanContactWindow {
          return {
            part: `${side}Foot`,
            kind: "plant",
            start: from,
            end: to,
            support: { kind: "ground" },
          };
        }
        return [
          ...(from <= to ? [plant(from, to)] : []),
          ...(side === checking ? [plant(1, 1)] : []),
        ];
      },
    );
  }

  /*
   * Which way a side roll rolls the body: away from the incoming direction's
   * side, -1 when it comes from the left of the heading, 1 otherwise.
   * Parameter yaw: The heading, degrees.
   * Parameter direction: The incoming direction.
   * Returns: -1 or 1.
   */
  export function sideRoll(yaw: number, direction: IAutoMovieVector3): number {
    const r: number = (yaw * Math.PI) / 180;
    const left: IAutoMovieVector3 = { x: Math.cos(r), y: 0, z: -Math.sin(r) };
    return AutoMovieEngineVector3.dot(direction, left) > 0 ? -1 : 1;
  }
}

/*
 * The limbs a defence reaches to goals, each with whether it is a leg.
 */
const REACHED: readonly {
  limb: "leftArm" | "rightArm" | "leftLeg" | "rightLeg";
  leg: boolean;
}[] = [
  { limb: "leftArm", leg: false },
  { limb: "rightArm", leg: false },
  { limb: "leftLeg", leg: true },
  { limb: "rightLeg", leg: true },
];

/*
 * The alternatives of `WindowsTiming`'s site.
 */
type WindowsTiming = "begin" | "end";
