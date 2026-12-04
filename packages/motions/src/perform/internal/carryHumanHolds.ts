import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import { prepareHumanLimbReference } from "../../internal/mobility-aids/crutches/prepareHumanLimbReference";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { composeHumanSegment } from "./composeHumanSegment";
import { humanMotionDrives } from "../../internal/held-stroke/humanMotionDrives";
import { preparePosedHumanFrame } from "../../internal/frame-composition/preparePosedHumanFrame";

/*
 * The holds a person's actions left, each with its holding arm in the moving
 * frame the action that took hold left it in once that action is placed, which
 * later actions carry; a prop held from the film's start keeps the standing
 * posture's, the arm riding the chest.
 *
 * The frame is the bone the action's own goal for that arm rode there (`on`). A
 * goal laid in the world names none and rides the chest: the arms hang from the
 * upper trunk, so an object held before the body follows it through a walk,
 * while the pelvis turns and sways against the chest with every step (the
 * counter rotation of gait).
 */
export function carryHumanHolds(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanSegment.IHeld[] {
  const { body } = person.performer;
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  let outgoing: IAutoMoviePose | undefined;
  const carries: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanSegment.ICarry>
  > = {};
  // Each hold that reaches the outgoing instant shares the placed pose and
  // the arm captured for its side.
  function carry(
    side: AutoMovieHumanSide,
    time: number,
  ): IAutoMovieMotionHumanSegment.ICarry {
    const terminal: boolean = Object.is(time, segment.end);
    const prepared: IAutoMovieMotionHumanSegment.ICarry | undefined = terminal
      ? carries[side]
      : undefined;
    if (prepared !== undefined) return prepared;
    const frame: AutoMovieHumanoidBone = framed(segment, side, time) ?? CARRIED;
    const pose: IAutoMoviePose =
      terminal && outgoing !== undefined
        ? outgoing
        : posed(segment.composed.read(time).posture);
    const result: IAutoMovieMotionHumanSegment.ICarry = captured(
      body,
      side,
      frame,
      pose,
    );
    if (terminal) {
      outgoing = pose;
      carries[side] = result;
    }
    return result;
  }
  return person.holds.map(
    (
      held: IAutoMovieMotionHumanSegment.IHeld,
    ): IAutoMovieMotionHumanSegment.IHeld => {
      if (held.source === undefined)
        return held.carry === undefined
          ? {
              ...held,
              carry: captured(
                body,
                held.side,
                CARRIED,
                person.standing,
              ),
            }
          : held;
      if (held.source.entry !== segment.entry) return held;
      const time: number = Math.max(held.start, segment.end);
      return {
        ...held,
        carry: carry(held.side, time),
      };
    },
  );
}

/** Outgoing held poses prepared from the main action or a carried overlay. */
export namespace carryHumanHolds {
  /*
   * Capture each overlay on the carrier that shows its ending. Both hands take
   * the same outgoing pose. Publish earlier endpoints before reading later ones,
   * which may already show the earlier holds on their free hands.
   */
  export function overlays(
    person: IAutoMovieMotionHumanSegment.IPerson,
    segment: IAutoMovieMotionHumanSegment,
  ): boolean {
    if (person.overlays.length === 0) return false;
    const next: number = person.segments[segment.index + 1]?.entryTime ?? Infinity;
    const sources: ReadonlySet<IAutoMovieMotionHumanSegment> = new Set(
      person.overlays,
    );
    const endings: Map<number, IOverlayHold[]> = new Map();
    for (const [index, held] of person.holds.entries()) {
      const { source } = held;
      if (
        source === undefined ||
        source.end <= Math.max(segment.entryTime, source.entryTime) ||
        source.end > next ||
        source.end === Infinity ||
        !sources.has(source)
      )
        continue;
      const hand: IOverlayHold = { index, source };
      const ending: IOverlayHold[] | undefined = endings.get(source.end);
      if (ending === undefined) endings.set(source.end, [hand]);
      else ending.push(hand);
    }
    if (endings.size === 0) return false;
    const { body } = person.performer;
    const posed: ReturnType<typeof preparePosedHumanFrame> =
      preparePosedHumanFrame(body);
    const free: Readonly<Record<AutoMovieHumanSide, boolean>> = {
      left: !humanMotionDrives(segment.motion, "left"),
      right: !humanMotionDrives(segment.motion, "right"),
    };
    let changed: boolean = false;
    for (const [time, hands] of [...endings].sort(
      ([a], [b]): number => a - b,
    )) {
      // Take the displayed left limit, including any fading channels on the
      // carrier. The exact entry read would also retain outgoing free joints.
      const before: number = Math.max(
        segment.entryTime,
        AutoMovieEngineMath.adjacentFloat64(time, false),
      );
      const pose: IAutoMoviePose = posed(segment.composed.read(before).posture);
      let rides: boolean = false;
      for (const { index, source } of hands) {
        const held: IAutoMovieMotionHumanSegment.IHeld = person.holds[index]!;
        const frame: AutoMovieHumanoidBone =
          framed(source, held.side, Math.max(source.entryTime, before)) ?? CARRIED;
        person.holds[index] = {
          ...held,
          carry: captured(body, held.side, frame, pose),
        };
        rides ||= free[held.side];
      }
      if (time < next && rides) {
        segment.composed = composeHumanSegment(person, segment);
        changed = true;
      }
    }
    return changed;
  }
}

/* A hold supplied by an overlay, by its slot in the person's holds. */
interface IOverlayHold {
  index: number;
  source: IAutoMovieMotionHumanSegment;
}

/*
 * The bone an action's goal for an arm rides at a film second; none for a goal
 * laid in the world and for an arm with none.
 */
function framed(
  segment: IAutoMovieMotionHumanSegment,
  side: AutoMovieHumanSide,
  time: number,
): AutoMovieHumanoidBone | undefined {
  const arm: AutoMovieHumanLimb = `${side}Arm`;
  const { tracks, end } = segment.motion;
  for (let i: number = tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = tracks[i]!;
    if (track.type === "posture" && track.channels.includes(arm))
      return track.read(Math.min(end, time - segment.offset)).limbs[arm]?.on;
  }
  return undefined;
}

/*
 * A holding arm in a bone's frame, with the grasp its hand keeps.
 */
function captured(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  frame: AutoMovieHumanoidBone,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanSegment.ICarry {
  const arm: AutoMovieHumanLimb = `${side}Arm`;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    frame,
    `${side}Hand`,
    `${side}LowerArm`,
  ])(pose);
  const anchor: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[frame]]!;
  const hand: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    anchor.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, anchor.worldPosition),
    );
  }
  const digits: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    if (motionHumanChannel(joint.bone) === `${side}Hand`)
      digits[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return {
    frame,
    position: local(hand.worldPosition),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, hand.worldRotation),
    ),
    elbow: local(
      bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
    ),
    reference: prepareHumanLimbReference(arm)(pose),
    digits,
  };
}

/*
 * The bone a hold laid in the world is carried on: the chest, the upper trunk
 * the arms hang from, not the pelvis that turns against it in gait.
 */
const CARRIED: AutoMovieHumanoidBone = "chest";
