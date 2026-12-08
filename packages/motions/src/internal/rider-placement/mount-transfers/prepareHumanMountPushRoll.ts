import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { HUMAN_MOUNT_PUSH_DORSAL } from "./HUMAN_MOUNT_PUSH_DORSAL";
import { HumanMountPushPitched } from "./HumanMountPushPitched";
import type { IHumanMountPushBend } from "./IHumanMountPushBend";
import type { IHumanMountPushPitch } from "./IHumanMountPushPitch";
import type { IHumanMountPushRoll } from "./IHumanMountPushRoll";
import { prepareHumanMountPushBend } from "./prepareHumanMountPushBend";
import { prepareHumanMountPushPitch } from "./prepareHumanMountPushPitch";

/**
 * The pushing foot as the pelvis rises over it: where the shank, in the
 * knee's own plane, would bend the flat foot's ankle past `DORSAL`, its heel
 * rolls up about the ball until the ankle, the knee following it, is bent by
 * exactly `DORSAL` (`pitch`), its knee straightening.
 * Parameter body: The body.
 * Parameter side: The pushing leg.
 * Returns: The rolled goal, the roll and the hip's reach to the ankle, for
 * the leg's goal with the foot flat on the floor, the hip joint in world
 * metres and the flat foot's heading in degrees.
 */
export function prepareHumanMountPushRoll(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  planted: IAutoMovieHumanLimbGoal,
  hip: IAutoMovieVector3,
  heading: number,
) => IHumanMountPushRoll {
  const bend: ReturnType<typeof prepareHumanMountPushBend> = prepareHumanMountPushBend(
    body,
  );
  const pitch: ReturnType<typeof prepareHumanMountPushPitch> =
    prepareHumanMountPushPitch(body);
  const mtp: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
    prepareHumanFootPoint(body, side, "mtp")();
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  return (
    planted: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    heading: number,
  ): IHumanMountPushRoll => {
    const flat: IAutoMovieQuaternion =
    planted.rotation ?? humanFrameTurn(heading);
    const ball: IAutoMovieVector3 = mtp({
      ankle: planted.point,
      rotation: flat,
    });
    const bent: IHumanMountPushBend | null = bend(
      hip,
      planted.point,
      planted.bend,
      flat,
    );
    const turn: IHumanMountPushPitch | null =
    bent === null || bent.dorsiflexion <= HUMAN_MOUNT_PUSH_DORSAL
      ? null
      : pitch(
          hip,
          planted.point,
          planted.bend,
          flat,
          ball,
          HUMAN_MOUNT_PUSH_DORSAL,
        );
    const rolled: IAutoMovieHumanLimbGoal =
    turn === null ? planted : HumanMountPushPitched(planted, flat, ball, turn);
    return {
      goal: {
        ...rolled,
        rotation: rolled.rotation ?? flat,
        contact,
      },
      roll: turn === null ? 0 : Math.max(0, turn.down),
      reach: AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(rolled.point, hip),
      ),
    };
  };
}
