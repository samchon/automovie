// Provision the same-origin detector graphs and modules at /models/photo.
//
//   node node_modules/@automovie/recovery/lib/photo-assets/install.cjs public
//     [--models set.json] [--idle seconds]
//
// The package supplies the face projection trained for this decoder.
// The installer pins the published body coefficients by revision and digest.
// The detectors and segmenters are those of the packaged model set, or of the
// document `--models` names, each file from the address and with the digest that
// set states. A document that does not speak of segmenters gets the packaged
// ones. The Apache License 2.0 of the packaged models goes beside them,
// pinned the same way, with a list of every file's source, length and
// SHA-256. A download ends after `--idle` seconds without a byte. The package
// build validates the face file before pinning it.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { FACE_FIT_FILE } from "../../src/internal/photo-runtime/face-fit/FACE_FIT_FILE";
import { BODY_FIT_DESCRIPTION } from "../../src/internal/photo-runtime/photo-fit/BODY_FIT_DESCRIPTION";
import { BODY_FIT_PIN } from "../../src/internal/photo-runtime/photo-fit/BODY_FIT_PIN";
import { decodePhotoFit } from "../../src/internal/photo-runtime/photo-fit/decodePhotoFit";
import { PHOTO_MODEL_SET } from "../../src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET";
import { downloadPhotoModel } from "../../src/internal/photo-runtime/photo-model/downloadPhotoModel";
import { readPhotoModelSet } from "../../src/internal/photo-runtime/photo-model/readPhotoModelSet";
import { verifyPhotoModelFile } from "../../src/internal/photo-runtime/photo-model/verifyPhotoModelFile";
import { photoSegmenters } from "../../src/internal/photo-runtime/photo-segment/photoSegmenters";
import type { IPhotoModelSet } from "../../src/photo/runtime/structures/IPhotoModelSet";
import type { IPhotoSegmenterSpec } from "../../src/photo/runtime/structures/IPhotoSegmenterSpec";
import { detectorModelSources } from "./detectorModelSources";
import { faceModelSource } from "./faceModelSource";
import {
  provisionPhotoModels,
  type IPhotoModelProvision,
  type IPhotoModelSource,
} from "./provisionPhotoModels";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { models: { type: "string" }, idle: { type: "string" } },
});
if (flags.idle !== undefined &&
    (!/^(\d+\.?\d*|\.\d+)$/u.test(flags.idle) || Number(flags.idle) === 0))
  throw new Error("--idle takes a positive decimal number of seconds");
const idle: number | undefined =
  flags.idle === undefined ? undefined : Number(flags.idle) * 1000;
const set: IPhotoModelSet = flags.models === undefined
  ? PHOTO_MODEL_SET
  : readPhotoModelSet(JSON.parse(fs.readFileSync(flags.models, "utf8")));
const segmenters: IPhotoSegmenterSpec[] = photoSegmenters(set);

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
  ...detectorModelSources({ ...set, segmenters }),
  LICENSE,
];

const notice: string = [
  "body-v1.json.gz is AutoMovie's synthetic HM08 slider regression.",
  `${FACE_FIT_FILE} was trained locally on synthetic HM08 face landmarks with the full preview split.`,
  "CC0 HM08 base body and morph targets.",
  "",
  ...(set.notice === undefined ? [] : [set.notice, ""]),
  ...segmenters.flatMap(({ notice }: IPhotoSegmenterSpec): string[] => (notice === undefined ? [] : [notice, ""])),
  ...sources.flatMap((source: IPhotoModelSource): string[] => [
    path.posix.join(source.folder, source.file.name),
    `  ${source.url}`,
    "sha256" in source.file
      ? `  ${source.file.bytes} bytes, SHA-256 ${source.file.sha256}`
      : "  Latest photo-models preview, validated with the inference decoder.",
  ]),
  "",
].join("\n");

function download(url: string): Promise<ArrayBuffer> {
  return downloadPhotoModel(url, { cache: "no-store" }, idle);
}

const output: string = path.resolve(
  positionals[0] ?? "public",
  "models",
  "photo",
);
provisionPhotoModels(
  output,
  sources,
  { path: "SOURCES.txt", text: notice },
  download,
  verifyPhotoModelFile,
  false,
)
  .then((result: IPhotoModelProvision): void => {
    for (const file of ["PhotoWorker.js", "PhotoSegmentWorker.js"])
      fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
    console.log(
      `models: ${sources.length} verified files, ${result.fetched.length} downloaded, ${result.removed.length} removed`,
    );
  })
  .catch((error: unknown): never => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
