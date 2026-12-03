import { AutoMovieEngineBuildup } from "@automovie/engine";
import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/throwsError";

/** A set dressed in three stages, with a part standing before and one leaving. */
const DRESSING: IAutoMovieBuildup = {
  stages: [
    { id: "floor", label: "floor" },
    { id: "large", label: "large furniture" },
    { id: "props", label: "props" },
  ],
  parts: [
    { pattern: "walls", enters: null, leaves: null },
    { pattern: "rug", enters: "floor", leaves: null },
    { pattern: "dust-sheet", enters: "floor", leaves: "props" },
    { pattern: "sofa", enters: "large", leaves: null },
    { pattern: "old-crate", enters: null, leaves: "large" },
    { pattern: "lamp", enters: "props", leaves: null },
  ],
};

/**
 * The build-up resolver answers what stands once each stage completes, from
 * stage positions alone, and refuses a malformed build-up before answering.
 *
 * Scenarios:
 *
 * 1. At `floor` the walls, the crate that predates the work, the rug and the dust
 *    sheet stand; the sofa and the lamp have not entered.
 * 2. At `large` the crate is gone and the sofa stands.
 * 3. At `props` the dust sheet is gone and the lamp stands; every part lands in
 *    exactly one list, in input order, as the input record.
 * 4. A stage declared twice, a part naming an undeclared stage, a part leaving at
 *    the stage it enters, and an undeclared asked stage each throw naming the
 *    cause.
 */
export function test_engine_buildup_resolve(): void {
  function patterns(state: IAutoMovieBuildupState): [string[], string[]] {
    return [
      state.present.map(
        (part: IAutoMovieBuildup.IPart): string => part.pattern,
      ),
      state.absent.map((part: IAutoMovieBuildup.IPart): string => part.pattern),
    ];
  }

  // 1. The first stage.
  const floor: IAutoMovieBuildupState = AutoMovieEngineBuildup.resolve(
    DRESSING,
    "floor",
  );
  TestValidator.equals(
    "floor stage and index",
    [floor.stage.id, floor.index],
    ["floor", 0],
  );
  TestValidator.equals("what stands after the floor", patterns(floor), [
    ["walls", "rug", "dust-sheet", "old-crate"],
    ["sofa", "lamp"],
  ]);

  // 2. A part that predates the work leaves.
  TestValidator.equals(
    "what stands after the large furniture",
    patterns(AutoMovieEngineBuildup.resolve(DRESSING, "large")),
    [
      ["walls", "rug", "dust-sheet", "sofa"],
      ["old-crate", "lamp"],
    ],
  );

  // 3. A part that entered leaves; records are the inputs.
  const props: IAutoMovieBuildupState = AutoMovieEngineBuildup.resolve(
    DRESSING,
    "props",
  );
  TestValidator.equals("what stands after the props", patterns(props), [
    ["walls", "rug", "sofa", "lamp"],
    ["dust-sheet", "old-crate"],
  ]);
  TestValidator.predicate(
    "present parts are the input records",
    props.present[0] === DRESSING.parts[0] &&
      props.stage === DRESSING.stages[2],
  );

  // 4. Refusals.
  TestValidator.predicate(
    "a stage declared twice",
    throwsError(
      () =>
        AutoMovieEngineBuildup.resolve(
          {
            stages: [...DRESSING.stages, { id: "floor", label: "again" }],
            parts: [],
          },
          "floor",
        ),
      'stage "floor" is declared twice',
    ),
  );
  TestValidator.predicate(
    "a part naming an undeclared stage",
    throwsError(
      () =>
        AutoMovieEngineBuildup.resolve(
          {
            stages: DRESSING.stages,
            parts: [{ pattern: "vase", enters: "dressing", leaves: null }],
          },
          "floor",
        ),
      ['"vase"', 'undeclared stage "dressing"'],
    ),
  );
  TestValidator.predicate(
    "a part leaving where it enters",
    throwsError(
      () =>
        AutoMovieEngineBuildup.resolve(
          {
            stages: DRESSING.stages,
            parts: [{ pattern: "tarp", enters: "large", leaves: "large" }],
          },
          "props",
        ),
      ['"tarp"', "does not come after"],
    ),
  );
  TestValidator.predicate(
    "an undeclared asked stage",
    throwsError(
      () => AutoMovieEngineBuildup.resolve(DRESSING, "garden"),
      'no stage "garden"',
    ),
  );
}
