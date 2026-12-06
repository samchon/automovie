import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPlay,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Keep the three pumps and selected rock-paper-scissors sign on a shared count.
 *
 * Scenarios:
 *
 * 1. Each rulebook sign arrives on the same fourth count across different
 *    hands and seeds. The pumping fist stays closed until presentation.
 * 2. Read the sign twice out of order and keep both entry foot plants.
 * 3. Refuse a hand holding a prop and a zero beat beside a free hand at 0.2 s.
 */
export async function test_motions_play_rock_paper_scissors_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const common: Omit<AutoMovieMotionHumanPlay.IRockPaperScissors, "side" | "sign"> = {
    beat: 0.2,
    hold: 0.3,
    flexion: 75,
    pump: 15,
  };
  const cases = [
    ["rock", "left", 55, 55],
    ["paper", "right", 0, 0],
    ["scissors", "left", 0, 55],
  ] as const;
  for (const [sign, side, firstTwo, ring] of cases) {
    const context = motionActionContext(
      body,
      { ...common, side, sign },
      { subject: side, offset: 3, seed: sign },
    );
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanPlay.rockPaperScissors(context);
    const cues = [
      ["pump1", 0.2],
      ["pump2", 0.4],
      ["pump3", 0.6],
      ["reveal", 1],
      ["relax", 1.3],
    ] as const;
    TestValidator.equals(
      "count order",
      plan.events.map(({ name }) => name),
      cues.map(([name]) => name),
    );
    for (const [name, time] of cues)
      TestValidator.predicate(
        name,
        nclose(plan.events.find((event) => event.name === name)!.time, time, 1e-9),
      );
    TestValidator.equals("decisive sign", plan.decisive, "reveal");
    TestValidator.predicate(
      "recovery ends at 1.5 s",
      nclose(plan.end, 1.5, 1e-9),
    );
    TestValidator.equals(
      "the feet keep their plants",
      plan.contacts.map(({ part }) => part),
      ["leftFoot", "rightFoot"],
    );
    TestValidator.predicate(
      "both contacts span the action",
      plan.contacts.every(
        ({ kind, start, end }) => kind === "plant" && start === 0 && end === 1,
      ),
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const signAt = (time: number): IAutoMovieMotionHumanPosture["joints"] =>
      read(time, []).joints;
    // WRPSA scissors extends the index and middle fingers and folds the ring.
    for (const time of [1.1, 0.6, 1.1]) {
      const joints: IAutoMovieMotionHumanPosture["joints"] = signAt(time);
      const extended: number = time < 1 ? 55 : firstTwo;
      TestValidator.predicate(
        `${sign} at ${time} s`,
        nclose(joints[`${side}IndexProximal`]![0], extended, 1e-6) &&
          nclose(joints[`${side}MiddleProximal`]![0], extended, 1e-6) &&
          nclose(joints[`${side}RingProximal`]![0], time < 1 ? 55 : ring, 1e-6),
      );
    }
  }
  const params: AutoMovieMotionHumanPlay.IRockPaperScissors = {
    ...common,
    side: "right",
    sign: "rock",
  };
  const occupied: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanPlay.rockPaperScissors(
        motionActionContext(body, params, { holds: { right: "cup" } }),
      ),
  );
  TestValidator.equals(
    "hand occupied",
    [occupied?.kind, occupied?.axis],
    ["affordance", "side"],
  );
  const zero: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanPlay.rockPaperScissors(
        motionActionContext(body, { ...params, beat: 0 }),
      ),
  );
  TestValidator.equals(
    "zero beat",
    [zero?.kind, zero?.axis],
    ["parameter", "beat"],
  );
}
