import type { IPhotoModelSet } from "../../../photo/runtime/structures/IPhotoModelSet";

/** MediaPipe's models on Kaggle; each graph's folder continues this path. */
const KAGGLE: string = "https://www.kaggle.com/models/mediapipe";

/**
 * Pixels of the image each detector is given, unless the host states others.
 *
 * Both landmark models read their subject at 256 pixels or fewer a side. A
 * square photo of this many pixels has a side of 1,448, so a subject that
 * covers 18 % of it still reaches the model at full resolution.
 */
const PIXELS: number = 2 * 1024 * 1024;

/**
 * The packaged models: BlazePose Full for a person, Face Mesh for a face and
 * MediaPipe's hair segmenter.
 *
 * The Kaggle records of MediaPipe's `blazepose-3d`, `face-detection` and
 * `face-landmarks-detection` TensorFlow.js variants license them Apache-2.0.
 * The folders follow each Kaggle path after `mediapipe/`.
 */
export const PHOTO_MODEL_SET: IPhotoModelSet = {
  detectors: [
    {
      id: "person",
      engine: "blazepose",
      reads: "photo",
      pixels: PIXELS,
      graphs: {
        detector: {
          folder: "blazepose-3d/TfJs/detector/1",
          source: `${KAGGLE}/blazepose-3d/TfJs/detector/1/{name}?tfjs-format=file`,
          files: [
            {
              name: "model.json",
              bytes: 140772,
              sha256: "e7d678947790ba0578a5851fdb3cf70858a936fe09b9fe83e3d8ca6ce15f3567",
            },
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
        landmark: {
          folder: "blazepose-3d/TfJs/landmark-full/2",
          source: `${KAGGLE}/blazepose-3d/TfJs/landmark-full/2/{name}?tfjs-format=file`,
          files: [
            {
              name: "model.json",
              bytes: 164941,
              sha256: "03676a196faf7c3fc26c0e4a434c5c20724606570240d47543dc290d1363d8e4",
            },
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
      },
    },
    {
      id: "face",
      engine: "face-mesh",
      reads: "region",
      pixels: PIXELS,
      graphs: {
        detector: {
          folder: "face-detection/TfJs/short/1",
          source: `${KAGGLE}/face-detection/TfJs/short/1/{name}?tfjs-format=file`,
          files: [
            {
              name: "model.json",
              bytes: 75722,
              sha256: "c131145fade749f714d39811f282e973760a69cb9e1a9c22f91e132bd8dcd396",
            },
            {
              name: "group1-shard1of1.bin",
              bytes: 201268,
              sha256: "e9b69ee1c1f8cd33c58120bcd75bf8c56bfba20c880f447e9d293ec102059d4b",
            },
          ],
        },
        landmark: {
          folder: "face-landmarks-detection/TfJs/face-mesh/1",
          source: `${KAGGLE}/face-landmarks-detection/TfJs/face-mesh/1/{name}?tfjs-format=file`,
          files: [
            {
              name: "model.json",
              bytes: 100158,
              sha256: "074a5d7143977d5e08a049c46a743e5b924aad79e7e69c7079bc2e083def62e6",
            },
            {
              name: "group1-shard1of1.bin",
              bytes: 1477958,
              sha256: "3826da640b0a3021161605369ee6af293f75d518040355b960ec71a3390c1c0b",
            },
          ],
        },
      },
    },
  ],
  segmenters: [
    {
      id: "hair",
      engine: "tflite-segmenter",
      classes: ["background", "hair"],
      graphs: {
        model: {
          folder: "image_segmenter/hair_segmenter/float32/1",
          source:
            "https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/{name}",
          files: [
            {
              name: "hair_segmenter.tflite",
              bytes: 781618,
              sha256: "2628cf3ce5f695f604cbea2841e00befcaa3624bf80caf3664bef2656d59bf84",
            },
          ],
        },
      },
      notice: [
        "The hair graph is MediaPipe's Hair Segmenter by Google, unmodified, under the",
        "Apache License, Version 2.0, whose text is LICENSE.txt.",
        "https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Hair",
      ].join("\n"),
    },
  ],
  notice: [
    "The face and pose graphs are MediaPipe's models as published on Kaggle,",
    "unmodified. Kaggle's record of each model instance names the Apache",
    "License, Version 2.0, whose text is LICENSE.txt.",
  ].join("\n"),
};
