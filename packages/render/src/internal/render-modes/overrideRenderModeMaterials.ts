import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IBaseColorSource } from "../material-textures/IBaseColorSource";
import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { identifyVertexDeformations } from "../vertex-deformation/identifyVertexDeformations";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IMaterialSwap } from "./IMaterialSwap";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { keepGuideMaterials } from "./keepGuideMaterials";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

interface IReusedModeCache {
  readonly entries: Map<string, THREE.Material>;
  readonly deformationIds: Map<IVertexDeformation, number>;
  readonly originals: Set<THREE.Material>;
  readonly release: () => void;
}

const REUSED_GUIDE_MATERIALS: ISymbolSlot<
  THREE.Scene,
  Map<string, IReusedModeCache>
> = createSymbolSlot("reusedGuideMaterials");

/**
 * Swap every mesh material for `make`'s, and put the originals back on restore.
 * The replacements stay with `keepGuideMaterials`, so the next picture of the
 * pass compiles no program again.
 *
 * Each slot owns a replacement before coverage or deformation is installed.
 * Preserve the original material grouping so Three keeps its draw ranges.
 *
 * `coverage` false leaves the original's cut-outs and sidedness off the
 * replacement, for a pass whose material decides them itself. Otherwise the
 * replacement covers what the original covers.
 *
 * Every override installs the mesh's bound vertex deformations: a guide pass
 * that kept the rest pose while the beauty pass moved would describe a film
 * nobody is going to see.
 *
 * `keep`, when given, names meshes the pass draws with their own materials,
 * such as the surface graphics the `graphics` pass shows as beauty draws them;
 * they are neither swapped nor restored.
 */
export function overrideRenderModeMaterials(
  scene: THREE.Scene,
  mode: string,
  make: (original: THREE.Material) => THREE.Material,
  { keep, coverage = true, reuse = false, settings = "" }: IOverrideOptions = {},
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const swaps: IMaterialSwap[] = [];
  const overrides: Set<THREE.Material> = new Set();
  const cache: IReusedModeCache | null = reuse
    ? readReusedCache(scene, mode)
    : null;
  const current: Set<THREE.Material> | undefined = cache === null
    ? undefined
    : new Set();
  function restore(retire: readonly (() => void)[]): void {
    restoreRenderModeState([
      ...swaps.map(
        ({ mesh, material }: IMaterialSwap): (() => void) =>
          (): void => {
            mesh.material = material;
          },
      ),
      ...retire,
    ]);
  }
  try {
    for (const mesh of collectSceneMeshes(scene)) {
      if (keep?.(mesh) === true) continue;
      const original: THREE.Material | THREE.Material[] = mesh.material;
      swaps.push({ mesh, material: original });
      const deformations: readonly IVertexDeformation[] =
        readVertexDeformations(mesh);
      const deformationKey: string = cache === null
        ? ""
        : identifyVertexDeformations(deformations, cache.deformationIds);
      function slot(source: THREE.Material): THREE.Material {
        if (cache !== null) {
          const surface: string = coverage ? coverageKey(source) : "plain";
          const key: string = `${settings}/${deformationKey}/${surface}`;
          let material: THREE.Material | undefined = cache.entries.get(key);
          if (material === undefined) {
            material = make(source);
            overrides.add(material);
            if (coverage) applyGuideCoverage(source, material);
            installVertexDeformations(material, deformations);
            cache.entries.set(key, material);
          }
          current!.add(material);
          if (!cache.originals.has(source)) {
            cache.originals.add(source);
            source.addEventListener("dispose", cache.release);
          }
          return material;
        }
        const material: THREE.Material = make(source);
        overrides.add(material);
        if (coverage) applyGuideCoverage(source, material);
        installVertexDeformations(material, deformations);
        return material;
      }
      mesh.material =
        Array.isArray(original) ? original.map(slot) : slot(original);
    }
  } catch (error) {
    guardRenderModeRetirement(scene, {
      run: (): void =>
        restore(
          [...overrides].map(
            (override: THREE.Material): (() => void) => (): void => {
              if (cache !== null) {
                for (const [k, v] of cache.entries)
                  if (v === override) cache.entries.delete(k);
              }
              override.dispose();
            },
          ),
        ),
      primary: { error },
    });
    throw error;
  }
  return {
    mode,
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, {
        run: (): void =>
          restore(
            cache !== null
              ? retireUnused(cache, current!)
              : keepGuideMaterials(scene, mode, swaps, overrides),
          ),
      }),
    ),
  };
}

/** Only fields read by applyGuideCoverage affect a guide slot. */
function coverageKey(source: IBaseColorSource): string {
  const base: string =
    `${source.side}:${source.visible}:${source.polygonOffset}:` +
    `${source.polygonOffsetFactor}:${source.polygonOffsetUnits}`;
  return source.alphaTest > 0
    ? `${base}:${source.alphaTest}:${source.opacity}:${source.vertexColors}:` +
      `${source.map?.id}:${source.alphaMap?.id}`
    : base;
}

/** A successful replacement retires only materials no current slot draws. */
function retireUnused(
  cache: IReusedModeCache,
  current: ReadonlySet<THREE.Material>,
): readonly (() => void)[] {
  if (current.size === cache.entries.size) return [];
  const retire: (() => void)[] = [];
  for (const [key, material] of cache.entries) {
    if (current.has(material)) continue;
    cache.entries.delete(key);
    retire.push((): void => material.dispose());
  }
  return retire;
}

function readReusedCache(
  scene: THREE.Scene,
  mode: string,
): IReusedModeCache {
  let byMode: Map<string, IReusedModeCache> | undefined =
    REUSED_GUIDE_MATERIALS.get(scene);
  if (byMode === undefined) {
    byMode = new Map();
    REUSED_GUIDE_MATERIALS.set(scene, byMode);
  }
  let cache: IReusedModeCache | undefined = byMode.get(mode);
  if (cache === undefined) {
    const entries: Map<string, THREE.Material> = new Map();
    const deformationIds: Map<IVertexDeformation, number> = new Map();
    const originals: Set<THREE.Material> = new Set();
    const release = (): void => {
      for (const original of originals)
        original.removeEventListener("dispose", release);
      originals.clear();
      if (byMode?.get(mode) === cache) byMode.delete(mode);
      const made: THREE.Material[] = [...entries.values()];
      entries.clear();
      restoreRenderModeState(
        made.map(
          (material: THREE.Material): (() => void) => (): void =>
            material.dispose(),
        ),
      );
    };
    cache = { entries, deformationIds, originals, release };
    byMode.set(mode, cache);
  }
  return cache;
}

interface IOverrideOptions {
  /** The meshes that keep their own materials; none when absent. */
  readonly keep?: (mesh: THREE.Mesh) => boolean;

  /** Whether a replacement covers what the original covers; true when absent. */
  readonly coverage?: boolean;

  /** Reuse invariant override materials across frames until original materials dispose. */
  readonly reuse?: boolean;

  /** Parameters captured by the pass's material factory. */
  readonly settings?: string;
}
