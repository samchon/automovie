import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { RENDER_PASSES } from "../render-passes/RENDER_PASSES";
import { INSPECTION_TEXTS } from "./INSPECTION_TEXTS";

/**
 * Every key `parseInspectionRequest` reads of any subject, in the order its
 * table lists them, with the built-in passes that take settings after `shade`.
 */
export const INSPECTION_KEYS: readonly string[] = Object.keys(
  INSPECTION_TEXTS,
).flatMap((key: string): string[] =>
  key === "shade"
    ? [
        key,
        ...RENDER_PASSES.filter(
          (pass: IAutoMovieRenderPass): boolean => pass.parameters.length !== 0,
        ).map((pass: IAutoMovieRenderPass): string => pass.id),
      ]
    : [key],
);
