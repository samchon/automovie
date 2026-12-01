import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRelayPass,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandover,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * A relay pass, both roles over two runs along +Z, signals the exchange only
 * where the hands meet.
 *
 * Scenarios, two m-average runners starting together at a run's pace along +Z
 * under one seed, the incoming runner `a` behind the outgoing runner `b` on
 * one line, the pass mimed (no baton) at film second 1.5 with both right
 * hands, the hand the incoming role reads on its partner:
 *
 * 1. With the runners 0.5 m apart, the pass plans and both roles publish
 *    `ready`, `pass` and `relax`, `pass` at 1.5 s for both.
 * 2. With the runners 3 m apart, the incoming role refuses on `at` as a
 *    `reach` refusal whose reachable range ends at the arm's length, so no
 *    exchange is signalled where the hands cannot meet.
 */
export async function test_motions_handling_relay_pass(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  // 1. Within reach.
  const near: AutoMovieMotionHumanPerformance = stage(body, 0.5);
  near.bones("a", AT);
  for (const subject of ["a", "b"]) {
    const entry: IAutoMovieScheduleEntry = near.schedule.entries.find(
      (scheduled: IAutoMovieScheduleEntry): boolean =>
        scheduled.subject === subject &&
        scheduled.intent.capability === "relayPass",
    )!;
    const names: string[] = (entry.events ?? []).map(
      (event: IAutoMovieScheduleCue): string => event.name,
    );
    TestValidator.predicate(
      `${subject} publishes the pass's instants`,
      ["ready", "pass", "relax"].every((name: string): boolean =>
        names.includes(name),
      ),
    );
    TestValidator.predicate(
      `${subject} passes at 1.5 s`,
      nclose(
        entry.events!.find(
          (event: IAutoMovieScheduleCue): boolean => event.name === "pass",
        )!.seconds,
        AT,
        1e-9,
      ),
    );
  }

  // 2. Out of reach.
  let refusal: AutoMovieMotionHumanRefusal | undefined;
  try {
    // The pass is judged as the performance is prepared, by its first read.
    stage(body, 3).bones("a", AT);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) refusal = error;
    else throw error;
  }
  TestValidator.predicate(
    "an out-of-reach pass is refused on at",
    refusal !== undefined &&
      refusal.kind === "reach" &&
      refusal.axis === "at" &&
      refusal.feasible?.kind === "range" &&
      nclose(
        refusal.feasible.maximum ?? Number.NaN,
        body.measure.upperArm + body.measure.forearm,
        1e-9,
      ),
  );
}

/* The film second both roles pass at. */
const AT: number = 1.5;


/* Two runners `gap` metres apart, the relay pass over both runs. */
function stage(
  body: IAutoMovieMotionHumanBody,
  gap: number,
): AutoMovieMotionHumanPerformance {
  function pass(
    role: IAutoMovieMotionHumanRelayPass.IParams["role"],
    partner: string,
  ): IAutoMovieMotionHumanRelayPass.IParams {
    return { role, partner, at: AT, hand: "right" };
  }
  const composition: IAutoMovieComposition = {
    type: "parallel",
    parts: [
      AutoMovieMotionHumanChain.subject("b")
        .run({ to: { x: 0, y: 0, z: gap + 12 } })
        .over((overlay) =>
          overlay.registered("relayPass", pass("outgoing", "a")),
        ).node,
      AutoMovieMotionHumanChain.subject("a")
        .run({ to: { x: 0, y: 0, z: 12 } })
        .over((overlay) =>
          overlay.registered("relayPass", pass("incoming", "b")),
        ).node,
    ],
  };
  return new AutoMovieMotionHumanPerformance({
    seed: "relay",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
      {
        subject: "b",
        body,
        at: { x: 0, y: 0, z: gap },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    laws: [
      AutoMovieMotionHumanHandover.relayPass as IAutoMovieMotionHumanActionLaw,
    ],
    composition,
  });
}
