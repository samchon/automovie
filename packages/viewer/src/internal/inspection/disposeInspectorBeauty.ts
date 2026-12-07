import type { IInspectorBeauty } from "./IInspectorBeauty";

/**
 * Release the beauty picture's response stage, then its indirect stage.
 */
export function disposeInspectorBeauty(beauty: IInspectorBeauty): void {
  beauty.response.dispose();
  beauty.indirect.dispose();
}
