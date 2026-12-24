import type { IPhotoModelSet } from "../../../photo/runtime/structures/IPhotoModelSet";
import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import { photoSegmenters } from "./photoSegmenters";

/**
 * Find a segmenter of a model set.
 *
 * @throws {Error} When the set has none of that name.
 */
export function findPhotoSegmenter(
  set: IPhotoModelSet,
  id: string,
): IPhotoSegmenterSpec {
  const all: IPhotoSegmenterSpec[] = photoSegmenters(set);
  const spec: IPhotoSegmenterSpec | undefined = all.find(
    (entry: IPhotoSegmenterSpec): boolean => entry.id === id,
  );
  if (spec === undefined) {
    const names: string = all.map((entry: IPhotoSegmenterSpec): string => entry.id).join(
      ", ",
    );
    throw new Error(
      `The model set has no segmenter ${id}; it has ${names || "none"}`,
    );
  }
  return spec;
}
