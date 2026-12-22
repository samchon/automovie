import type { IAutoMovieTextureReference } from "@automovie/interface";

/**
 * Whether two bindings of one asset sample it alike.
 *
 * Each field counts, and an omitted one equals only an omitted one.
 */
export function sameTextureBinding(
  a: IAutoMovieTextureReference,
  b: IAutoMovieTextureReference,
): boolean {
  return (
    a.asset === b.asset &&
    a.texCoord === b.texCoord &&
    a.coordinateSource === b.coordinateSource &&
    a.colorSpace === b.colorSpace &&
    (a.transform === undefined) === (b.transform === undefined) &&
    a.transform?.offset.x === b.transform?.offset.x &&
    a.transform?.offset.y === b.transform?.offset.y &&
    a.transform?.scale.x === b.transform?.scale.x &&
    a.transform?.scale.y === b.transform?.scale.y &&
    a.transform?.rotationDeg === b.transform?.rotationDeg &&
    (a.sampler === undefined) === (b.sampler === undefined) &&
    a.sampler?.wrapS === b.sampler?.wrapS &&
    a.sampler?.wrapT === b.sampler?.wrapT &&
    a.sampler?.minFilter === b.sampler?.minFilter &&
    a.sampler?.magFilter === b.sampler?.magFilter
  );
}
