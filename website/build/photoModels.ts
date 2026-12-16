// Provision the detector graphs the photo page's worker reads from the site's
// own origin, under `public/models/photo/`, which the export serves at
// `${SITE_BASE}/models/photo`.
//
//   pnpm run models
//
// Body and face coefficients come from the separate photo-fit workflow. Each file
// `PHOTO_MODEL_GRAPHS` pins comes from MediaPipe's TensorFlow.js
// model on Kaggle, at the same path after `mediapipe/`. Kaggle's record of
// each model instance names the Apache License 2.0, so its text goes beside
// the graphs, pinned the same way, with a list of every file's source, length
// and SHA-256. Each run fetches fresh coefficients and validates them
// with the browser decoder before copying the original gzip file.
import path from "node:path";

import { decodePhotoFit } from "../src/recovery/internal/photo-fit/decodePhotoFit";
import { decodeFaceFit } from "../src/recovery/internal/face-fit/faceModel";
import { HAIR_MODEL_NOTICE, HAIR_MODEL_SOURCES } from "./hairModels";
import type { IPhotoModelFile } from "../src/recovery/internal/photo-model/IPhotoModelFile";
import type { IPhotoModelGraph } from "../src/recovery/internal/photo-model/IPhotoModelGraph";
import { PHOTO_MODEL_GRAPHS } from "../src/recovery/internal/photo-model/PHOTO_MODEL_GRAPHS";
import {
  type IPhotoModelProvision,
  type IPhotoModelSource,
  provisionPhotoModels,
} from "./provisionPhotoModels";

/** MediaPipe's models on Kaggle; each graph's folder continues this path. */
const KAGGLE: string = "https://www.kaggle.com/models/mediapipe";

/** The Apache License 2.0 as the Apache Software Foundation publishes it. */
const LICENSE: IPhotoModelSource = {
  folder: "",
  file: {
    name: "LICENSE.txt",
    bytes: 11358,
    sha256: "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
  },
  url: "https://www.apache.org/licenses/LICENSE-2.0.txt",
};

/** How long one download may take, in milliseconds. */
const TIMEOUT: number = 120_000;

const sources: IPhotoModelSource[] = [
  {
    folder: "",
    file: {
      name: "body-v1.json.gz",
      async validate(bytes: ArrayBuffer): Promise<void> {
        await decodePhotoFit(bytes, "preview");
      },
    },
    url: "https://raw.githubusercontent.com/samchon/automovie/photo-models/preview/body-v1.json.gz",
  },
  {
    folder: "",
    file: {
      name: "face-v1.json.gz",
      async validate(bytes: ArrayBuffer): Promise<void> {
        await decodeFaceFit(bytes, "preview");
      },
    },
    url: "https://raw.githubusercontent.com/samchon/automovie/photo-models/preview/face-v1.json.gz",
  },
  ...Object.values(PHOTO_MODEL_GRAPHS).flatMap(
    (graph: IPhotoModelGraph): IPhotoModelSource[] =>
      [graph.topology, ...graph.shards].map(
        (file: IPhotoModelFile): IPhotoModelSource => ({
          folder: graph.folder,
          file,
          url: `${KAGGLE}/${graph.folder}/${file.name}?tfjs-format=file`,
        }),
      ),
  ),
  ...HAIR_MODEL_SOURCES,
  LICENSE,
];

const notice: string = [
  "body-v1.json.gz is AutoMovie's synthetic MPFB2 slider regression.",
  "face-v1.json.gz estimates foreshortening from synthetic MPFB2 face landmarks.",
  "CC0 body and targets https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/LICENSE.md",
  "",
  "These TensorFlow.js graphs are MediaPipe's models as published on Kaggle,",
  "unmodified. Kaggle's record of each model instance names the Apache",
  `License, Version 2.0, whose text is ${LICENSE.file.name}.`,
  "",
  HAIR_MODEL_NOTICE,
  "",
  ...sources.flatMap((source: IPhotoModelSource): string[] => [
    path.posix.join(source.folder, source.file.name),
    `  ${source.url}`,
    "sha256" in source.file
      ? `  ${source.file.bytes} bytes, SHA-256 ${source.file.sha256}`
      : "  Latest photo-models preview, validated with the inference decoder.",
  ]),
  "",
].join("\n");

async function download(url: string): Promise<ArrayBuffer> {
  const response: Response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.arrayBuffer();
}

provisionPhotoModels(
  path.resolve(__dirname, "..", "public", "models", "photo"),
  sources,
  { path: "SOURCES.txt", text: notice },
  download,
).then(
  (result: IPhotoModelProvision): void =>
    console.log(
      `models: ${sources.length} verified files, ${result.fetched.length} downloaded, ${result.removed.length} removed`,
    ),
  (error: unknown): never => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
