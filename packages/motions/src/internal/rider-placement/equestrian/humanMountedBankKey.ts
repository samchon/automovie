import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { HUMAN_MOUNTED_BANK_TRUNK } from "./HUMAN_MOUNTED_BANK_TRUNK";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";

/**
 * A bank seat's key: the descent's sits with the pelvis and the trunk upright
 * in the carrier frame, whatever the entry leant, the seat socket where the
 * entry had it, so the response then keeps the trunk upright in space; the
 * ascent's is its out-of-saddle seat as solved.
 * Parameter body: The body.
 * Parameter seat: The bank seat.
 * Parameter key: The seat's posture as solved from the entry or the stirrups.
 * Returns: The key.
 */
export function humanMountedBankKey(
  body: IAutoMovieMotionHumanBody,
  seat: IAutoMovieMotionHumanMounted.Seat,
  key: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  if (seat !== "descent") return key;
  const attitude: Pick<IAutoMovieMotionHumanPosture, KeyAttitude> = {
    yaw: key.yaw,
    pitch: 0,
    roll: 0,
  };
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...key.joints };
  for (const bone of HUMAN_MOUNTED_BANK_TRUNK)
    joints[bone] = [0, 0, (joints[bone] ?? [0, 0, 0])[2]];
  return {
    ...key,
    ...attitude,
    root: seatedPrepareRoot(body)(seatedPrepareSocket(body)(key), attitude),
    joints,
  };
}

/**
 * The alternatives of `KeyAttitude`'s site.
 */
type KeyAttitude = "yaw" | "pitch" | "roll";
