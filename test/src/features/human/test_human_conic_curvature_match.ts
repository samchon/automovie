import { AutoMovieEngineViewChain } from "@automovie/engine";
import { AutoMovieHumanConicSection } from "@automovie/human";
import type { IAutoMovieViewChain } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * The two conics at a closing anchor match their endpoint curvature through the
 * same positive-weight calculation as the interior pairs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cyclic junction and the conserved control triangles.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both source conic chains and measures their reported endpoint curvatures.
 * @evidence contracts/development/testing.md#independent-expectations The matched curvature is the geometric mean of the two original endpoint curvatures. The measured points and tangents remain identical.
 * @evidence contracts/development/testing.md#distinguishing-cases Checks a zero share and a full match at the anchor adjacent to the last arc.
 * @evidence contracts/development/testing.md#execution-ownership Uses a small analytic section in memory.
 */
export function test_human_conic_curvature_match(): void {
  const input: IAutoMovieViewChain.IInput = {
    points: [
      [3, 0],
      [0, 2],
      [-3, 0],
      [0, -2],
    ],
    tangents: [
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 0],
    ],
    shoulders: [0.45, 0.45, 0.5, 0.25],
  };
  const layout = AutoMovieHumanConicSection.limb(0);
  const original = AutoMovieEngineViewChain.of(input);
  const anchor = 3;
  TestValidator.equals(
    "zero share",
    AutoMovieHumanConicSection.matchShoulders(input, layout, anchor, 0),
    [0.5, 0.25],
  );
  const [first, last] = AutoMovieHumanConicSection.matchShoulders(
    input,
    layout,
    anchor,
    1,
  );
  const current = AutoMovieEngineViewChain.of({
    ...input,
    shoulders: [input.shoulders[0]!, input.shoulders[1]!, first, last],
  });
  TestValidator.equals("original chart", original.fault, null);
  TestValidator.equals("matched chart", current.fault, null);
  const prior = original.joins[anchor]!;
  const result = current.joins[anchor]!;
  const mean = Math.sqrt(prior.before * prior.after);
  TestValidator.predicate(
    "original curvature jump",
    Math.abs(prior.before - prior.after) > 0.1,
  );
  TestValidator.predicate(
    "matched before",
    Math.abs(result.before - mean) < 1e-10,
  );
  TestValidator.predicate(
    "matched after",
    Math.abs(result.after - mean) < 1e-10,
  );
  TestValidator.equals(
    "fixed control triangles",
    current.arcs.map(({ start, control, end }) => [start, control, end]),
    original.arcs.map(({ start, control, end }) => [start, control, end]),
  );
}
