import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { prepareLayPreparedJoint } from "../../perform/internal/prepareLayPreparedJoint";
import { prepareReadsPreparedTrack } from "../../perform/internal/prepareReadsPreparedTrack";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { collapse } from "./collapse";
import { stopDropRollTimeline } from "./stopDropRollTimeline";

/*
 * Stop, drop and roll (`IAutoMovieMotionHumanFirefight.IStopDropRoll`): the
 * NFPA's steps to safety for burning clothes (NFPA, Steps to Safety,
 * https://www.saskatoon.ca/sites/default/files/STEPSTOSAFETY__1-pager_FIRES.pdf):
 * stop, drop gently, cover the face with the hands, and roll back and forth.
 *
 * The drop is the protective forward collapse (`collapse`) into the prone lie,
 * the hands brought over the face as the body goes down. The rolls then turn
 * the lying body about its long axis, a half turn onto one side and back,
 * alternating sides, each on a half sine. The body is a lying cross-section
 * half as deep as the chest and as wide as the shoulders: its long axis rides
 * at the height that cross-section rests at when turned, and travels sideways
 * by the arc it rolls, so the body rolls on the floor rather than about a fixed
 * line. The hands stay on the face, carried by the head, throughout.
 */
export namespace stopDropRoll {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "stopDropRoll";

  /*
   * Cancel table: none; the drill rolls to its end.
   */
  export const interrupts: IAutoMovieMotionHumanPreparedCuts = {};

  /*
   * How long the body stands stopped before it drops, seconds: authored.
   */
  export const STOP: number = stopDropRollTimeline.STOP;

  /*
   * How long one roll onto a side and back takes, seconds: authored.
   */
  export const ROLL: number = stopDropRollTimeline.ROLL;

  /*
   * How far each roll turns the body, degrees: onto its side.
   */
  export const TURN: number = 90;

  /*
   * How long the hands take to come over the face, seconds: authored.
   */
  export const COVER: number = 0.4;

