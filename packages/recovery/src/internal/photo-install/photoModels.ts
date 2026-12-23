// Provision the same-origin detector graphs and modules at /models/photo.
//
//   node node_modules/@automovie/recovery/lib/photo-assets/install.cjs public
//     [--models set.json] [--idle seconds]
//
// The package supplies the face projection trained for this decoder.
// The installer pins the published body coefficients by revision and digest.
// The detectors are those of the packaged model set, or of the document
// `--models` names, each file from the address and with the digest that set
// states. The Apache License 2.0 of the packaged models goes beside them,
// pinned the same way, with a list of every file's source, length and
// SHA-256. A download ends after `--idle` seconds without a byte. The package
// build validates the face file before pinning it.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { BODY_FIT_PIN } from "../photo-runtime/photo-fit/BODY_FIT_PIN";
import { BODY_FIT_DESCRIPTION } from "../photo-runtime/photo-fit/BODY_FIT_DESCRIPTION";
import { decodePhotoFit } from "../photo-runtime/photo-fit/decodePhotoFit";
import { FACE_FIT_FILE } from "../photo-runtime/face-fit/FACE_FIT_FILE";
import { faceModelSource } from "./faceModelSource";
import { HAIR_MODEL } from "../photo-runtime/photo-hair/HAIR_MODEL";
import { HAIR_PLAN } from "../photo-runtime/photo-hair/HAIR_PLAN";
import { HAIR_MODEL_NOTICE } from "./HAIR_MODEL_NOTICE";
import { convertHairModel } from "./convertHairModel";
import type { IPhotoModelSet } from "../../photo/runtime/structures/IPhotoModelSet";
import { detectorModelSources } from "./detectorModelSources";
import { downloadPhotoModel } from "../photo-runtime/photo-model/downloadPhotoModel";
import { verifyPhotoModelFile } from "../photo-runtime/photo-model/verifyPhotoModelFile";
import { PHOTO_MODEL_SET } from "../photo-runtime/photo-model/PHOTO_MODEL_SET";
import { readPhotoModelSet } from "../photo-runtime/photo-model/readPhotoModelSet";
import {
  type IPhotoModelProvision,
  type IPhotoModelSource,
  provisionPhotoModels,
} from "./provisionPhotoModels";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { models: { type: "string" }, idle: { type: "string" } },
});
const idle: number | undefined =
  flags.idle === undefined ? undefined : Number(flags.idle) * 1000;
if (idle !== undefined && !(idle > 0))
  throw new Error("--idle takes a positive number of seconds");
const set: IPhotoModelSet = flags.models === undefined
  ? PHOTO_MODEL_SET
  : readPhotoModelSet(JSON.parse(fs.readFileSync(flags.models, "utf8")));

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

const hair: string = `https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/${HAIR_MODEL.name}`;

const sources: IPhotoModelSource[] = [
  {
    folder: "",
    file: {
      ...BODY_FIT_PIN,
      async validate(bytes: ArrayBuffer): Promise<void> {
        await decodePhotoFit(bytes, "preview", BODY_FIT_DESCRIPTION);
      },
    },
    url: `https://raw.githubusercontent.com/samchon/automovie/76dee2632687111869a976e65abd4b6faa506df5/preview/${BODY_FIT_PIN.name}`,
  },
  faceModelSource(__dirname),
  ...detectorModelSources(set),
  { folder: "hair", file: HAIR_PLAN, url: hair },
  LICENSE,
];

const notice: string = [
  "body-v1.json.gz is AutoMovie's synthetic MPFB2 slider regression.",
  `${FACE_FIT_FILE} was trained locally on synthetic MPFB2 face landmarks with the full preview split.`,
  "CC0 body and targets https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/LICENSE.md",
  "",
  ...(set.notice === undefined ? [] : [set.notice, ""]),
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
  const bytes: ArrayBuffer = await downloadPhotoModel(
    url,
    { cache: "no-store" },
    idle,
  );
  return url === hair ? convertHairModel(bytes) : bytes;
}

const output: string = path.resolve(positionals[0] ?? "public", "models", "photo");
provisionPhotoModels(
  output,
  sources,
  { path: "SOURCES.txt", text: notice },
  download,
  verifyPhotoModelFile,
  false,
)
  .then((result: IPhotoModelProvision): void => {
    for (const file of ["PhotoWorker.js", "PhotoHairWorker-v1.js"])
      fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
    console.log(
      `models: ${sources.length} verified files, ${result.fetched.length} downloaded, ${result.removed.length} removed`,
    );
  })
  .catch((error: unknown): never => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
