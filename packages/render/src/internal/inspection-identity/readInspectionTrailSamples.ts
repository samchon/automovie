import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { sampleInspectionTrails } from "../diagnostic-overlays/sampleInspectionTrails";

/**
 * Sample world origins for the shallowest matching object paths. Await each
 * seek in time order and leave the scene at the final sample. Missing,
 * replaced or unmeasurable objects and changes in ancestor identity split
 * segments. A segment can describe stationary sampled origins. An empty or
 * invalid time set, more than 1,201 samples or 64 selected paths, an
 * unmatched path or a failed seek rejects.
 */
export function readInspectionTrailSamples(
  props: AutoMovieRenderInspection.ISampleTrailsProps,
): Promise<IAutoMovieInspectionTrail[]> {
  return sampleInspectionTrails({
    scene: props.scene,
    patterns: [props.pattern],
    times: props.times,
    seek: async (seconds: number): Promise<null> => {
      await props.seek(seconds);
      return null;
    },
  });
}
