import type { IInspectorBeauty } from "./IInspectorBeauty";
import { releaseInspectorSteps } from "./releaseInspectorSteps";

/**
 * Release the beauty picture's response stage, then its indirect stage, even
 * when the first release fails.
 */
export function disposeInspectorBeauty(beauty: IInspectorBeauty): void {
  releaseInspectorSteps([
    (): void => beauty.response.dispose(),
    (): void => beauty.indirect.dispose(),
  ]);
}
