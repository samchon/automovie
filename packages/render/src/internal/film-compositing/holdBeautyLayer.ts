import type { IDrawBeauty } from "./IDrawBeauty";
import { holdTransitionDisplay } from "./holdTransitionDisplay";

/** Copy the canvas picture of one transition layer into `slot`. */
export function holdBeautyLayer(beauty: IDrawBeauty, slot: number): void {
  holdTransitionDisplay(beauty.displays, beauty.renderer, slot);
}
