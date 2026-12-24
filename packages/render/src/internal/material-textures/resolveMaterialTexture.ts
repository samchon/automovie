import { AutoMovieGeometryRenderTexture } from "@automovie/geometry";
import type {
  AutoMovieTextureBinding,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { COORDINATE_SETS } from "./COORDINATE_SETS";
import { assignTextureColorSpace } from "./assignTextureColorSpace";
import { minFilter } from "./minFilter";
import { wrapMode } from "./wrapMode";

/**
 * Resolve one material texture binding to a configured `three.js` texture.
 *
 * A missing binding, a missing resolver or an unresolved asset leaves the slot
 * empty. A bare asset-id binding reads in the slot's colour space and UV set
 * 0. The resolver lends a binding-private texture, onto which this
 * writes the colour space, UV channel, optional offset/scale/rotation and
 * optional wrap modes and filters, then marks it for upload; disposal remains
 * with its resolver/cache owner, and decoding may be shared through separate
 * clones. A coordinate set that the shaders cannot read is drawn from the first.
 *
 * What is missing or drawn otherwise is left as a fault on `holder`, the material
 * that the texture is for. An asset that could not be read leaves its slot empty,
 * so that the factors of the material alone are drawn.
 */
export function resolveMaterialTexture(
  binding: AutoMovieTextureBinding | null | undefined,
  slotColorSpace: "srgb" | "linear",
  resolver: AutoMovieRenderTextureResolver | undefined,
  holder?: THREE.Material,
): THREE.Texture | null {
  if (binding === null || binding === undefined) return null;
  function tell(fault: IDrawFault): void {
    if (holder !== undefined) setDrawFault(holder, fault);
  }
  // The slot is known here, so this is the one normalization on this path;
  // the resolver and every state write below read the canonical reference.
  const reference: IAutoMovieTextureReference =
    AutoMovieGeometryRenderTexture.normalizeBinding(binding, slotColorSpace);
  const texture: THREE.Texture | undefined = resolver?.(reference);
  if (texture === undefined) {
    tell({
      code: "texture-missing",
      about: reference.asset,
      message: `The texture "${reference.asset}" is left out, because nobody supplies it.`,
    });
    return null;
  }
  const faults: readonly IDrawFault[] = readDrawFaults(texture);
  for (const fault of faults) tell(fault);
  if (faults.some(({ code }): boolean => code === "texture-missing"))
    return null;
  const readable: boolean = reference.texCoord < COORDINATE_SETS;
  if (!readable) tell({
    code: "texture-coordinates",
    about: reference.asset,
    message: `The texture "${reference.asset}" is laid by the coordinate set 0 instead of ${reference.texCoord}, because this renderer reads the sets 0 to ${COORDINATE_SETS - 1}.`,
  });
  assignTextureColorSpace(
    texture,
    reference.colorSpace === "srgb" ? THREE.SRGBColorSpace : THREE.NoColorSpace,
  );
  texture.channel = readable ? reference.texCoord : 0;
  if (reference.transform !== undefined) {
    texture.offset.set(
      reference.transform.offset.x,
      reference.transform.offset.y,
    );
    texture.repeat.set(
      reference.transform.scale.x,
      reference.transform.scale.y,
    );
    texture.rotation = (reference.transform.rotationDeg * Math.PI) / 180;
  }
  const sampler: IAutoMovieTextureReference["sampler"] = reference.sampler;
  const sampling:
    | Pick<THREE.Texture, "wrapS" | "wrapT" | "minFilter" | "magFilter">
    | undefined =
    sampler === undefined
      ? undefined
      : {
          wrapS: wrapMode(sampler.wrapS),
          wrapT: wrapMode(sampler.wrapT),
          minFilter: minFilter(sampler.minFilter),
          magFilter:
            sampler.magFilter === "nearest"
              ? THREE.NearestFilter
              : THREE.LinearFilter,
        };
  if (sampling !== undefined) {
    texture.wrapS = sampling.wrapS;
    texture.wrapT = sampling.wrapT;
    texture.minFilter = sampling.minFilter;
    texture.magFilter = sampling.magFilter;
  }
  texture.needsUpdate = true;
  return texture;
}
