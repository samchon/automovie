import type { IPhotoModelGraph } from "./IPhotoModelGraph";
import type { PhotoModelGraphName } from "./PhotoModelGraphName";

/**
 * The detector graphs, pinned by length and SHA-256.
 *
 * The Kaggle model records for MediaPipe's `blazepose-3d`, `face-detection`
 * and `face-landmarks-detection` TF.js variants license them Apache-2.0. The
 * folders follow each Kaggle path after `mediapipe/`, and the digests are
 * those recorded in `.wiki/architecture/photo-recovery.md`.
 */
export const PHOTO_MODEL_GRAPHS: Record<PhotoModelGraphName, IPhotoModelGraph> = {
  poseDetector: {
    folder: "blazepose-3d/TfJs/detector/1",
    topology: {
      name: "model.json",
      bytes: 140772,
      sha256: "e7d678947790ba0578a5851fdb3cf70858a936fe09b9fe83e3d8ca6ce15f3567",
    },
    shards: [
      {
        name: "group1-shard1of2.bin",
        bytes: 4194304,
        sha256: "c8d4ebfdcc6cb893f8cc6929ce2d2dfadc561e359d159e1aeb49b3f9eb034d98",
      },
      {
        name: "group1-shard2of2.bin",
        bytes: 1734552,
        sha256: "f2a8eac1426dd73f250d48dee0295de0730a5559dfd713236eef2e44861ef835",
      },
    ],
  },
  poseLandmark: {
    folder: "blazepose-3d/TfJs/landmark-full/2",
    topology: {
      name: "model.json",
      bytes: 164941,
      sha256: "03676a196faf7c3fc26c0e4a434c5c20724606570240d47543dc290d1363d8e4",
    },
    shards: [
      {
        name: "group1-shard1of2.bin",
        bytes: 4194304,
        sha256: "16946f8b831d1b54de38f87d26b6ef401baa985da1df9dd188086f2528208502",
      },
      {
        name: "group1-shard2of2.bin",
        bytes: 2144898,
        sha256: "1c5653af7d08e4246a74755870cf1b7d5524ae4c90a4a7280d10c11400e36a40",
      },
    ],
  },
  faceDetector: {
    folder: "face-detection/TfJs/short/1",
    topology: {
      name: "model.json",
      bytes: 75722,
      sha256: "c131145fade749f714d39811f282e973760a69cb9e1a9c22f91e132bd8dcd396",
    },
    shards: [
      {
        name: "group1-shard1of1.bin",
        bytes: 201268,
        sha256: "e9b69ee1c1f8cd33c58120bcd75bf8c56bfba20c880f447e9d293ec102059d4b",
      },
    ],
  },
  faceLandmark: {
    folder: "face-landmarks-detection/TfJs/face-mesh/1",
    topology: {
      name: "model.json",
      bytes: 100158,
      sha256: "074a5d7143977d5e08a049c46a743e5b924aad79e7e69c7079bc2e083def62e6",
    },
    shards: [
      {
        name: "group1-shard1of1.bin",
        bytes: 1477958,
        sha256: "3826da640b0a3021161605369ee6af293f75d518040355b960ec71a3390c1c0b",
      },
    ],
  },
};
