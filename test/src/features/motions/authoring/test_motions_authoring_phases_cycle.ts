import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** The horse's stride period, seconds, and its phase at film second 0. */
const PERIOD: number = 0.8;
const OFFSET: number = 0.1;

/** The action's film start, seconds. */
const START: number = 0.3;

/**
 * A cycle span locks a phase to an entity's published cycle: it lasts until
 * the cycle, having reached its opening share, reaches its closing one, the
 * manner never varies it, and spans laid end to end stay on the cycle's
 * shares.
 *
 * Scenarios, beside a horse whose stride turns every 0.8 s with phase 0.1 at
 * film second 0, for an action starting at film second 0.3 (stride phase
 * 0.475):
 *
 * 1. A sequence of `rise` (shares 0.5 to 1) and `sit` (1 to 1.5) gives `rise`
 *    (1 − 0.475)·0.8 = 0.42 s and `sit` 0.4 s: `sit` opens at film second
 *    0.72, where the stride's phase is 0, and the action ends where it is
 *    0.5.
 * 2. After a moving 0.5 s `lead` phase, at a novice's and an elite's manner,
 *    `rise` and `sit` still close where the stride's phase is 0 and 0.5,
 *    whatever the lead's drawn length.
 * 3. A span closing at or before it opens is refused on
 *    `phases[0].length.to`; a context reading no entity, and a horse with no
 *    `canter` cycle, are refused as `participant` on `phases[0].length`.
 * 4. A cycle halted at the action's start, whose phase stays and whose period
 *    is unbounded, never reaches the closing share and is refused as
 *    `participant` on `phases[0].length`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the span's length, the lock under the manner and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds phases from a context whose entity reader publishes a constant-period cycle, and reads their instants and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The lengths are the share differences times the 0.8 s period, from the stride phase at the action's start computed by hand.
 */
export async function test_motions_authoring_phases_cycle(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const stride: IAutoMovieMotionCycle = {
    name: "stride",
    phase: (seconds: number): number => turns(seconds) - Math.floor(turns(seconds)),
    count: (seconds: number): number => Math.floor(turns(seconds)),
    period: (): number => PERIOD,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => [],
  };
  // A stride halted for good at the action's start: its phase stays and its
  // period is unbounded, so it never reaches another share.
  const halt: IAutoMovieMotionCycle = {
    name: "halt",
    phase: (): number => stride.phase(START),
    count: (): number => stride.count(START),
    period: (): number => Number.POSITIVE_INFINITY,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => [],
  };
  const reader: IAutoMovieMotionEntityReader = {
    entity: "horse",
    root: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    link: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    site: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    segment: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    rate: () => null,
    cycle: (name: string): IAutoMovieMotionCycle | undefined =>
      name === "stride" ? stride : name === "halt" ? halt : undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
  const context = (
    level: "novice" | "trained" | "elite",
    entity: boolean = true,
  ): IAutoMovieMotionHumanActionContext => ({
    ...motionActionContext(body, {}, { start: START }),
    skill: HumanSkill.resolve({ type: "level", level }, "unit"),
    ...(entity ? { entity: (): IAutoMovieMotionEntityReader => reader } : {}),
  });
  const span = (
    from: number,
    to: number,
    cycle: string = "stride",
  ): IAutoMovieMotionHumanPhases.Length => ({
    type: "cycle",
    entity: "horse",
    cycle,
    from,
    to,
  });
  // Whether the stride is at a share at an action second, across its wrap.
  const on = (seconds: number, share: number): boolean => {
    const gap: number = (((stride.phase(START + seconds) - share) % 1) + 1) % 1;
    return Math.min(gap, 1 - gap) < 1e-9;
  };

  const locked = AutoMovieMotionHumanPhases.sequence(context("trained"), {
    phases: [
      { name: "rise", length: span(0.5, 1) },
      { name: "sit", length: span(1, 1.5) },
    ],
  });
  TestValidator.predicate(
    "the spans last until the stride reaches their closing shares",
    nclose(locked.at("sit"), (1 - 0.475) * PERIOD) &&
      nclose(locked.duration - locked.at("sit"), 0.5 * PERIOD) &&
      on(locked.at("sit"), 0) &&
      on(locked.duration, 0.5),
  );

  for (const level of ["novice", "elite"] as const) {
    const led = AutoMovieMotionHumanPhases.sequence(context(level), {
      phases: [
        { name: "lead", length: 0.5 },
        { name: "rise", length: span(0.5, 1) },
        { name: "sit", length: span(1, 1.5) },
      ],
    });
    TestValidator.predicate(
      `${level}: the spans close on the stride's shares after a varied lead`,
      on(led.at("sit"), 0) &&
        on(led.duration, 0.5) &&
        nclose(led.duration - led.at("sit"), 0.5 * PERIOD),
    );
  }

  const refusal = (
    run: () => unknown,
  ): IAutoMovieMotionHumanRefusal | null => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
    return null;
  };
  const reversed = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context("trained"), {
      phases: [{ name: "rise", length: span(0.5, 0.5) }],
    }),
  );
  const alone = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context("trained", false), {
      phases: [{ name: "rise", length: span(0, 0.5) }],
    }),
  );
  const missing = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context("trained"), {
      phases: [{ name: "rise", length: span(0, 0.5, "canter") }],
    }),
  );
  const halted = refusal(() =>
    AutoMovieMotionHumanPhases.sequence(context("trained"), {
      phases: [{ name: "rise", length: span(0.5, 1, "halt") }],
    }),
  );
  TestValidator.predicate(
    "a span that does not close after it opens, an unreadable cycle and a halted one are refused",
    reversed?.kind === "parameter" &&
      reversed.axis === "phases[0].length.to" &&
      alone?.kind === "participant" &&
      alone.axis === "phases[0].length" &&
      missing?.kind === "participant" &&
      missing.axis === "phases[0].length" &&
      halted?.kind === "participant" &&
      halted.axis === "phases[0].length",
  );
}

/*
 * The horse's unwrapped stride turns at a film second.
 */
function turns(seconds: number): number {
  return OFFSET + seconds / PERIOD;
}
