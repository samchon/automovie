import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { fitDrawingBuffer } from "../display/fitDrawingBuffer";
import type { IInspectorLive } from "./IInspectorLive";
import type { IInspectorStages } from "./IInspectorStages";
import { createInspectorPicture } from "./createInspectorPicture";
import { equalsInspectorSize } from "./equalsInspectorSize";
import { layOutInspectorPictures } from "./layOutInspectorPictures";
import { listInspectorPictures } from "./listInspectorPictures";
import { nameInspectorPictures } from "./nameInspectorPictures";
import { releaseInspectorSteps } from "./releaseInspectorSteps";

/**
 * Follow the host's drawing size and the pictures a request asks for.
 *
 * When either differs from what was last followed and each picture holds a
 * pixel, the pictures are laid out again, the renderer's drawing buffer takes
 * the size of one of them, the canvas's layout is left to the page, and the
 * mount is marked for a redraw. The mount keeps the numbers of the buffer that
 * was given, and every picture and target takes its size from them.
 *
 * @param now The mount's renderer, its pictures, their size and redraw state.
 * @param size The host's drawing size.
 * @param request The request whose views and passes are shown.
 * @returns Whether there is something to draw on.
 * @throws {Error} When the host's pixel ratio is not above 0 and below infinity.
 */
export function followInspectorSize(
  now: IFollowInspectorSizeMount,
  size: IAutoMovieViewerInspectorSceneHost.ISize,
  request: IAutoMovieCapturePlanRequest,
): boolean {
  const sameSize: boolean = equalsInspectorSize(now.size, size);
  if (now.askedRequest === request && sameSize) return true;
  const asked: string = nameInspectorPictures(request);
  if (now.asked === asked && sameSize) {
    now.askedRequest = request;
    return true;
  }
  const shown: ReturnType<typeof listInspectorPictures> = listInspectorPictures(
    request,
    now.page !== null,
  );
  const { width, height, places }: ReturnType<typeof layOutInspectorPictures> =
    layOutInspectorPictures({
      area: size,
      picture: now.instance,
      rows: shown.views.length,
      columns: shown.passes.length,
      caption: size.caption ?? 0,
    });
  const drawing: ReturnType<typeof fitDrawingBuffer> = fitDrawingBuffer(
    { width, height, pixelRatio: size.pixelRatio },
    now.compositor?.getContext() ?? null,
    (width: number, height: number, pixelRatio: number): void => {
      now.renderer.setPixelRatio(pixelRatio);
      now.renderer.setSize(width, height, false);
    },
  );
  if (drawing === null) return false;
  const { pixelRatio }: typeof drawing = drawing;
  const previousCells: readonly ICell[] = now.cells;
  // Invalidate every cached layout key before disposing or opening pictures so
  // reverting to an earlier size/request after a failure always rebuilds fresh cells.
  now.cells = [];
  now.sheet = undefined;
  now.asked = undefined;
  now.askedRequest = undefined;
  now.missing = 0;
  now.size = undefined;
  now.drawing = undefined;
  now.raster = undefined;
  now.dirty = true;
  releaseInspectorSteps(
    previousCells.map(
      ({ picture }: ICell) =>
        (): void => picture.beauty?.dispose(),
    ),
  );
  const nextCells: ICell[] = [];
  try {
    for (const [order, view] of shown.views.entries()) {
      for (const [column, pass] of shown.passes.entries()) {
        const { left, top } = places[order * shown.passes.length + column]!;
        nextCells.push({
          ...{ view, order, pass, left, top },
          corner: {
            x: Math.round(left * pixelRatio),
            y: Math.round(top * pixelRatio),
          },
          picture: createInspectorPicture(now.stages),
          refined: false,
          error: null,
          undrawn: [],
          written: null,
        });
      }
    }
  } catch (error) {
    releaseInspectorSteps([
      (): void => {
        throw error;
      },
      ...nextCells.map(
        ({ picture }: ICell) =>
          (): void => picture.beauty?.dispose(),
      ),
    ]);
  }
  now.cells = nextCells;
  now.sheet =
    now.cells.length === 1
      ? { ...drawing.device }
      : {
          width: Math.ceil(size.width * pixelRatio),
          height: Math.ceil(size.height * pixelRatio),
        };
  now.asked = asked;
  now.askedRequest = request;
  now.missing = shown.missing;
  now.size = size;
  now.drawing = drawing;
  now.raster = { asked: 1, side: 1, ...drawing.device };
  now.dirty = true;
  return true;
}

/** The part of a mount `followInspectorSize` reads and keeps. */
interface IFollowInspectorSizeMount extends Pick<
  IInspectorLive,
  | "size"
  | "drawing"
  | "raster"
  | "dirty"
  | "cells"
  | "asked"
  | "askedRequest"
  | "missing"
  | "sheet"
  | "page"
> {
  /** The subject, whose raster gives a picture its aspect. */
  readonly instance: Pick<IAutoMovieRenderDrawScene, "width" | "height">;

  /** The renderer whose drawing buffer follows the size. */
  readonly renderer: Pick<
    IAutoMovieViewerInspectorSceneHost.IRenderer,
    "setPixelRatio" | "setSize"
  >;

  /** The same renderer when it is a WebGL one, whose context has limits. */
  readonly compositor: Pick<THREE.WebGLRenderer, "getContext"> | null;

  /** The film stages, in which each picture holds layers of its own. */
  readonly stages: Pick<IInspectorStages, "film">;
}

type ICell = IInspectorLive["cells"][number];
