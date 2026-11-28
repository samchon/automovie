import { AutoMovieEngineViewSection } from "@automovie/engine";
import type { IAutoMovieViewSection } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineViewSection.fault` judges a bare section's source, not its
 * unmeasured girth.
 *
 * Scenarios:
 *
 * 1. A bare 40 by 30 mm ellipse box at the ellipse shoulder keeps its documented
 *    zero girth and zero diagonals, and `fault` admits it: the source is
 *    finite, convex and inside its supports.
 * 2. The same box prepared fully (`of`) measures a positive finite girth, and
 *    `fault` admits it too.
 * 3. A measured section whose quadrature admitted no finite length (girth
 *    Infinity) is refused by its arclength premise, while the same source with
 *    the bare zero girth is admitted.
 * 4. A bare section with a shoulder of 1.5, outside (0, 1), keeps its source
 *    fault, so skipping the unmeasured girth does not admit a broken source.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the bare contract (unmeasured zero measures), the measured girth premise and the source premises that still apply.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares actual bare and full sections and reads the public diagnostic on each, including a measured section with no admitted girth.
 * @evidence contracts/development/testing.md#independent-expectations An ellipse is convex and touches its supports, so its source has no fault; a positive girth is the perimeter's sign; the zero and Infinity girths are the documented unmeasured and unadmitted values.
 */
export function test_engine_geometry_view_section_bare_fault(): void {
  const box: IAutoMovieViewSection.IBox = { extents: [20, 15, 20, 15] };
  const e: number = AutoMovieEngineViewSection.ELLIPSE;
  const shoulders: [number, number, number, number] = [e, e, e, e];

  // 1.
  const bare: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.bare(
    box,
    shoulders,
  );
  TestValidator.equals("bare girth is unmeasured", bare.girth, 0);
  TestValidator.equals(
    "bare diagonals are unmeasured",
    bare.diagonals,
    [0, 0, 0, 0],
  );
  TestValidator.equals(
    "a bare ellipse source is admitted",
    AutoMovieEngineViewSection.fault(bare),
    null,
  );

  // 2.
  const full: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.of(
    box,
    shoulders,
  );
  TestValidator.predicate(
    "a full section measures a positive finite girth",
    full.girth > 0 && full.girth !== Infinity,
  );
  TestValidator.equals(
    "a full ellipse section is admitted",
    AutoMovieEngineViewSection.fault(full),
    null,
  );

  // 3.
  TestValidator.predicate(
    "an unadmitted measured girth is refused",
    AutoMovieEngineViewSection.fault({ ...full, girth: Infinity })?.includes(
      "no admitted finite quadrature",
    ) === true,
  );
  TestValidator.equals(
    "the same source unmeasured is admitted",
    AutoMovieEngineViewSection.fault({ ...full, girth: 0 }),
    null,
  );

  // 4.
  TestValidator.predicate(
    "a broken bare source keeps its fault",
    AutoMovieEngineViewSection.fault(
      AutoMovieEngineViewSection.bare(box, [1.5, e, e, e]),
    ) !== null,
  );
}
