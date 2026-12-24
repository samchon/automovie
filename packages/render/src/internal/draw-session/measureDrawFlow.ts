import type { IAutoMovieDrawFlowCall } from "@automovie/interface";

import type { IFlowFrame } from "../optical-flow/IFlowFrame";
import { createFlowState } from "../optical-flow/createFlowState";
import { measureForwardFlow } from "../optical-flow/measureForwardFlow";
import type { IDrawFlow } from "./IDrawFlow";
import type { ILoaded } from "./ILoaded";
import { queueDrawSubmission } from "./queueDrawSubmission";
import { readDrawFlowFrame } from "./readDrawFlowFrame";

/**
 * Measure one forward flow on the loaded page, in turn with its draw calls.
 *
 * Each second is placed and read once for consecutive calls: the second a
 * call ends at is kept, and the next call that starts there reuses it. The
 * kept second is dropped when the raster changes, and by `installDraw`'s
 * `speak` when the subject is handed new mouths. A delivery asks for the flow from a
 * frame right after drawing that frame's passes, so the placement it starts
 * from is the one standing, and the placement it ends at stands for the next
 * frame's passes.
 *
 * @returns The flow's little-endian float32 pairs.
 */
export function measureDrawFlow(
  loaded: ILoaded,
  call: IAutoMovieDrawFlowCall,
): Promise<Uint8Array> {
  return queueDrawSubmission(
    loaded,
    async (): Promise<{ readonly parts: Promise<Uint8Array> }> => {
      const flow: IDrawFlow = (loaded.flow ??= {
        state: createFlowState(),
        kept: undefined,
      });
      const kept: IDrawFlow.IKept | undefined = flow.kept;
      // Another raster or second places again.
      flow.kept = undefined;
      const now: IFlowFrame =
        kept !== undefined &&
        Object.is(kept.seconds, call.seconds) &&
        kept.frame.width === call.width &&
        kept.frame.height === call.height
          ? kept.frame
          : await readDrawFlowFrame(
              loaded,
              flow,
              call.seconds,
              call.width,
              call.height,
            );
      const next: IFlowFrame = await readDrawFlowFrame(
        loaded,
        flow,
        call.next,
        call.width,
        call.height,
        now,
      );
      flow.kept = { seconds: call.next, frame: next };
      // The placements moved under the stock inspection packet.
      loaded.inspection.clear();
      const values: Float32Array = measureForwardFlow(
        flow.state,
        loaded.renderer,
        now,
        next,
      );
      return {
        parts: Promise.resolve(
          new Uint8Array(values.buffer, values.byteOffset, values.byteLength),
        ),
      };
    },
  );
}
