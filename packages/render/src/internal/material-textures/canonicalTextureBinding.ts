import type { IAutoMovieTextureReference } from "@automovie/interface";

/**
 * One text per binding: every field of the reference in a fixed order, so equal
 * bindings spelled in different key orders share one text.
 */
export function canonicalTextureBinding(
  binding: IAutoMovieTextureReference,
): string {
  const { transform, sampler } = binding;
  return JSON.stringify([
    binding.asset,
    binding.texCoord,
    binding.coordinateSource ?? null,
    binding.colorSpace,
    transform === undefined
      ? null
      : [
          transform.offset.x,
          transform.offset.y,
          transform.scale.x,
          transform.scale.y,
          transform.rotationDeg,
        ],
    sampler === undefined
      ? null
      : [sampler.wrapS, sampler.wrapT, sampler.minFilter, sampler.magFilter],
  ]);
}
