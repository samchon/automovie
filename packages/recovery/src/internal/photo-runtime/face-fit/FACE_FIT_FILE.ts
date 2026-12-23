import { FACE_FIT_VERSION } from "./FACE_FIT_VERSION";

/** Give incompatible coefficient documents distinct browser cache keys. */
export const FACE_FIT_FILE: `face-v${typeof FACE_FIT_VERSION}.json.gz` =
  `face-v${FACE_FIT_VERSION}.json.gz`;
