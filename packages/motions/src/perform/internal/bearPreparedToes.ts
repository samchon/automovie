import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * Keep the toes of each planted foot that bears on its toe's own socket at the
 * angles they had before a transition's offset.
 *
 * The contact is taken for the angle before the offset, and moving that joint
 * would move the held socket even after the ankle is placed again. The heel and
 * the ball of the foot ride the foot bone and need no such correction.
 * Round-off in local placement is let be.
 */
export function prepareBearPreparedToes(
  body: IAutoMovieMotionHumanBody,
): (
  plants: IAutoMovieMotionHumanPosture["limbs"],
  before: IAutoMovieMotionHumanPosture,
  offset: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const feet: readonly IFoot[] = SIDES.filter(
    (side: AutoMovieHumanSide): boolean =>
      body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone ===
      `${side}Toes`,
  ).map(
    (side: AutoMovieHumanSide): IFoot => ({
      side,
      leg: `${side}Leg`,
      toes: `${side}Toes`,
      offset: prepareHumanFootOffset(body, side, "toe"),
    }),
  );
  return (
    plants: IAutoMovieMotionHumanPosture["limbs"],
    before: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...offset.joints,
    };
    for (const { leg, toes, offset: socket } of feet) {
      const held: readonly [number, number, number] | undefined =
        before.joints[toes];
      const goal: IAutoMovieHumanLimbGoal | undefined = plants[leg];
      if (
        held === undefined ||
        goal?.planted !== true ||
        goal.contact === undefined
      )
        continue;
      const toe: IAutoMovieVector3 = socket(held[0]);
      if (
        Math.hypot(
          toe.x - goal.contact.x,
          toe.y - goal.contact.y,
          toe.z - goal.contact.z,
        ) <= 1e-10
      )
        joints[toes] = held;
    }
    return { ...offset, joints };
  };
}

/** Read a named plant when native limb tracks have written only its joints. */
export function prepareBearingFootPlants(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  offset: number,
): Bearing | undefined {
  const left: ReadPlant | undefined = prepareFoot("left");
  const right: ReadPlant | undefined = prepareFoot("right");
  return left === undefined && right === undefined
    ? undefined
    : (side, t, pose, posture): IAutoMovieHumanLimbGoal | undefined =>
        (side === "left" ? left : right)?.(t, pose, posture);

  function prepareFoot(side: AutoMovieHumanSide): ReadPlant | undefined {
    const foot = `${side}Foot` as const;
    const lower = `${side}LowerLeg` as const;
    const toes = `${side}Toes` as const;
    const windows: IPlantWindow[] = motion.contacts
      .filter(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.part === foot &&
          (contact.kind === "plant" || contact.kind === "pivot"),
      )
      .map((contact: IAutoMovieMotionHumanPreparedContact): IPlantWindow => {
        const { socket }: IAutoMovieMotionHumanPreparedContact = contact;
        const name: IAutoMovieMotionHumanFoot.Socket | undefined =
          typeof socket === "string"
            ? socket
            : socket?.type === "named"
              ? socket.name
              : undefined;
        return {
          start: offset + contact.start * motion.end,
          end: offset + contact.end * motion.end,
          local:
            contact.kind === "plant" && name !== undefined
              ? prepareHumanFootOffset(body, side, name)
              : undefined,
        };
      });
    if (
      windows.every(({ local }: IPlantWindow): boolean => local === undefined)
    )
      return undefined;
    const active: (t: number) => IPlantWindow | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(windows.reverse());
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      foot,
      lower,
    ]);
    const reference: ReturnType<typeof prepareHumanLimbReference> =
      prepareHumanLimbReference(`${side}Leg`);
    return (t, pose, posture): IAutoMovieHumanLimbGoal | undefined => {
      const local: IPlantWindow["local"] = active(t)?.local;
      if (local === undefined) return undefined;
      const bones: IAutoMovieResolvedBones = posed(pose);
      const ankle: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[foot]]!;
      return {
        point: ankle.worldPosition,
        rotation: ankle.worldRotation,
        bend: bones[AutoMovieEngineBoneIndex[lower]]!.worldPosition,
        contact: local(posture.joints[toes]?.[0]),
        reference: reference(pose),
        planted: true,
      };
    };
  }
}

type Bearing = (
  side: AutoMovieHumanSide,
  ...args: Parameters<ReadPlant>
) => IAutoMovieHumanLimbGoal | undefined;

type ReadPlant = (
  t: number,
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieHumanLimbGoal | undefined;

interface IPlantWindow {
  start: number;
  end: number;
  local: ReturnType<typeof prepareHumanFootOffset> | undefined;
}

/*
 * A foot whose toe carries its own socket.
 */
interface IFoot {
  /* The side. */
  side: AutoMovieHumanSide;

  /* Its leg. */
  leg: "leftLeg" | "rightLeg";

  /* Its toes' bone. */
  toes: Extract<AutoMovieHumanoidBone, "leftToes" | "rightToes">;

  /* Where its toe's socket lies, at the toes' flexion. */
  offset: ReturnType<typeof prepareHumanFootOffset>;
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
