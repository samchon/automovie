import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";
import { memory } from "@tensorflow/tfjs-core";

import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import { BLAZEPOSE_ENGINE } from "../photo-engine/BLAZEPOSE_ENGINE";
import { FACE_MESH_ENGINE } from "../photo-engine/FACE_MESH_ENGINE";
import { TFLITE_SEGMENTER_ENGINE } from "../photo-engine/TFLITE_SEGMENTER_ENGINE";

/** The page shares the engine implementations. Each subject owns its graphs. */
const engines: Readonly<Record<string, IPhotoEngine>> = {
  blazepose: BLAZEPOSE_ENGINE,
  "face-mesh": FACE_MESH_ENGINE,
  "tflite-segmenter": TFLITE_SEGMENTER_ENGINE,
};

const photoRuntime = { engines, memory };

export default photoRuntime;
