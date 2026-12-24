import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { listMovingBodies } from "../production-scheduling/listMovingBodies";
import { HUMANOID_JOINT_SOURCES } from "../render-modes/HUMANOID_JOINT_SOURCES";
import { isDisplayed } from "./isDisplayed";

/**
 * Resolve what a delivery camera has to show at a placement.
 *
 * The film's own `inspectionCamera` comes first. A play whose scene names a staging
 * is about the bodies that move in it by themselves, or about all of its bodies
 * where none does. A body that is not in the picture at that second is no subject,
 * and one without a drawn model is a subject that cannot be found.
 */
export function prepareFilmCameraTargets<Source>(
  production: IAutoMovieRenderFilmProduction<Source>,
): (
  sample: IAutoMovieRenderDrawScene.IPlacedSample,
  entryId: string | null,
) => readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] {
  const inspection: IAutoMovieRenderFilmProduction<Source>["inspectionCamera"] =
    production.inspectionCamera?.bind(production);
  if (inspection !== undefined)
    return (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] =>
      inspection(sample).targets;

  const source: unknown = production.humanPerformance?.();
  const values: unknown[] =
    source !== null && typeof source === "object" && "paths" in source &&
      source.paths !== null && typeof source.paths === "object"
      ? Object.values(source.paths)
      : [];
  const paths: string[] = values.filter(
    (path: unknown): path is string => typeof path === "string",
  );
  const authored: ReadonlySet<string> = new Set(paths);
  const terminalNames: ReadonlySet<string> = new Set(
    paths.flatMap((path: string): string[] => {
      const name: string = terminalName(path);
      return [name, name.replace(/#\d+$/u, "")];
    }),
  );
  const needsUnnamed: boolean = paths.some((path: string): boolean =>
    /\.children\[\d+\]$/u.test(path),
  );

  // A name itself can contribute more than one path segment.
  function terminalName(path: string): string {
    return path.slice(path.lastIndexOf("/") + 1);
  }

  /** The subjects of each staged play, or null for a play without a staging. */
  const plays: Map<string, readonly (readonly [string, Object3D | undefined])[] | null> = new Map();
  function subjectsOf(
    entryId: string,
  ): readonly (readonly [string, Object3D | undefined])[] | null {
    let subjects: readonly (readonly [string, Object3D | undefined])[] | null | undefined = plays.get(entryId);
    if (subjects === undefined) {
      const motion: IAutoMovieStagedMotion | undefined = production.playback?.production.staging(entryId).value?.motion;
      const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> =
        (motion && production.playback?.bodies?.(entryId)) ?? {};
      const moving: readonly IAutoMovieStagedBody[] = motion ? listMovingBodies(motion) : [];
      subjects = motion
        ? (moving.length ? moving : motion.bodies).map(({ id }): readonly [string, Object3D | undefined] =>
          [id, Object.hasOwn(models, id) ? models[id]!.object : undefined])
        : null;
      plays.set(entryId, subjects);
    }
    return subjects;
  }

  return (
    { scene }: IAutoMovieRenderDrawScene.IPlacedSample,
    entryId: string | null,
  ): readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] => {
    const subjects: readonly (readonly [string, Object3D | undefined])[] | null = entryId === null
      ? null
      : subjectsOf(entryId);
    if (subjects)
      return subjects
        .filter(([, target]): boolean => !target || isDisplayed(scene, target))
        .map(([id, target]): AutoMovieRenderInspectionCamera.IObservePlacedRequirement =>
          ({ path: target ? readRenderInspectionEntityPath({ root: scene, object: target }) : id, target }));
    const targets: AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] = [];
    const frontiers: NonNullable<Parameters<typeof readRenderInspectionEntityPath>[0]["frontiers"]> = new Map();
    const found: Set<string> = new Set();
    const cast: Set<Object3D> = new Set();
    scene.traverse((object: Object3D): void => {
      if (authored.size !== 0) {
        if (
          !(object.name === "" ? needsUnnamed : terminalNames.has(terminalName(object.name)))
        )
          return;
        const path: string = readRenderInspectionEntityPath({ root: scene, object, frontiers });
        if (!authored.has(path)) return;
        found.add(path);
        if (isDisplayed(scene, object)) targets.push({ path, target: object });
      } else if (
        HUMANOID_JOINT_SOURCES.has(object) && isDisplayed(scene, object)
      ) {
        // An actor wrapper carries the figure and its separate worn parts.
        const parent: Object3D | null = object.parent;
        cast.add(parent?.name.startsWith("actor.") === true ? parent : object);
      }
    });
    if (authored.size !== 0) {
      for (const path of authored)
        if (!found.has(path)) targets.push({ path, target: undefined });
    } else if (cast.size !== 0) {
      for (const target of cast)
        targets.push({ path: readRenderInspectionEntityPath({ root: scene, object: target, frontiers }), target });
    } else {
      for (const { id } of production.performance?.bodies ?? []) {
        const target: Object3D | undefined = scene.getObjectByName(id) ??
          scene.getObjectByName(`actor.${id}`);
        if (target === undefined || isDisplayed(scene, target))
          targets.push({
            path: target === undefined ? id : readRenderInspectionEntityPath({ root: scene, object: target, frontiers }),
            target,
          });
      }
    }
    return targets;
  };
}
