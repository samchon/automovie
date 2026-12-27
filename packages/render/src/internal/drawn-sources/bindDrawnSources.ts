import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawnSource } from "../../film/IAutoMovieRenderDrawnSource";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";

/**
 * Mount every drawn source of a subject, update them in their order right after
 * each placement, and release them in reverse before the subject.
 *
 * A second source with a used name, and one that cannot be mounted, are left out
 * and named on the scene.
 */
export function bindDrawnSources(
  subject: IAutoMovieRenderDrawScene,
  sources: readonly IAutoMovieRenderDrawnSource[],
  clamp: (seconds: number) => number = (seconds): number => seconds,
  prepared?: ReturnType<typeof preparePlacedPlay>,
): IAutoMovieRenderDrawScene {
  const { scene, camera, height, production } = subject;
  const playAt: IAutoMovieRenderDrawnSource.IStage["playAt"] = production &&
    ((seconds, shot) => {
      const entry = (prepared ??= preparePlacedPlay(production))(seconds, shot);
      if (!entry) return null;
      const { entryId, start, end, activeStart, activeEnd } = entry;
      return { entryId, start, end, activeStart, activeEnd };
    });
  const mounted: Map<string, IAutoMovieRenderDrawnSource.IMounted> = new Map();
  for (const source of sources) {
    const { id }: IAutoMovieRenderDrawnSource = source;
    if (mounted.has(id)) {
      setDrawFault(scene, {
        code: "source-doubled",
        about: id,
        message: `Two drawn sources of the film have the name "${id}". The first one is drawn.`,
      });
      continue;
    }
    try {
      mounted.set(
        id,
        source.mount({
          scene,
          camera,
          height,
          ...(playAt && { playAt }),
          ...(production === undefined ? {} : { production }),
        }),
      );
    } catch (error) {
      setDrawFault(scene, {
        code: "source-undrawn",
        about: id,
        message: `The drawn source "${id}" of the film is left out: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }
  let closed: boolean = false;
  function open(): void {
    if (closed) throw new Error("The draw subject is closed.");
  }
  function update(
    seconds: number,
    shot?: IAutoMovieRenderDrawnSource.IShot,
  ): void {
    const placed: IAutoMovieRenderDrawnSource.IPlacement = {
      seconds: clamp(seconds),
      ...(shot === undefined ? {} : { shot }),
    };
    for (const source of mounted.values()) source.update(placed);
  }
  const place: IAutoMovieRenderDrawScene["place"] =
    subject.place?.bind(subject);
  const seekShot: IAutoMovieRenderDrawScene["seekShot"] =
    subject.seekShot?.bind(subject);
  return {
    ...subject,
    seek: async (seconds: number): Promise<void> => {
      open();
      await subject.seek(seconds);
      open();
      update(seconds);
    },
    ...(place === undefined
      ? {}
      : {
          place: (seconds: number): void => {
            open();
            place(seconds);
            update(seconds);
          },
        }),
    ...(seekShot === undefined
      ? {}
      : {
          seekShot: async (
            shot: string,
            time: number,
            seconds: number,
            entryId?: string,
          ): Promise<void> => {
            open();
            await seekShot(shot, time, seconds, entryId);
            open();
            update(seconds, { shot, time, ...(entryId === undefined ? {} : { entryId }) });
          },
        }),
    dispose: restoreSceneRenderModeOnce((): void => {
      closed = true;
      restoreRenderModeState([
        ...[...mounted.values()].reverse().map(
          (source): (() => void) => (): void => source.dispose(),
        ),
        (): void => subject.dispose(),
      ]);
    }),
  };
}
