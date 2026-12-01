import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { motionHumanTiming } from "../../../../../packages/motions/src/compose/internal/motionHumanTiming";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** The reach to a cup's handle and its width, metres. */
const REACH: number = 0.45;
const HANDLE: number = 0.03;

/**
 * The phase builder lays a reach to a contact and back on one clock at the
 * performer's manner, read by the contact's names.
 *
 * Scenarios:
 *
 * 1. A wait, an aimed approach, a hold and an aimed release lay out the
 *    instants `start`, `approach`, `contact`, `release` and `end` in that
 *    order, the wait and the hold keeping their seconds.
 * 2. Under the neutral manner, the aimed approach and release each take the
 *    performer's own time for an aimed movement of that reach to that target,
 *    at a novice's skill and at an elite's.
 * 3. Progress between two instants is minimum-jerk: 0 at the opening, 1 at
 *    the close and one half at the midpoint, with uniform progress beside it.
 * 4. The events name `approach`, `contact` and `release` at the shares of the
 *    phrase's own `strokeStart`, `stroke` and `strokeEnd`.
 * 5. With no wait and no hold, the approach opens at the action's start and the
 *    release at the contact, both aimed phases still taking the aimed time.
 * 6. Each named pause (`none`, `brief`, `beat`, `long`) is its timing table's
 *    seconds, `none` none at all and each longer than the one before.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the instants, the aimed time, the progress and the events.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the phases from a performer's context and reads their instants, progress and events.
 * @evidence contracts/development/testing.md#independent-expectations The aimed time is the performer's own aimed time for the reach and the handle (`AutoMovieMotionHumanVariation.accuracy`); minimum-jerk progress is one half at a window's midpoint by its symmetry.
 */
export async function test_motions_authoring_phases(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const spec: IAutoMovieMotionHumanPhases.ISpec = {
    wait: 0.2,
    approach: { type: "aimed", reach: REACH, target: HANDLE },
    hold: 0.5,
  };

  for (const level of ["novice", "elite"] as const) {
    const context = {
      ...motionActionContext(body, {}),
      skill: HumanSkill.resolve({ type: "level", level }, "unit"),
    };
    // The performer's own aimed time for the reach and the handle.
    const aimed: number = AutoMovieMotionHumanVariation.accuracy(context, {
      distance: REACH,
      target: HANDLE,
    }).seconds;
    const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      spec,
    );
    const at = (instant: IAutoMovieMotionHumanPhases.Instant): number =>
      phases.at(instant);
    TestValidator.predicate(
      `${level}: the instants lie in order, the wait and the hold kept`,
      at("start") === 0 &&
        nclose(at("approach"), 0.2) &&
        at("approach") < at("contact") &&
        nclose(at("release") - at("contact"), 0.5) &&
        at("release") < at("end") &&
        nclose(at("end"), phases.duration),
    );
    TestValidator.predicate(
      `${level}: the aimed approach and release take the performer's aimed time`,
      nclose(at("contact") - at("approach"), aimed) &&
        nclose(at("end") - at("release"), aimed),
    );
    const middle: number = (at("approach") + at("contact")) / 2;
    TestValidator.predicate(
      `${level}: progress is minimum-jerk between two instants`,
      phases.share("approach", "contact", at("approach")) === 0 &&
        phases.share("approach", "contact", at("contact")) === 1 &&
        nclose(phases.share("approach", "contact", middle), 0.5) &&
        nclose(phases.linear("approach", "contact", middle), 0.5) &&
        phases.share("approach", "contact", at("approach") + 0.1 * (at("contact") - at("approach"))) <
          phases.linear("approach", "contact", at("approach") + 0.1 * (at("contact") - at("approach"))),
    );
    const events = phases.events();
    const share = (name: string): number | undefined =>
      events.find((event) => event.name === name)?.share;
    TestValidator.predicate(
      `${level}: the contact events lie at the phrase's own shares`,
      share("approach") === share("strokeStart") &&
        share("contact") === share("stroke") &&
        share("release") === share("strokeEnd") &&
        share("contact") !== undefined,
    );

    // With no wait and no hold the approach opens the action and the
    // release opens at the contact.
    const bare: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      { approach: { type: "aimed", reach: REACH, target: HANDLE } },
    );
    TestValidator.predicate(
      `${level}: no wait and no hold put the approach at the start and the release at the contact`,
      bare.at("approach") === 0 &&
        bare.at("release") === bare.at("contact") &&
        nclose(bare.at("contact"), aimed) &&
        nclose(bare.at("end") - bare.at("release"), aimed),
    );
  }

  const PAUSES = ["none", "brief", "beat", "long"] as const;
  const pauses: number[] = PAUSES.map(AutoMovieMotionHumanPhases.pause);
  TestValidator.predicate(
    "a named pause is its timing table's seconds, none 0 and each longer than the last",
    PAUSES.every(
      (name: (typeof PAUSES)[number], i: number): boolean =>
        pauses[i] === motionHumanTiming.PAUSES[name],
    ) &&
      pauses[0] === 0 &&
      pauses.every((s: number, i: number): boolean => i === 0 || s > pauses[i - 1]!),
  );
}
