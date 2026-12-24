import type { IAutoMovieMaterial, IAutoMovieModel } from "@automovie/interface";
import { boxModel } from "../engine/boxModel";
import { material } from "./material";

/**
 * Five one-box numerical models resolving the tower, prop and window
 * references.
 */
export function modelsFixture(): IAutoMovieModel[] {
  const stone: IAutoMovieMaterial = material("stone", "textures/stone.png");
  const oak: IAutoMovieMaterial = material("oak");
  return [
    boxModel({ id: "wall-model", materials: [stone] }),
    boxModel({ id: "door-model", materials: [oak] }),
    boxModel({ id: "slab-model", materials: [stone] }),
    boxModel({ id: "prop-model", materials: [oak] }),
    boxModel({ id: "window-model", materials: [oak] }),
  ];
}
