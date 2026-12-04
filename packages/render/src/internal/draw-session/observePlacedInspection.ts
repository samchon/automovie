import { AutoMovieEnginePlayback } from "@automovie/engine";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IReuseDrawInspection } from "./IReuseDrawInspection";
import type { IStoredDrawInspection } from "./IStoredDrawInspection";
import { stockDrawInspectors } from "./stockDrawInspectors";
import { updateInspectionTransforms } from "./updateInspectionTransforms";

/** Read and validate the settled inspection, optionally reusing a stock draw. */
export function observePlacedInspection(
  subject: IAutoMovieRenderDrawScene,
  seconds: number,
  mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  auditRaster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
  byShot: boolean,
  reuse?: IReuseDrawInspection,
): IAutoMovieInspectionDiagnostics | undefined {
  if (subject.inspectPlaced === undefined) return undefined;
  const { scene, camera, width, height, fps, durationSeconds } = subject;
  updateInspectionTransforms(subject);

  const index: number = Math.round(seconds * fps);
  const outputFrame: number | undefined =
    index >= 0 && index / fps === seconds && seconds < durationSeconds
      ? index
      : undefined;
  const time: IAutoMovieInspectionDiagnostics.ITime = {
    filmTime: seconds,
    ...(outputFrame === undefined ? {} : { outputFrame }),
  };
  let key: InspectionKey | undefined;
  if (
    reuse !== undefined &&
    mode !== "viewer" &&
    stockDrawInspectors.get(subject) === subject.inspectPlaced
  ) {
    key = inspectionKey(subject, seconds, mode, auditRaster, byShot, reuse.placed);
    const previous: IStoredDrawInspection | undefined = reuse.previous;
    if (
      previous !== undefined &&
      key.every((value, index): boolean => Object.is(value, previous.key[index]))
    ) {
      reuse.remember(previous);
      return structuredClone(previous.diagnostics);
    }
  }

  const packet: IAutoMovieInspectionDiagnostics = subject.inspectPlaced({
    time,
    scene,
    camera,
    width,
    height,
    mode,
    ...(subject.place === undefined || byShot
      ? {}
      : {
          place: (at: number): void => {
            // The final placement supplies the picture's real mouth reads.
            if (key !== undefined && at === seconds) reuse?.beforeRestore();
            subject.place!(at);
            scene.updateMatrixWorld();
            camera.updateWorldMatrix(true, false);
          },
        }),
    ...(mode === "viewer" || auditRaster === undefined ? {} : { auditRaster }),
  });
  if (
    packet.time.filmTime !== time.filmTime ||
    (packet.time.outputFrame !== undefined &&
      packet.time.outputFrame !== outputFrame)
  )
    throw new Error(
      `Inspection diagnostics do not match the placed sample at ${seconds} s.`,
    );
  const diagnostics: IAutoMovieInspectionDiagnostics =
    outputFrame === undefined
      ? packet
      : { ...packet, time: { ...packet.time, outputFrame } };
  // Keep the packet private even if an authored source recycles its records or
  // a page client mutates a result.
  if (reuse !== undefined && key !== undefined)
    reuse.remember({ key, diagnostics: structuredClone(diagnostics) });
  return diagnostics;
}

type InspectionKey = IStoredDrawInspection["key"];

/** Read the delivery state before the observer can make temporary placements. */
function inspectionKey(
  subject: IAutoMovieRenderDrawScene,
  seconds: number,
  mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
  byShot: boolean,
  placed: IReuseDrawInspection["placed"],
): InspectionKey {
  const { scene, camera, cut, sequence, trailDiscontinuities } = subject;
  const entry = placed === null ? undefined : cut?.entries[placed.entry];
  return [
    scene,
    camera,
    cut,
    sequence,
    trailDiscontinuities,
    subject.inspectPlaced,
    subject.place,
    raster?.renderer,
    raster?.factor,
    seconds,
    mode,
    subject.width,
    subject.height,
    subject.fps,
    subject.durationSeconds,
    byShot,
    placed?.entry,
    placed?.shot,
    entry === undefined
      ? undefined
      : AutoMovieEnginePlayback.playbackEntryTime(entry, seconds),
    camera.near,
    camera.far,
    camera.layers.mask,
    scene.layers.mask,
    ...camera.matrixWorld.elements,
    ...camera.projectionMatrix.elements,
  ];
}
