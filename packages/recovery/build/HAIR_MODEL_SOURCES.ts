export { HAIR_MODEL_NOTICE } from "./HAIR_MODEL_NOTICE";

import { HAIR_MODEL } from "../src/internal/photo-runtime/photo-hair/HAIR_MODEL";
import type { IPhotoModelFile } from "../src/internal/photo-runtime/photo-model/IPhotoModelFile";
import type { IPhotoModelSource } from "./provisionPhotoModels";

// Serve LiteRT's relaxed SIMD and compatibility loaders from the same origin.
const library = "https://cdn.jsdelivr.net/npm/@litertjs/core@2.6.0/wasm";
const files: IPhotoModelFile[] = [
  {
    name: "litert_wasm_internal.js",
    bytes: 278825,
    sha256: "43bc8c66b43e04630337c90edcea16b133a9f543d008e496a1550d3a229bc9ac",
  },
  {
    name: "litert_wasm_internal.wasm",
    bytes: 11131135,
    sha256: "13db768de5c7a087517e46a0172c81102a7983bd159e6e47b0a0b933bae60014",
  },
  {
    name: "litert_wasm_compat_internal.js",
    bytes: 279036,
    sha256: "cffb7bebb9411e2160d711ccff00c3921b0031a66a692f58c25ce8204b7ec541",
  },
  {
    name: "litert_wasm_compat_internal.wasm",
    bytes: 10948854,
    sha256: "4190033238e53ec86b832bad4649851ad111025c226c1688cfae20e1f8fe8926",
  },
];

export const HAIR_MODEL_SOURCES: IPhotoModelSource[] = [
  {
    folder: "hair",
    file: HAIR_MODEL,
    url: `https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/${HAIR_MODEL.name}`,
  },
  ...files.map((file) => ({ folder: "hair", file, url: `${library}/${file.name}` })),
];
