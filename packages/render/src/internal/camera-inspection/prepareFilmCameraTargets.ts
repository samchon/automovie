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
import type { listStagedPlays } from "../production-scheduling/listStagedPlays";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { isDisplayed } from "./isDisplayed";

/**
 * Resolve what a delivery camera has to show at a placement.
 *
 * The film's own `inspectionCamera` comes first. A play whose scene names a staging
 * is about the bodies that move in it by themselves, or about all of its bodies
 * where none does. A body that is not in the picture at that second is no subject,
 * and one without a drawn model is a subject that cannot be found. Any other play is
 * about the drawn bodies that are bound to a rig.
 */
export function prepareFilmCameraTargets(
  production: IAutoMovieRenderFilmProduction,
  staged: ReturnType<typeof listStagedPlays> | undefined,
): (
  sample: IAutoMovieRenderDrawScene.IPlacedSample,
  entryId: string | null,
) => readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] {
  const inspection: IAutoMovieRenderFilmProduction["inspectionCamera"] =
    production.inspectionCamera?.bind(production);
  if (inspection !== undefined)
    return (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] =>
      inspection(sample).targets;

  /** The subjects of each staged play, or null for a play without a staging. */
  const plays: Map<string, readonly (readonly [string, Object3D | undefined])[] | null> = new Map();
  function subjectsOf(
    entryId: string,
  ): readonly (readonly [string, Object3D | undefined])[] | null {
    let subjects: readonly (readonly [string, Object3D | undefined])[] | null | undefined = plays.get(
      entryId,
    );
    if (subjects === undefined) {
      const motion: IAutoMovieStagedMotion | undefined = staged?.get(entryId)?.value.motion;
      const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> =
        (motion && production.playback?.bodies?.(entryId)) ?? {};
      const moving: readonly IAutoMovieStagedBody[] = motion
        ? listMovingBodies(motion)
        : [];
      subjects = motion
        ? (moving.length ? moving : motion.bodies).map((
          { id },
        ): readonly [string, Object3D | undefined] =>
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
    // Both staged and discovered subjects share the current placement's
    // sibling names. A later placement may reorder or rename those children.
    const frontiers: NonNullable<Parameters<typeof readRenderInspectionEntityPath>[0]["frontiers"]> = new Map();
    if (subjects)
      return subjects
        .filter(([, target]): boolean => !target || isDisplayed(scene, target))
        .map((
          [id, target],
        ): AutoMovieRenderInspectionCamera.IObservePlacedRequirement =>
          ({ path: target ? readRenderInspectionEntityPath({ root: scene, object: target, frontiers }) : id, target }));
    const targets: AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] = [];
    function visit(object: IRiggedObject): void {
      if (!object.visible) return;
      if (object[RIG_PLACES])
        targets.push({ path: readRenderInspectionEntityPath({ root: scene, object, frontiers }), target: object });
      else object.children.forEach(visit);
    }
    visit(scene);
    return targets;
  };
}
