import type { IPhotoModelFile } from "../../src/internal/photo-runtime/photo-model/IPhotoModelFile";
import type { IPhotoModelGraph } from "../../src/internal/photo-runtime/photo-model/IPhotoModelGraph";
import type { IPhotoDetectorSpec } from "../../src/photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoModelSet } from "../../src/photo/runtime/structures/IPhotoModelSet";
import type { IPhotoSegmenterSpec } from "../../src/photo/runtime/structures/IPhotoSegmenterSpec";
import type { IPhotoModelSource } from "./IPhotoModelSource";

/**
 * List every file of a model set that the installer downloads.
 *
 * A graph without `source` is placed by the host and left out. Models that
 * share a graph share its files.
 *
 * @param set The checked model set.
 * @returns The files, each path once.
 */
export function detectorModelSources(set: IPhotoModelSet): IPhotoModelSource[] {
  const sources: Map<string, IPhotoModelSource> = new Map();
  for (const graph of [...set.detectors, ...(set.segmenters ?? [])].flatMap(
    (spec: IPhotoDetectorSpec | IPhotoSegmenterSpec): IPhotoModelGraph[] =>
      Object.values(spec.graphs),
  )) {
    if (graph.source === undefined) continue;
    for (const file of graph.files) {
      const path: string = `${graph.folder}/${file.name}`;
      const known: IPhotoModelFile | undefined = pinOf(sources.get(path));
      if (known && known.sha256 !== file.sha256)
        throw new Error(`Two models pin ${path} differently`);
      sources.set(path, {
        folder: graph.folder,
        file,
        url: graph.source.replaceAll("{name}", file.name),
      });
    }
  }
  return [...sources.values()];
}

function pinOf(
  source: IPhotoModelSource | undefined,
): IPhotoModelFile | undefined {
  return source && "sha256" in source.file ? source.file : undefined;
}
