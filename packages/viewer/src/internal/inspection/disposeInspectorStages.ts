import type { IInspectorStages } from "./IInspectorStages";
import { releaseInspectorSteps } from "./releaseInspectorSteps";

/**
 * Release every stage of the inspector's pictures, even when the release of an
 * earlier one fails.
 */
export function disposeInspectorStages(stages: IInspectorStages): void {
  releaseInspectorSteps([
    (): void => stages.film?.dispose(),
    (): void => stages.display.dispose(),
    (): void => stages.shade.dispose(),
  ]);
}
