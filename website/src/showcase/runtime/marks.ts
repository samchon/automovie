import type { IAutoMovieStagedMotion, IAutoMovieStagedSample } from "@automovie/interface";
import { AutoMovieRenderDraw, type IAutoMovieRenderDrawScene } from "@automovie/render";
import type * as THREE from "three";

import type { ILoads } from "./types";

export type LoadSource =
  | { type: "worker"; requested(): boolean; read(second: number): Promise<ILoads> }
  | { type: "capture"; read(second: number): ILoads };

interface IProps {
  readonly motion: IAutoMovieStagedMotion;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly objects: ReadonlyMap<string, THREE.Object3D>;
  readonly source?: LoadSource;
  sample(): IAutoMovieStagedSample | undefined;
}

export const kinds = ["joint", "bone", "contact", "force"] as const;

/** A seek and its marks share one placed sample and only the load reading at its exact time. */
export function prepareMarks({ motion, scene, camera, objects, source, sample }: IProps) {
  let measurement: ILoads | undefined;
  const measured = (): ILoads | undefined =>
    measurement?.second === sample()?.second ? measurement : undefined;
  const beforeSeek = async (second: number): Promise<void> => {
    if (source?.type !== "worker" || !source.requested() || !motion.relations.length) return;
    if (measurement?.second !== second) measurement = await source.read(second);
  };
  const prepare: NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> = (asks, report) => {
    const selected = new Set(kinds.filter(asks));
    return () => {
      const current = sample();
      if (!current || !selected.size) return [];
      if (source?.type === "capture" && selected.has("force") &&
          motion.relations.length && measurement?.second !== current.second)
        measurement = source.read(current.second);
      const result = AutoMovieRenderDraw.stagedMarks({
        motion, sample: current, scene, camera, kinds: selected,
        objectOf: (id) => objects.get(id), loads: measured()?.loads ?? undefined,
      });
      if (!result.success) report?.(result.errors);
      if (result.warnings?.length) report?.(result.warnings);
      return result.value;
    };
  };
  return { prepare, measured, beforeSeek };
}
