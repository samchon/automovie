import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * The same draw subject with every placement it performs (`seek`, `place` and
 * `seekShot`) counted before it runs, so a failed placement counts too.
 *
 * @param scene The created subject.
 * @param onSeek Called once before each placement.
 * @returns The counting subject, sharing every other member.
 */
export function countDrawSeeks(
  scene: IAutoMovieRenderDrawScene,
  onSeek: () => void,
): IAutoMovieRenderDrawScene {
  return {
    ...scene,
    seek: (seconds: number): Promise<void> => {
      onSeek();
      return scene.seek(seconds);
    },
    ...(scene.place === undefined
      ? {}
      : {
          place: (seconds: number): void => {
            onSeek();
            scene.place!(seconds);
          },
        }),
    ...(scene.seekShot === undefined
      ? {}
      : {
          seekShot: (
            shot: string,
            time: number,
            seconds: number,
          ): Promise<void> => {
            onSeek();
            return scene.seekShot!(shot, time, seconds);
          },
        }),
  };
}
