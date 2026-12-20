import { AutoMovieCoreRenderMeasure } from "@automovie/core";
import { AutoMovieFilmRenderSemanticMask } from "@automovie/film";
import assert from "node:assert/strict";
import { IAutoMovieRenderInventory, type IAutoMovieRenderSubject } from "@automovie/interface";

/**
 * Derive a semantic mask and measure its exact subject without changing the
 * caller's records.
 */
export function measureRenderBudgetSubject(
  subject: IAutoMovieRenderSubject,
): IAutoMovieRenderInventory {
  const mask = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask(subject);
  assert.ok(mask.success, JSON.stringify(mask));
  const inventory = AutoMovieCoreRenderMeasure.measureAutoMovieRenderInventory({
    subject,
    mask: mask.value,
  });
  assert.ok(inventory.success, JSON.stringify(inventory));
  return inventory.value;
}
