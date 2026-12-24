import type {
  IAutoMovieDrawMovementCall,
  IAutoMovieDrawMovementResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import type { IMovingFrameChoice } from "../capture-host/IMovingFrameChoice";
import { chooseMovingFrame } from "../capture-host/chooseMovingFrame";
import { readPicturePoints } from "../capture-host/readPicturePoints";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import type { ILoaded } from "./ILoaded";
import { queueDrawSubmission } from "./queueDrawSubmission";
import { readFilmPlacement } from "./readFilmPlacement";

/**
 * Choose frames of the loaded subject by their way on the film picture, in
 * turn with its draw calls. Each frame is placed as its picture would be, and
 * nothing is drawn.
 */
export function chooseDrawMovement(
  loaded: ILoaded,
  call: IAutoMovieDrawMovementCall,
): Promise<IAutoMovieDrawMovementResult> {
  return queueDrawSubmission(
    loaded,
    async (): Promise<{
      readonly parts: Promise<IAutoMovieDrawMovementResult>;
    }> => {
      const { width, height }: IAutoMovieDrawMovementCall = call;
      const [first, last]: [number, number] = call.frames;
      function read(
        frame: number,
      ): Promise<AutoMovieRenderCapture.IPicturePoints> {
        return readFilmPlacement(
          loaded,
          withFrameGrid(call.fps, (grid): number => grid.seconds(frame)),
          width,
          height,
          (camera: THREE.Camera): AutoMovieRenderCapture.IPicturePoints =>
            readPicturePoints(loaded.scene.scene, camera, width / height),
        );
      }

      const from: AutoMovieRenderCapture.IPicturePoints = await read(
        call.chosen,
      );
      const choice: IMovingFrameChoice = {
        chosen: call.chosen,
        from,
        previous: first - 1 > call.chosen ? await read(first - 1) : from,
        largestStep: 0,
      };
      const frames: number[] = [];
      for (let frame: number = first; frame <= last; ++frame) {
        const chosen: number | null = chooseMovingFrame(
          choice,
          call,
          frame,
          await read(frame),
        );
        if (chosen !== null) frames.push(chosen);
      }
      // The placement moved under the stock inspection packet.
      loaded.inspection.clear();
      return { parts: Promise.resolve({ frames }) };
    },
  );
}
