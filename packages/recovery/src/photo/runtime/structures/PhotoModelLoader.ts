import type { FACE_FIT_FILE } from "../../../internal/photo-runtime/face-fit/FACE_FIT_FILE";

/** Read the original gzip bytes from a host that supplies its own storage. */
export type PhotoModelLoader = (name: "body-v1.json.gz" | typeof FACE_FIT_FILE) => Promise<ArrayBuffer>;
