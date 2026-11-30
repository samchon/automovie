import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * An act with no parts retains its base's native posture phases.
 *
 * Scenarios:
 *
 * 1. The new binding points at the act's posture and keeps the base's phase
 *    samples, while preparation, the event list and foot contacts stay owned by
 *    the ordinary act.
 * 2. An act with a part uses its composed posture, even if the part has no writer.
 *    A binding from another posture cannot stand in for this one.
 */
export async function test_motions_authoring_prepared_base(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "steady", length: 1, fixed: true }],
    });
  const entry: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanBase.entered(context, { phases });
  let preparations: number = 0;
  const base: IAutoMovieMotionHumanActionPlan = {
    ...entry,
    prepare: () => {
      ++preparations;
    },
    playback: {
      body,
      original: entry.posture,
      ready: true,
      source: {
        mode: "posture",
        phases: [
          {
            from: 0,
            to: 1,
            sample: (t: number) => ({ posture: entry.posture(t) }),
          },
        ],
      },
    },
  };
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, {
      base,
      phases,
      parts: [],
      decisive: "steady",
    });
  plan.prepare?.();
  const sample = plan.playback?.source.phases[0]?.sample(0.5);
  TestValidator.predicate(
    "the composed plan has its own copy of its base's native binding",
    sample !== undefined &&
      plan.playback !== base.playback &&
      plan.playback?.original === plan.posture &&
      vclose(sample.posture.root, plan.posture(0.5).root),
  );
  TestValidator.predicate(
    "act preparation, events and foot contacts still come through the composer",
    preparations === 1 &&
      plan.contact === "steady" &&
      plan.events.some((event) => event.name === "steady") &&
      plan.contacts.length === 2 &&
      plan.contacts.every((contact) => contact.kind === "plant"),
  );
  const withPart: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, {
      base,
      phases,
      parts: [AutoMovieMotionHumanAuthoring.part({})],
    });
  const replaced: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, {
      base: { ...base, posture: (seconds: number) => entry.posture(seconds) },
      phases,
      parts: [],
    });
  TestValidator.predicate(
    "a composed part and a replaced posture disable the binding",
    withPart.playback === undefined && replaced.playback === undefined,
  );
}
