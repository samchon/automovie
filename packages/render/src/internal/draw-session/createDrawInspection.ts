import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IReuseDrawInspection } from "./IReuseDrawInspection";
import type { IStoredDrawInspection } from "./IStoredDrawInspection";
import { observePlacedInspection } from "./observePlacedInspection";

/** Keep one packet across adjacent completed calls on a single draw page. */
export function createDrawInspection(): {
  begin(): IDrawInspection;
  clear(): void;
} {
  let last: IStoredDrawInspection | undefined;
  function clear(): void {
    last = undefined;
  }
  return {
    clear,
    begin: (): IDrawInspection => {
      const previous: IStoredDrawInspection | undefined = last;
      clear();
      let next: IStoredDrawInspection | undefined;
      return {
        observe: (subject, seconds, mode, raster, byShot, placed, beforeRestore) =>
          observePlacedInspection(subject, seconds, mode, raster, byShot, {
            previous,
            placed,
            beforeRestore,
            remember: (packet: IStoredDrawInspection): void => {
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
