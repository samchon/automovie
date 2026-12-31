import { AutoMovieGeometryModelValidationOperations } from "@automovie/geometry";
import type {
  IAutoMovieConstraintValidation,
  IAutoMovieProductionReader,
  IAutoMovieTextureImageFacts,
} from "@automovie/interface";
import * as THREE from "three";

import { assignTextureColorSpace } from "../material-textures/assignTextureColorSpace";
import { decodeImageBytes } from "../material-textures/decodeImageBytes";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import { createProjectAssetReader } from "../surface-graphics/createProjectAssetReader";
import type { IFilmTextures } from "./IFilmTextures";

/**
 * Check one prepared edit at mount. Host supplies digest-checked bytes and
 * Geometry reads their headers. Only a graphic needs its file again here.
 * Its first placement decodes once and each mount owns a texture wrapper.
 */
export async function prepareFilmTextures(
  reader: IAutoMovieProductionReader,
): Promise<IFilmTextures | undefined> {
  const { ledger, textures } = reader;
  if (!ledger) return undefined;
  const read: ReturnType<typeof createProjectAssetReader> = createProjectAssetReader(ledger);
  const graphics: Set<string> = new Set(textures?.surfaceImages?.map(({ asset }) => asset));
  const bytes: Map<string, Uint8Array<ArrayBuffer>> = new Map();
  const admitted: Map<string, Set<string>> = new Map();
  const decoded: Map<string, Promise<THREE.Texture>> = new Map();
  const sources: Set<THREE.Texture> = new Set();
  let disposed: boolean = false;

  async function readFacts(asset: string): Promise<IAutoMovieTextureImageFacts | undefined> {
    const file: Uint8Array<ArrayBuffer> = await read(asset);
    const facts: IAutoMovieTextureImageFacts | null = AutoMovieGeometryModelValidationOperations.readImageFacts(file);
    if (facts && graphics.has(asset)) bytes.set(asset, file);
    return facts ?? undefined;
  }

  function admitGraphic(shot: string, asset: string): void {
    const shots: Set<string> | undefined = admitted.get(asset);
    if (shots) shots.add(shot);
    else admitted.set(asset, new Set([shot]));
  }

  const validation: IAutoMovieConstraintValidation = textures
    ? await AutoMovieGeometryModelValidationOperations.validateTextureAssets({
        models: textures.models,
        scenes: textures.scenes,
        surfaceImages: textures.surfaceImages ?? [],
        production: ledger.production,
        assets: ledger.assets,
        readFacts,
        admitGraphic,
      })
    : {
        success: false,
        value: null,
        errors: [{
          domain: "constraint",
          kind: "type",
          path: "$input.textures",
          severity: "error",
          value: null,
          expected: "The image bindings of the prepared edit",
          reason: "The production reader declares an asset ledger without its image bindings.",
          fix: "Prepare the edit with Film before mounting it.",
        }],
      };
  const diagnostics: IFilmTextures["diagnostics"] = projectInspectionResult(
    "film-texture-admission",
    validation,
  );

  for (const asset of bytes.keys())
    if (!admitted.has(asset)) bytes.delete(asset);

  async function loadImage(shot: string, asset: string): Promise<THREE.Texture> {
    if (!admitted.get(asset)?.has(shot))
      throw new Error(`Graphic image "${asset}" was not admitted for shot "${shot}"`);
    if (disposed) throw new Error("The film has released its images");
    let pending: Promise<THREE.Texture> | undefined = decoded.get(asset);
    if (!pending) {
      const file: Uint8Array<ArrayBuffer> | undefined = bytes.get(asset);
      if (!file) throw new Error(`No admitted graphic image for "${asset}"`);
      bytes.delete(asset);
      pending = decodeImageBytes(asset, file).then((texture: THREE.DataTexture): THREE.Texture => {
        if (disposed) {
          texture.dispose();
          throw new Error("The film has released its images");
        }
        sources.add(texture);
        assignTextureColorSpace(texture, THREE.SRGBColorSpace);
        return texture;
      });
      decoded.set(asset, pending);
    }
    const source: THREE.Texture = await pending;
    if (disposed) throw new Error("The film has released its images");
    return source.clone();
  }

  function dispose(): void {
    disposed = true;
    bytes.clear();
    decoded.clear();
    admitted.clear();
    for (const source of sources) source.dispose();
    sources.clear();
  }

  return { diagnostics, loadImage, dispose };
}
