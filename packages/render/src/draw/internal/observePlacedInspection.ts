import { AutoMovieEnginePlayback } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../IAutoMovieRenderDrawScene";

/** The mounted film adapter registers its exact-time stock observer here. */
export const stockDrawInspectors: WeakMap<
  IAutoMovieRenderDrawScene,
  NonNullable<IAutoMovieRenderDrawScene["inspectPlaced"]>
> = new WeakMap();

/** A detached packet and the settled inputs that produced it. */
interface IDrawInspectionPacket {
  readonly key: InspectionKey;
  readonly diagnostics: IAutoMovieInspectionDiagnostics;
}

type InspectionKey = readonly (object | number | string | boolean | undefined)[];

interface IReuseDrawInspection {
  readonly previous: IDrawInspectionPacket | undefined;
  readonly placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
  beforeRestore(): void;
  remember(packet: IDrawInspectionPacket): void;
}

interface IDrawInspection {
  observe(
    subject: IAutoMovieRenderDrawScene,
    seconds: number,
    mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
    raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
    byShot: boolean,
    placed: IReuseDrawInspection["placed"],
    beforeRestore: () => void,
  ): IAutoMovieInspectionDiagnostics | undefined;
  complete(): void;
}

/** Keep one packet across adjacent completed calls on a single draw page. */
export function createDrawInspection(): {
  begin(): IDrawInspection;
  clear(): void;
} {
  let last: IDrawInspectionPacket | undefined;
  function clear(): void {
    last = undefined;
  }
  return {
    clear,
    begin: (): IDrawInspection => {
      const previous: IDrawInspectionPacket | undefined = last;
      clear();
      let next: IDrawInspectionPacket | undefined;
      return {
        observe: (subject, seconds, mode, raster, byShot, placed, beforeRestore) =>
          observePlacedInspection(subject, seconds, mode, raster, byShot, {
            previous,
            placed,
            beforeRestore,
            remember: (packet: IDrawInspectionPacket): void => {
              next = packet;
            },
          }),
        complete: (): void => {
          last = next;
        },
      };
    },
  };
}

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
    const previous: IDrawInspectionPacket | undefined = reuse.previous;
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

/** Set the delivery projection and make the placed transforms current. */
export function updateInspectionTransforms(
  subject: IAutoMovieRenderDrawScene,
): void {
  const { scene, camera, width, height } = subject;
  const aspect: number = width / height;
  if (camera.aspect !== aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  scene.updateMatrixWorld();
  camera.updateWorldMatrix(true, false);
}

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
