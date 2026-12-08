import type {
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePoseKeypointSidecar,
} from "@automovie/interface";

import { planPoseKeypointSidecar } from "../internal/capture-evidence/planPoseKeypointSidecar";
import { serializePoseKeypointSidecar } from "../internal/capture-evidence/serializePoseKeypointSidecar";

/** Public operations for Auto Movie Render Pose Keypoint Sidecar. */
export namespace AutoMovieRenderPoseKeypointSidecar {
  /** Plan the pose-keypoint sidecar for a production sequence. */
  export function plan(
    props: IAutoMoviePlanPoseKeypointSidecarProps,
  ): IAutoMoviePoseKeypointSidecar {
    return planPoseKeypointSidecar(props);
  }

  /**
   * Serialize a pose-keypoint sidecar for the host to write: JSON indented by two
   * spaces, properties in declaration order, ending with one newline.
   *
   * The same sidecar always serializes to the same text, and an absent
   * `atmosphere` writes no key, so a fogless scene's file matches one written
   * before that field existed.
   */
  export function render(
    sidecar: IAutoMoviePoseKeypointSidecar,
  ): string {
    return serializePoseKeypointSidecar(sidecar);
  }
}
