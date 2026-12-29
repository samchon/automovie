import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieCaptureInstant,
  IAutoMovieCaptureSubject,
  IAutoMovieCompilerFilm,
  IAutoMovieInspectionDrawable,
  IAutoMovieMark,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import type { IAutoMovieRenderInspectionPath } from "../../scene/inspection/IAutoMovieRenderInspectionPath";
import { INSPECTION_NAMED_VIEWPOINTS } from "../camera-inspection/INSPECTION_NAMED_VIEWPOINTS";
import type { IInspectionIdentities } from "../inspection-identity/IInspectionIdentities";
import { INSPECTION_KINDS } from "../inspection-identity/INSPECTION_KINDS";
import { listRenderInspectionPaths } from "../inspection-identity/listRenderInspectionPaths";
import { readInspectionIdentities } from "../inspection-identity/readInspectionIdentities";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { drawLabelFont } from "../raster-processing/drawLabelFont";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import { pureCompilerDrawScenes } from "./pureCompilerDrawScenes";

/**
 * Describe a created subject as a capture plans against it, from the scene as
 * `create` left it: no second is sought, because a subject need not hold every
 * second, such as a case that samples only its own instants.
 *
 * Named instants are the subject's own, copied. Views are the subject's own
 * names, then the inspection's named viewpoints. Drawables are the inspection
 * paths of the drawn objects, one world box per distinct path, the union of the
 * boxes of every object sharing it; an object with an empty box is left out.
 * A drawable also lists the identity paths of its objects that differ from its
 * path, where a display name replaced a model or part id, so a capture admits
 * a pattern that names the object by its id.
 * Mark kinds are the subject's declared `markKinds` and the undeclared ones it
 * supplies at second 0, then the kinds the inspection samples and measures, the grid kinds
 * among them, which the drawing still refuses without a `grid`. A subject
 * with `prepareMarks` is not asked for the marks of declared kinds, which may need an
 * object that only a placement adds to the scene, such as a garment. Declaring a
 * later kind admits its capture without seeking through the film or inventing a
 * marker at zero; its geometry still comes from `marks` at the drawn second.
 * The subject's build-up, when it declares one, is copied, and its sound
 * events, when it lowers any, are lowered here once. A label font of the subject
 * is drawn into dots for the letters of these names alone, so the description
 * stays small whatever writing the font holds.
 */
