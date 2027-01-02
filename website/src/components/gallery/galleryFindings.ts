import type { IAutoMovieError, IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

import type { IGalleryView } from "../../gallery/structures/IGalleryView";
import { describeFindings, previewFindings } from "../../stage/previewFindings";

/** What the gallery viewport says about a request or a mount. */
export interface IGalleryNotice {
  /** Whether a model is shown all the same. */
  readonly isShown: boolean;
  readonly summary?: string;
  readonly text: string;
}

/** Keep browser availability separate from the model's own findings. */
export function galleryMountFailure(error: unknown): IGalleryNotice {
  return {
    isShown: false,
    text: error instanceof Error ? error.message : String(error),
  };
}

/** Describe a build result: findings are shown beside a model, never as a mount failure. */
export function galleryResultNotice(
  result: IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>,
): IGalleryNotice | null {
  const view: IGalleryView | null = result.value;
  const findings: readonly IAutoMovieErrorBase[] = previewFindings(result);
  if (findings.length === 0 && view !== null) return null;
  return {
    isShown: view !== null,
    ...describeFindings(findings),
  };
}
