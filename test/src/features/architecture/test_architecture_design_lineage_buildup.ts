import {
  AutoMovieEngineBuildup,
  AutoMovieEngineDesignLineage,
} from "@automovie/engine";
import type {
  IAutoMovieBuildup,
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhaseState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { renovationLineage } from "../internal/lineageFixtures";
import { throwsError } from "../internal/throwsError";

/**
 * A design lineage's construction plan reads as the build-up a film shows: its
 * deterministic phase schedule as stages, and the lifecycles of drawn subjects
 * as parts.
 *
 * Scenarios:
 *
 * 1. Under `element` and `fixture` the renovation lineage gives its six phases in
 *    schedule order with their labels, and six parts in subject order, the
 *    material layer, opening, space and asset subjects left out.
 * 2. At `strip` the shoring, installed by the earlier sibling `shore`, still
 *    stands, and the demolished south wall is gone; the snapshot reads the same
 *    shoring as `pending` there, because `shore` is not a prerequisite of
 *    `strip`.
 * 3. At every other phase each part's presence equals the snapshot's.
 * 4. A graph holding no subject of the lineage is refused.
 */
export function test_architecture_design_lineage_buildup(): void {
  const lineage: IAutoMovieDesignLineage = renovationLineage();
  const buildup: IAutoMovieBuildup =
    AutoMovieEngineDesignLineage.designLineageBuildup(lineage, [
      "element",
      "fixture",
    ]);

  // 1. Stages and parts.
  TestValidator.equals(
    "stages follow the schedule with their labels",
    buildup.stages,
    [
      { id: "survey", label: "survey" },
      { id: "shore", label: "temporary shoring" },
      { id: "strip", label: "demolition" },
      { id: "structure", label: "structure" },
      { id: "services", label: "services" },
      { id: "finishes", label: "finishes" },
    ],
  );
  TestValidator.equals(
    "parts are the drawn subjects' lifecycles",
    buildup.parts,
    [
      { pattern: "door-leaf", enters: "structure", leaves: null },
      { pattern: "pendant-lamp", enters: "finishes", leaves: null },
      { pattern: "shoring-frame", enters: "shore", leaves: "structure" },
      { pattern: "wall-north", enters: null, leaves: null },
      { pattern: "wall-south", enters: null, leaves: "strip" },
      { pattern: "wall-west", enters: null, leaves: null },
    ],
  );

  // Presence per part from the build-up and from the snapshot.
  function film(phase: string): Record<string, boolean> {
    return Object.fromEntries(
      buildup.parts.map((part: IAutoMovieBuildup.IPart): [string, boolean] => [
        part.pattern,
        AutoMovieEngineBuildup.resolve(buildup, phase).present.includes(part),
      ]),
    );
  }
  function snapshot(phase: string): Record<string, boolean> {
    return Object.fromEntries(
      AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(lineage, phase)
        .states.filter((state: IAutoMovieDesignPhaseState): boolean =>
          buildup.parts.some(
            (part: IAutoMovieBuildup.IPart): boolean =>
              part.pattern === state.subject,
          ),
        )
        .map((state: IAutoMovieDesignPhaseState): [string, boolean] => [
          state.subject,
          state.presence === "present",
        ]),
    );
  }

  // 2. The schedule keeps a completed sibling branch standing.
  TestValidator.equals("what stands after the demolition", film("strip"), {
    "door-leaf": false,
    "pendant-lamp": false,
    "shoring-frame": true,
    "wall-north": true,
    "wall-south": false,
    "wall-west": true,
  });
  TestValidator.equals(
    "the snapshot leaves the sibling's shoring pending",
    snapshot("strip")["shoring-frame"],
    false,
  );

  // 3. Elsewhere the two agree.
  for (const phase of ["survey", "shore", "structure", "services", "finishes"])
    TestValidator.equals(
      `${phase} agrees with the snapshot`,
      film(phase),
      snapshot(phase),
    );

  // 4. A misspelt graph.
  TestValidator.predicate(
    "a graph without subjects is refused",
    throwsError(
      () =>
        AutoMovieEngineDesignLineage.designLineageBuildup(lineage, [
          "element",
          "elements",
        ]),
      'no subject in graph "elements"',
    ),
  );
}
