import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { withCameraAspect } from "../camera-inspection/withCameraAspect";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import { nameFindingSubjects } from "../inspection-identity/nameFindingSubjects";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IReuseDrawInspection } from "./IReuseDrawInspection";
import type { IStoredDrawInspection } from "./IStoredDrawInspection";
import { inspectionKey } from "./inspectionKey";
import { mergeInspectionPackets } from "./mergeInspectionPackets";
import { readPlacedSteps } from "./readPlacedSteps";
import { stockDrawInspectors } from "./stockDrawInspectors";
import { updateInspectionTransforms } from "./updateInspectionTransforms";

/**
 * Run a subject's `observe` steps on the settled scene and join what they
 * found, with the drawn object each finding concerns, optionally reusing a
 * stock draw.
 *
 * The delivery camera has the aspect of the subject's raster while the steps
 * run, and afterwards the one it had.
 */
export function observePlacedInspection(
  subject: IAutoMovieRenderDrawScene,
  seconds: number,
  mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  auditRaster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
  byShot: boolean,
  reuse?: IReuseDrawInspection,
  witnessWindow?: IAutoMovieInspectionDiagnostics.IInterval,
  collisions?: IAutoMovieRenderDrawScene.IPlacedSample["collisions"],
): IAutoMovieInspectionDiagnostics | undefined {
  const observers: IAutoMovieRenderDrawScene.IObserveStep[] = [];
  for (const step of readPlacedSteps(subject))
    if (step.phase === "observe") observers.push(step);
  if (observers.length === 0) return undefined;
  const { scene, camera, width, height, fps, durationSeconds } = subject;
  function observe(): IAutoMovieInspectionDiagnostics | undefined {
    updateInspectionTransforms(subject);

    const index = withFrameGrid(subject.production?.rate ?? fps, (grid) =>
      grid.exact(seconds),
    );
    const outputFrame: number | undefined =
      index !== null && seconds < durationSeconds ? index : undefined;
    const time: IAutoMovieInspectionDiagnostics.ITime = {
      filmTime: seconds,
      ...(outputFrame === undefined ? {} : { outputFrame }),
    };
    let key: IStoredDrawInspection["key"] | undefined;
    if (
      reuse !== undefined &&
      mode !== "viewer" &&
      observers.length === 1 &&
      subject.inspectPlaced !== undefined &&
      stockDrawInspectors.get(subject) === subject.inspectPlaced
    ) {
      key =
        inspectionKey(subject, seconds, mode, auditRaster, byShot, reuse.placed, witnessWindow, collisions);
      const previous: IStoredDrawInspection | undefined = reuse.previous;
      if (
        previous !== undefined &&
        key.every((value, index): boolean => Object.is(value, previous.key[index]))
      ) {
        reuse.remember(previous);
        return structuredClone(previous.diagnostics);
      }
    }

    const place: IAutoMovieRenderDrawScene["place"] =
      subject.place?.bind(subject);
    const sample: IAutoMovieRenderDrawScene.IPlacedSample = {
      time,
      scene,
      camera,
      width,
      height,
      mode,
      ...(collisions === undefined ? {} : { collisions }),
      ...(witnessWindow === undefined ? {} : { witnessWindow }),
      ...(place === undefined || byShot
        ? {}
        : {
            place: (at: number): void => {
              // The final placement supplies the picture's real mouth reads.
              if (key !== undefined && at === seconds) reuse?.beforeRestore();
              place(at);
              scene.updateMatrixWorld();
              updateWorldPlacement(camera);
            },
          }),
      ...(mode === "viewer" || auditRaster === undefined ? {} : { auditRaster }),
    };
    const packets: IAutoMovieInspectionDiagnostics[] = [];
    for (const observer of observers) {
      const found: IAutoMovieInspectionDiagnostics | undefined =
        observer.run(sample);
      if (found === undefined) continue;
      if (
        found.time.filmTime !== time.filmTime ||
        (found.time.outputFrame !== undefined &&
          found.time.outputFrame !== outputFrame)
      )
        throw new Error(
          `Inspection diagnostics do not match the placed sample at ${seconds} s.`,
        );
      packets.push(found);
    }
    const merged: IAutoMovieInspectionDiagnostics | undefined =
      mergeInspectionPackets(packets);
    if (merged === undefined) return undefined;
    const findings: readonly IAutoMovieInspectionDiagnostics.IFinding[] =
      nameFindingSubjects(merged.findings, scene);
    const packet: IAutoMovieInspectionDiagnostics =
      findings === merged.findings ? merged : { ...merged, findings };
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
  return withCameraAspect(camera, width / height, observe);
}
