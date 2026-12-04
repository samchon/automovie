import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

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
