import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The phase builder refuses phases it cannot lay out as `parameter`
 * refusals on the axis at fault, each with one repair, whatever the seed.
 *
 * Scenarios, each at two seeds:
 *
 * 1. A reach with every length 0 is refused on `spec`; a negative hold on
 *    `spec.hold`, accepting 0 s and more; an added name `release` for the
 *    contact on `spec.names.contact`.
 * 2. A sequence repeating a name is refused on that phase's `phases[i].name`,
 *    one naming `end` on its own, and a negative length on
 *    `phases[i].length`.
 * 3. An influence closing at or before its opening is refused on `end`,
 *    accepting seconds after the opening; ramps longer than the window on
 *    `rise`, accepting up to the window less the fall; a peak of 1.2 on
 *    `peak`, accepting 0 to 1.
 * 4. Every refusal's fix is one sentence.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each refused axis, its feasible range and the repair.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the builder with each faulty input and reads the refusal's fields.
 * @evidence contracts/development/testing.md#independent-expectations The axes and ranges are read from the inputs: the fall's default is 0.1 of the window, so a rise may take at most 0.9 of it.
 */
export async function test_motions_authoring_phases_refusal(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  for (const seed of ["unit", "other"]) {
    const context = motionActionContext(body, {}, { seed });
    function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
      try {
        run();
      } catch (error: unknown) {
        if (error instanceof AutoMovieMotionHumanRefusal) return error;
        throw error;
      }
      return null;
    }
    function refused(
      title: string,
      run: () => unknown,
      axis: string,
      feasible?: IAutoMovieMotionHumanRefusal.IFeasible,
    ): void {
      const found: IAutoMovieMotionHumanRefusal | null = refusal(run);
      TestValidator.predicate(
        `${seed}: ${title}`,
        found !== null &&
          found.kind === "parameter" &&
          found.axis === axis &&
          (feasible === undefined ||
            JSON.stringify(found.feasible) === JSON.stringify(feasible)) &&
          found.fix.length > 0 &&
          !found.fix.includes(". "),
      );
    }

    refused(
      "a reach of no length",
      () => AutoMovieMotionHumanPhases.of(context, { approach: 0 }),
      "spec",
    );
    refused(
      "a negative hold",
      () =>
        AutoMovieMotionHumanPhases.of(context, { approach: 0.5, hold: -0.1 }),
      "spec.hold",
      { kind: "range", minimum: 0, maximum: null, unit: "s" },
    );
    refused(
      "an added name that repeats an instant",
      () =>
        AutoMovieMotionHumanPhases.of(context, {
          approach: 0.5,
          names: { contact: "release" },
        }),
      "spec.names.contact",
    );
    refused(
      "a repeated phase name",
      () =>
        AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "lift", length: 0.4 },
            { name: "hold", length: 0.5 },
            { name: "lift", length: 0.4 },
          ],
        }),
      "phases[2].name",
    );
    refused(
      "a reserved phase name",
      () =>
        AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "end", length: 0.4 }],
        }),
      "phases[0].name",
    );
    refused(
      "a negative phase length",
      () =>
        AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "lift", length: 0.4 },
            { name: "hold", length: -0.5 },
          ],
        }),
      "phases[1].length",
    );

    const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      { delay: 0.2, approach: 0.6, hold: 0.5, release: 0.4 },
    );
    const from: number = phases.time("approach");
    const window: number = phases.time("release") - from;
    TestValidator.predicate(
      `${seed}: the influence opens after the start`,
      phases.time("start") < from,
    );
    refused(
      "an influence closing before it opens",
      () =>
        phases.influence({
          start: "approach",
          end: "start",
        }),
      "end",
      {
        kind: "range",
        minimum: from,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
    );
    refused(
      "an influence closing when it opens",
      () => phases.influence({ start: "approach", end: "approach" }),
      "end",
      {
        kind: "range",
        minimum: from,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
    );
    refused(
      "ramps longer than the window",
      () =>
        phases.influence({
          start: "approach",
          end: "release",
          rise: window,
        }),
      "rise",
      {
        kind: "range",
        minimum: 0,
        maximum: window - 0.1 * window,
        unit: "s",
      },
    );
    refused(
      "a peak above 1",
      () =>
        phases.influence({
          start: "approach",
          end: "release",
          peak: 1.2,
        }),
      "peak",
      { kind: "range", minimum: 0, maximum: 1, unit: "" },
    );
  }
}