export function describeDrawScene(
  name: string,
  scene: IAutoMovieRenderDrawScene,
): IAutoMovieCaptureSubject {
  // Boxes per distinct path, in world space, with the identity paths that differ from it.
  scene.scene.updateMatrixWorld(true);
  const boxes: Map<string, THREE.Box3> = new Map();
  const identified: Map<string, Set<string>> = new Map();
  const entries: IAutoMovieRenderInspectionPath[] = listRenderInspectionPaths(
    scene.scene,
  );
  const identities: IInspectionIdentities =
    readInspectionIdentities(scene.scene);
  for (const entry of entries) {
    const box: THREE.Box3 = new THREE.Box3().setFromObject(entry.object);
    if (box.isEmpty()) continue;
    const known: THREE.Box3 | undefined = boxes.get(entry.path);
    if (known === undefined) boxes.set(entry.path, box);
    else known.union(box);
    const identity: string = identities.objects.get(entry.object)!;
    if (identity === entry.path) continue;
    const set: Set<string> = identified.get(entry.path) ?? new Set();
    set.add(identity);
    identified.set(entry.path, set);
  }

  // Kinds the subject supplies, then those the inspection measures.
  const declared: ReadonlySet<string> = new Set(scene.markKinds);
  const readMarks: IAutoMovieRenderDrawScene["marks"] =
    scene.prepareMarks?.((kind: string): boolean => !declared.has(kind)) ??
      scene.marks;
  const supplied: string[] = (readMarks?.(0) ?? []).map(
    (mark: IAutoMovieMark): string => mark.kind,
  );

  let schedule: IAutoMovieCompilerFilm.ISchedule | undefined;
  if (scene.production !== undefined) {
    const rawSchedule: IAutoMovieCompilerFilm.ISchedule = productionSchedule(
      scene.production,
    );
    const pureCompilerScene: boolean =
      pureCompilerDrawScenes.has(scene) &&
      scene.beforeDraw === undefined &&
      scene.views === undefined &&
      scene.labelFont === undefined &&
      scene.sound === undefined &&
      scene.soundEvents === undefined &&
      scene.instants === undefined &&
      scene.buildup === undefined;
    schedule =
      pureCompilerScene || rawSchedule.frameDependencies === undefined
        ? rawSchedule
        : {
            ...rawSchedule,
            frameDependencies: rawSchedule.frameDependencies.map((span) => ({
              ...span,
              complete: false,
              identity: null,
              files: [],
            })),
          };
  }

  const soundSourcePreparation:
    | IAutoMovieMixFilmSound.ISourcePreparation
    | undefined =
    scene.production !== undefined &&
    scene.sound !== undefined &&
    schedule !== undefined
      ? AutoMovieFilmSound.prepareSoundSources({
          sound: scene.sound,
          production: scene.production,
          frameRate: schedule.rate,
          totalFrames: schedule.frames.length,
        })
      : undefined;

  const subject: IAutoMovieCaptureSubject = {
    name,
    durationSeconds: scene.durationSeconds,
    fps: scene.fps,
    width: scene.width,
    height: scene.height,
    ...(scene.delivery === undefined ? {} : { delivery: scene.delivery }),
    ...(scene.sound === undefined ? {} : { sound: scene.sound }),
    ...(scene.prepareSoundEvents !== undefined
      ? { soundEventPreparation: scene.prepareSoundEvents() }
      : scene.soundEvents === undefined
        ? {}
        : { soundEvents: scene.soundEvents() }),
    ...(soundSourcePreparation === undefined
      ? {}
      : { soundSourcePreparation }),
    ...(schedule === undefined ? {} : { schedule }),
    ...(scene.cut === undefined ? {} : { cut: scene.cut }),
    views: [...new Set<string>([
      ...Object.keys(scene.views ?? {}),
      ...INSPECTION_NAMED_VIEWPOINTS.map(
        (viewpoint: IAutoMovieRenderViewerViewpoint): string => viewpoint.id,
      ),
    ])],
    drawables: [...boxes].map(
      ([path, box]: [string, THREE.Box3]): IAutoMovieInspectionDrawable => ({
        path,
        ...(identified.has(path)
          ? { identities: [...identified.get(path)!] }
          : {}),
        min: { x: box.min.x, y: box.min.y, z: box.min.z },
        max: { x: box.max.x, y: box.max.y, z: box.max.z },
      }),
    ),
    marks: [
      ...new Set<string>([
        ...(scene.markKinds ?? []),
        ...supplied,
        ...Object.keys(INSPECTION_KINDS),
      ]),
    ],
    ...(scene.passes === undefined
      ? {}
      : { passes: describeRenderPasses(scene.passes) }),
    ...(scene.instants === undefined
      ? {}
      : {
          instants: scene.instants.map(
            (instant: {
              seconds: number;
              label: string;
            }): IAutoMovieCaptureInstant => ({
              seconds: instant.seconds,
              label: instant.label,
            }),
          ),
        }),
    ...(scene.playedCues === undefined
      ? {}
      : { playedCues: structuredClone(scene.playedCues) }),
    ...(scene.buildup === undefined
      ? {}
      : { buildup: structuredClone(scene.buildup) }),
  };
  const { views, drawables, marks, instants, playedCues, buildup }: typeof subject = subject;
  return scene.labelFont === undefined
    ? subject
    : {
        ...subject,
        labelFont: drawLabelFont(scene.labelFont, [
          JSON.stringify({
            name,
            views,
            drawables,
            marks,
            instants,
            playedCues,
            buildup,
          }),
        ]),
      };
}
