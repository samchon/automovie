import type {
  AutoMovieTextureBinding,
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
} from "@automovie/interface";

/**
 * Every texture binding one material declares, in slot order, then the
 * thickness, specular intensity and anisotropy maps, then each overlay's colour
 * and normal map, nulls dropped.
 */
export function materialTextureBindings(
  material: IAutoMovieMaterial,
): AutoMovieTextureBinding[] {
  return [
    material.baseColorTexture,
    material.metallicRoughnessTexture,
    material.normalTexture,
    material.detailNormalTexture,
    material.occlusionTexture,
    material.emissiveTexture,
    material.thicknessTexture,
    material.specularIntensityTexture,
    material.anisotropy?.texture,
    ...(material.overlays ?? []).flatMap(
      (
        overlay: IAutoMovieMaterialOverlay,
      ): (AutoMovieTextureBinding | null | undefined)[] => [
        overlay.baseColorTexture,
        overlay.normalTexture,
      ],
    ),
  ].flatMap(
    // An absent slot becomes an empty list, so it drops out without a guard.
    (
      value: AutoMovieTextureBinding | null | undefined,
    ): AutoMovieTextureBinding[] =>
      value === null || value === undefined ? [] : [value],
  );
}