  /*
   * Plan stop, drop and roll.
   * Parameter context: The action's context.
   * Returns: The plan.
   * On `rolls` when not a positive whole number.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IStopDropRoll>,
  ): IAutoMovieMotionHumanPrepared {
    const body: IAutoMovieMotionHumanBody = context.body;

    // The drop: the protective forward collapse into the prone lie.
    const params: IAutoMovieMotionHumanCollapse.IParams = {
      direction: "forward",
      tone: "protective",
      hold: 0,
    };
    const drop: IAutoMovieMotionHumanPrepared = collapse({
      ...context,
      params,
    });
    const down: number = drop.end;
    const timeline: stopDropRollTimeline.ITimeline = stopDropRollTimeline(
      context.params.rolls,
      down,
    );
    const rolls: number = timeline.rolls;
    const duration: number = timeline.duration;
    // This forward drop has the floor-transition posture and the protective
    // joint tracks. Keep the floor's open goals for the cover to replace.
    const floor: IAutoMovieMotionHumanPreparedPosture = drop.tracks.find(
      (track): track is IAutoMovieMotionHumanPreparedPosture => track.type === "posture",
    )!;
    const brace = drop.tracks.flatMap((track) =>
      track.type === "joint"
        ? [
            {
              reads: prepareReadsPreparedTrack(track),
              lay: prepareLayPreparedJoint(body, track),
            },
          ]
        : [],
    );
    function fallen(t: number): IAutoMovieMotionHumanPosture {
      let posture: IAutoMovieMotionHumanPosture = floor.read(t);
      for (const { reads, lay } of brace)
        if (reads(t, undefined)) posture = lay(t, posture);
      return posture;
    }
    const lying: IAutoMovieMotionHumanPosture = fallen(down);

    // The lying cross-section and the side the body rolls toward.
    const deep: number = body.measure.chestDepth / 2;
    const wide: number = body.measure.shoulderHalfWidth;
    const heading: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        lying.yaw,
      );
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      heading,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    const right: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      heading,
      {
        x: -1,
        y: 0,
        z: 0,
      },
    );
    // The squares of the cross-section's half depth and half width.
    const deepSquare: number = deep * deep;
    const wideSquare: number = wide * wide;
    function rest(theta: number): number {
      return Math.sqrt(
        deepSquare * Math.cos(theta) ** 2 + wideSquare * Math.sin(theta) ** 2,
      );
    }
    // The turn about the long axis, by the angle.
    const turned: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(along);

    // Each roll onto a side and back, the sides alternating.
    function angle(t: number): number {
      const into: number = t - STOP - down;
      if (into <= 0) return 0;
      const k: number = Math.min(rolls - 1, Math.floor(into / ROLL));
      const u: number = Math.min(1, (into - k * ROLL) / ROLL);
      return (k % 2 === 0 ? 1 : -1) * TURN * Math.sin(Math.PI * u);
    }
    function rolled(t: number): IAutoMovieMotionHumanPosture {
      const degrees: number = angle(t);
      const theta: number = (degrees * Math.PI) / 180;
      // The long axis rises to the turned cross-section's rest and travels
      // sideways by the arc the body rolls along the floor.
      const lift: number = rest(theta) - deep;
      const arc: number = theta * ((deep + wide) / 2);
      const moved: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        { x: 0, y: lift, z: 0 },
        AutoMovieEngineVector3.scale(right, arc),
      );
      return {
        ...lying,
        root: AutoMovieEngineVector3.add(lying.root, moved),
        // The turn about the body's long axis, a line along the heading
        // through the lying cross-section's centre, which the roll has
        // carried up and sideways with the root: the turn is about where
        // the axis now lies, so the root keeps its place on it (a pivot
        // left behind would swing the body about a line it no longer lies
        // on, down through the floor).
        rotation: {
          about: AutoMovieEngineVector3.add(
            { x: lying.root.x, y: deep, z: lying.root.z },
            moved,
          ),
          turn: turned(degrees),
        },
      };
    }

    // The hands over the face, carried by the head: each arm moves in the
    // head's frame from where it hung at the entry to the face, so its goal
    // never mixes two frames.
    const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
      "head",
      "leftHand",
      "rightHand",
      "leftLowerArm",
      "rightLowerArm",
    ])(context.entry.pose);
    const head: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.head]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      head.worldRotation,
    );
    function local(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
          head.worldPosition,
        ),
      );
    }
    const hung: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>> =
      {
        left: {
          point: local("leftHand"),
          bend: local("leftLowerArm"),
          on: "head",
        },
        right: {
          point: local("rightHand"),
          bend: local("rightLowerArm"),
          on: "head",
        },
      };
    // Each side's way from the hung hand to the face, prepared once.
    const covers: {
      arm: "leftArm" | "rightArm";
      point: (ratio: number) => IAutoMovieVector3;
      bend: (ratio: number) => IAutoMovieVector3;
    }[] = (["left", "right"] as const).map(
      (
        side: AutoMovieHumanSide,
      ): {
        arm: "leftArm" | "rightArm";
        point: (ratio: number) => IAutoMovieVector3;
        bend: (ratio: number) => IAutoMovieVector3;
      } => {
        const to: IAutoMovieHumanLimbGoal = face(body, side);
        return {
          arm: side === "left" ? "leftArm" : "rightArm",
          point: AutoMovieEngineVector3.prepareLerp(hung[side].point, to.point),
          bend: AutoMovieEngineVector3.prepareLerp(hung[side].bend, to.bend),
        };
      },
    );
    const share = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
    function cover(
      posture: IAutoMovieMotionHumanPosture,
      weight: number,
    ): IAutoMovieMotionHumanPosture {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      const w: number = share(weight);
      for (const { arm, point, bend } of covers)
        limbs[arm] = { point: point(w), bend: bend(w), on: "head" };
      return { ...posture, limbs };
    }
    const plan: Parameters<typeof prepareHumanPlan>[0] = {
      end: duration,
      events: timeline.events,
      // The drop's contacts on the drop's clock; a foot still planted when
      // the body lies down bears on the floor through the rolls, dragged
      // with the rolling body, rather than staying planted.
      contacts: drop.contacts.flatMap(
        (
          c: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow[] => {
          const from: number = (STOP + c.start * down) / duration;
          const lain: number = (STOP + down) / duration;
          const foot: boolean = c.part === "leftFoot" || c.part === "rightFoot";
          if (c.end < 1)
            return [{ ...c, start: from, end: (STOP + c.end * down) / duration }];
          if (!foot || c.kind !== "plant") return [{ ...c, start: from, end: 1 }];
          return [
            { ...c, start: from, end: lain },
            { ...c, kind: "bear", start: lain, end: 1 },
          ];
        },
      ),
      physicalWindow: null,
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(duration, Math.max(0, seconds));
        if (t <= STOP) return context.entry.posture;
        if (t <= STOP + down)
          return cover(
            fallen(t - STOP),
            Math.min(1, Math.max(0, (t - STOP) / COVER)),
          );
        return cover(rolled(t), 1);
      },
    };
    return {
      ...prepareHumanPlan(plan),
      end: duration,
      interrupts,
      physicalWindow: null,
      variations: drop.variations,
    };
  }
}

/*
 * A hand over the face, in the head's frame: the wrist below the cheek and the
 * elbow tucked in front of the chest, below the chin, so a roll onto the side
 * lies on the arm's flank rather than its point; the hand's attitude left to
 * the fit.
 */
function face(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieHumanLimbGoal {
  const out: number = side === "left" ? 1 : -1;
  const head: number = body.measure.headRadius;
  return {
    point: { x: out * 0.6 * head, y: -1.1 * head, z: 1.1 * head },
    bend: { x: out * 1.2 * head, y: -3 * head, z: 2.5 * head },
    on: "head",
  };
}
