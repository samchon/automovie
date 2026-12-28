import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
} from "@automovie/interface";
import * as THREE from "three";

import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import type { IEnvironmentDrawGroups } from "../scene-assembly/IEnvironmentDrawGroups";
import { prepareEnvironmentDrawGroups } from "../scene-assembly/prepareEnvironmentDrawGroups";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";

/**
 * Mount environment prototype instance sets (`IAutoMovieFilmView.instances`)
 * and any unmounted environment draws (`IAutoMovieFilmView.draws`) from a
 * production reader's active film view directly into the production's scene
 * (#8760).
 *
 * Existing placements already present in the scene (registered via
 * `SCENE_NODE_IDS` or `userData.automovieInstancePath`) are never duplicated,
 * so each visible draw and planted occurrence appears at most once. Mounted
 * groups toggle cleanly across shots and are released on disposal.
 */
export function prepareFilmEnvironmentDrawGroups(
  production: IAutoMovieProductionReader,
  scene: THREE.Scene,
  layout: IAutoMovieProductionReader["layout"] = production.layout,
  prepared?: ReturnType<typeof preparePlacedPlay>,
): {
  place(
    seconds: number,
    placed?: {
      readonly shot: string;
      readonly time: number;
      readonly entryId?: string;
    },
  ): void;
  diagnostics(): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;
  dispose(): void;
} {
  const playAt: ReturnType<typeof preparePlacedPlay> =
    prepared ?? preparePlacedPlay(production, layout);
  const mountedByEntry: Map<string, IEnvironmentDrawGroups | null> = new Map();
  const managedRoots: Set<THREE.Object3D> = new Set();
  const entryDiagnostics: Map<
    string,
    Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">
  > = new Map();
  let lastDiagnostics: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > = { findings: [], coverage: [] };
  let activeEntry: string | null = null;
  let disposed: boolean = false;

  function collectExistingScenePaths(): Set<string> {
    const existing: Set<string> = new Set();
    const stack: THREE.Object3D[] = [scene];
    while (stack.length > 0) {
      const object: THREE.Object3D = stack.pop()!;
      if (managedRoots.has(object)) continue;
      const nodeId: string | undefined = SCENE_NODE_IDS.get(object);
      if (nodeId !== undefined) existing.add(nodeId);
      const instancePath: unknown = object.userData.automovieInstancePath;
      if (typeof instancePath === "string") existing.add(instancePath);
      for (const child of object.children) stack.push(child);
    }
    return existing;
  }

  function ensureEntry(
    entryId: string,
    seconds: number,
  ): IEnvironmentDrawGroups | null {
    if (mountedByEntry.has(entryId)) {
      lastDiagnostics = entryDiagnostics.get(entryId) ?? {
        findings: [],
        coverage: [],
      };
      return mountedByEntry.get(entryId) ?? null;
    }
    if (typeof production.layer !== "function") {
      mountedByEntry.set(entryId, null);
      lastDiagnostics = { findings: [], coverage: [] };
      return null;
    }
    const layerResult = production.layer(entryId, seconds);
    const projected: Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > = projectInspectionResult("environment-draw-groups", layerResult);
    lastDiagnostics = projected;
    // Do not poison entry cache on a transient layer refusal so a later valid
    // time in the same entry still mounts its environment draw groups, while
    // preserving the refusal's findings for inspection diagnostics.
    if (!layerResult.success || layerResult.value === null) return null;
    entryDiagnostics.set(entryId, projected);
    const view: IAutoMovieFilmView = layerResult.value.view;
    const draws: readonly IAutoMovieCompilerEnvironment.IDraw[] =
      view.draws ?? [];
    const instances: readonly IAutoMovieCompilerEnvironment.IInstances[] =
      view.instances ?? [];
    if (draws.length === 0 && instances.length === 0) {
      mountedByEntry.set(entryId, null);
      return null;
    }
    const existingPaths: Set<string> = collectExistingScenePaths();
    const unmountedDraws: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter(
      (draw: IAutoMovieCompilerEnvironment.IDraw): boolean =>
        !existingPaths.has(draw.placement),
    );
    if (unmountedDraws.length === 0 && instances.length === 0) {
      mountedByEntry.set(entryId, null);
      return null;
    }
    const groups: IEnvironmentDrawGroups = prepareEnvironmentDrawGroups({
      draws: unmountedDraws,
      instances,
      existingPaths,
      resolvePaletteColor: (palette: string): THREE.Color | undefined => {
        if (!palette.startsWith("#")) return undefined;
        try {
          return new THREE.Color(palette);
        } catch {
          return undefined;
        }
      },
    });
    if (groups.occurrences.size === 0 && groups.root.children.length === 0) {
      groups.dispose();
      mountedByEntry.set(entryId, null);
      return null;
    }
    groups.root.name = `environment:draw-groups:${entryId}`;
    managedRoots.add(groups.root);
    scene.add(groups.root);
    mountedByEntry.set(entryId, groups);
    return groups;
  }

  return {
    place(seconds, placed): void {
      if (disposed) return;
      const entryId: string | null = playAt(seconds, placed)?.entryId ?? null;
      if (activeEntry !== null && activeEntry !== entryId) {
        const prev: IEnvironmentDrawGroups | null | undefined =
          mountedByEntry.get(activeEntry);
        if (prev !== null && prev !== undefined) prev.root.visible = false;
      }
      activeEntry = entryId;
      if (entryId === null) {
        lastDiagnostics = { findings: [], coverage: [] };
        return;
      }
      const current: IEnvironmentDrawGroups | null = ensureEntry(
        entryId,
        seconds,
      );
      if (current !== null) current.root.visible = true;
    },
    diagnostics(): Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > {
      return lastDiagnostics;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const groups of mountedByEntry.values()) {
        if (groups === null) continue;
        groups.root.removeFromParent();
        groups.dispose();
      }
      mountedByEntry.clear();
      entryDiagnostics.clear();
      managedRoots.clear();
      lastDiagnostics = { findings: [], coverage: [] };
      activeEntry = null;
    },
  };
}
