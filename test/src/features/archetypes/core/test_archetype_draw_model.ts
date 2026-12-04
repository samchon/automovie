import { test_archetype_draw_model as verify } from "../../../../../packages/archetypes/src/core/test_archetype_draw_model.test";

/**
 * A model is one of a variant's read models on a named axis, given or picked
 * whole with its figures; each axis draws on its own stream, a dependent axis
 * picks among the models an earlier pick admits, and a variant without models
 * has none.
 *
 * Scenarios:
 *
 * 1. A model given is kept with its figures; with no seed the first model is
 *    picked; the same seed gives the same model on every call; over 200 seeds
 *    every pick is one model with exactly its figures, and both models are
 *    picked.
 * 2. Two axes of one producer pick on their own streams: over 200 seeds their
 *    picks do not always agree.
 * 3. A dependent axis filtered by the first pick (heights no greater than a size's
 *    length) only ever picks an admitted model, and over 200 seeds picks each
 *    admitted model.
 * 4. A variant without models, absent or empty, gives no name and no figures; a
 *    model given to it, and an unlisted model given to a variant with models,
 *    are refused with kind `parameter` on the axis.
 * 5. A fixed dimension the picked model supplies (its length) is refused with kind
 *    `parameter` on that dimension, given or picked; a fixed dimension it lacks
 *    (a height) is left to the producer's band, and the model is still picked.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines independent catalogue axes, a dependent filter, absent models and fixed-figure conflicts.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the selected model and its numeric figures through `model`. Explicit, seedless and seeded routes distinguish default order, atomically returned figures, allowed-size filtering and refusals on a fixed catalogue figure.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's literal catalogue names and figure pairs. A repeat of each seed must select the same whole entry. Sweeping 200 seeds checks every allowed name and distinguishes independent axes from a shared draw.
 */
export function test_archetype_draw_model(): void {
  verify();
}
