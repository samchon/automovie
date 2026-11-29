import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The base commands hold the base an act was entered on for the act's
 * phases, and refuse an act whose entry is on another base.
 *
 * Scenarios, on the average man and the smallest woman:
 *
 * 1. `entered` lasts the phases' duration, returns the entry posture itself
 *    at every second and reports the entry's supports over the whole act.
 * 2. `stand` lasts the phases' duration, keeps the entry heading, plants
 *    both feet over the whole act, and moves with the performer: standing
 *    1 m left and 2 m ahead moves its root by exactly that.
 * 3. Reads repeated, out of order and shuffled give the same posture at the
 *    same second.
 * 4. Each of `stand`, `seat`, `kneel` and `lie` on an entry of another base
 *    is refused as `base` on axis `base`, with the one base it accepts as the
 *    alternative and a one-sentence fix; each accepts its own base.
 * 5. `settle` holds the entry until it opens, reaches the posture placed by
 *    its frame (a quarter turn and a translation, computed by hand) when it
 *    closes, passes its one via point at the window's middle, leaves the
 *    entry at rest, and refuses a window that closes before it opens.
 * 6. `settle` with a body carried at a constant rate before it follows that
 *    body until it opens, leaves it without a jump in place or rate, fades
 *    its movement by the window's progress (half at the middle, computed by
 *    hand), and still reaches its posture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each held property and each refused entry.
 * @evidence contracts/development/testing.md#behavioral-verification Builds bases on typed synthetic contexts and reads the plans and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Durations come from the phases, the translation from the two stand points, and the accepted base from the command called.
 */
export async function test_motions_authoring_base(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body = await humanFixtureBody(name);
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { yaw: 30 },
    );
    const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      { approach: 0.5, hold: 0.3 },
    );

    // 1. The entered base.
    const entered: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanBase.entered(context, { phases });
    TestValidator.predicate(
      `${name}: the entered base lasts the phases`,
      nclose(entered.duration, phases.duration),
    );
    TestValidator.predicate(
      `${name}: the entered base holds the entry posture`,
      [0, phases.duration / 2, phases.duration].every(
        (s: number): boolean => entered.posture(s) === context.entry.posture,
      ),
    );
    TestValidator.equals(
      `${name}: the entered base stands on the entry's supports`,
      entered.contacts.map((c) => [c.part, c.from, c.to]),
      context.entry.supports.map((s) => [s.part, 0, 1]),
    );

    // 2. The standing base.
    const stood: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.stand(
      context,
      { phases },
    );
    TestValidator.predicate(
      `${name}: the standing base lasts the phases`,
      nclose(stood.duration, phases.duration),
    );
    TestValidator.predicate(
      `${name}: the standing base keeps the entry heading`,
      nclose(stood.posture(0).yaw, 30),
    );
    TestValidator.equals(
      `${name}: the standing base plants both feet throughout`,
      stood.contacts.map((c) => [c.part, c.kind, c.from, c.to]),
      [
        ["leftFoot", "plant", 0, 1],
        ["rightFoot", "plant", 0, 1],
      ],
    );
    const offset: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
    const moved: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.stand(
      motionActionContext(body, {}, { yaw: 30, at: offset }),
      { phases },
    );
    const here: IAutoMovieVector3 = stood.posture(0).root;
    TestValidator.predicate(
      `${name}: the standing base moves with the performer`,
      vclose(moved.posture(0).root, {
        x: here.x + offset.x,
        y: here.y + offset.y,
        z: here.z + offset.z,
      }),
    );

    // 3. Pure sampling.
    const seconds: number[] = [0.7, 0.1, 0.4, 0.1, 0.7];
    const reads: IAutoMovieMotionHumanPosture[] = seconds.map((s: number) =>
      stood.posture(s),
    );
    TestValidator.predicate(
      `${name}: repeated and shuffled reads agree`,
      JSON.stringify(reads[0]) === JSON.stringify(reads[4]) &&
        JSON.stringify(reads[1]) === JSON.stringify(reads[3]),
    );

    // 4. Refusals and acceptance.
    function on(kind: IAutoMovieMotionHumanBase.Kind): IAutoMovieMotionHumanActionContext {
      const base: IAutoMovieMotionHumanBase =
        kind === "seated" ? { kind: "seated" } : { kind };
      return { ...context, entry: { ...context.entry, base } };
    }
    function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
      try {
        run();
      } catch (error: unknown) {
        if (error instanceof AutoMovieMotionHumanRefusal) return error;
        throw error;
      }
      return null;
    }
    const commands = [
      ["stand", "standing", AutoMovieMotionHumanBase.stand],
      ["seat", "seated", AutoMovieMotionHumanBase.seat],
      ["kneel", "kneeling", AutoMovieMotionHumanBase.kneel],
      ["lie", "lying", AutoMovieMotionHumanBase.lie],
    ] as const;
    // 5. Settling into a posture expressed in a frame.
    const frame: IAutoMovieRigidTransform = {
      position: { x: 2, y: 0.5, z: -1 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
    const posture: IAutoMovieMotionHumanPosture = {
      ...context.entry.posture,
      root: { x: 0.1, y: 0.9, z: 0.2 },
      yaw: 10,
      pitch: 0,
      roll: 0,
    };
    const over: IAutoMovieVector3 = { x: 1, y: 2.5, z: 0 };
    const settled: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.settle(
      context,
      {
        phases,
        posture,
        frame: { type: "world", transform: frame },
        via: [
          {
            type: "world",
            transform: { position: over, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        ],
        from: "start",
        to: "contact",
      },
    );
    const opening: number = phases.at("start");
    const closing: number = phases.at("contact");
    TestValidator.predicate(
      `${name}: settle holds the entry before it opens`,
      settled.posture(opening) === context.entry.posture,
    );
    // A quarter turn about +Y carries the local root (0.1, 0.9, 0.2) to
    // (0.2, 0.9, -0.1); the frame then adds its position, and the heading
    // adds 90 degrees to the posture's 10.
    const landed: IAutoMovieMotionHumanPosture = settled.posture(closing);
    TestValidator.predicate(
      `${name}: settle reaches the posture in its frame`,
      vclose(landed.root, { x: 2.2, y: 1.4, z: -1.1 }) &&
        nclose(landed.yaw, 100, 1e-6),
    );
    TestValidator.predicate(
      `${name}: settle passes the via point at its knot`,
      vclose(settled.posture((opening + closing) / 2).root, over),
    );
    const early: IAutoMovieVector3 = settled.posture(opening + 1e-3).root;
    const start: IAutoMovieVector3 = context.entry.posture.root;
    TestValidator.predicate(
      `${name}: settle leaves the entry at rest`,
      Math.hypot(early.x - start.x, early.y - start.y, early.z - start.z) <
        1e-5,
    );
    const backwards: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      AutoMovieMotionHumanBase.settle(context, {
        phases,
        posture,
        frame: { type: "world", transform: frame },
        from: "contact",
        to: "start",
      }),
    );
    TestValidator.predicate(
      `${name}: settle refuses a window that closes before it opens`,
      backwards !== null &&
        backwards.kind === "parameter" &&
        backwards.axis === "to" &&
        !backwards.fix.includes(". "),
    );

    // 6. Settling away from a moving body: a body carried at 0.8 m/s along
    // +X until it is set down.
    const velocity: number = 0.8;
    function carried(s: number): IAutoMovieMotionHumanPosture {
      const root: IAutoMovieVector3 = context.entry.posture.root;
      return {
        ...context.entry.posture,
        root: { x: root.x + velocity * s, y: root.y, z: root.z },
      };
    }
    const setDown: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.settle(
      context,
      {
        phases,
        posture,
        frame: { type: "world", transform: frame },
        via: [
          {
            type: "world",
            transform: { position: over, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        ],
        before: carried,
        from: "start",
        to: "contact",
      },
    );
    TestValidator.predicate(
      `${name}: settle follows the body before it until it opens`,
      vclose(setDown.posture(opening).root, carried(opening).root),
    );
    const soon: number = opening + 1e-3;
    TestValidator.predicate(
      `${name}: settle leaves a moving body without a jump in place or rate`,
      vclose(setDown.posture(soon).root, carried(soon).root, 1e-5),
    );
    // At the middle the share is one half, so half of the carried body's
    // travel since the opening is still added to the via point.
    const middle: number = (opening + closing) / 2;
    TestValidator.predicate(
      `${name}: settle fades the leaving body's movement by the same progress`,
      vclose(setDown.posture(middle).root, {
        x: over.x + 0.5 * velocity * (middle - opening),
        y: over.y,
        z: over.z,
      }),
    );
    TestValidator.predicate(
      `${name}: settle still reaches its posture when leaving a moving body`,
      vclose(setDown.posture(closing).root, { x: 2.2, y: 1.4, z: -1.1 }),
    );

    for (const [command, accepted, build] of commands) {
      const other: IAutoMovieMotionHumanBase.Kind =
        accepted === "standing" ? "seated" : "standing";
      const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
        build(on(other), { phases }),
      );
      TestValidator.predicate(
        `${name}: ${command} refuses an entry ${other}`,
        found !== null &&
          found.kind === "base" &&
          found.axis === "base" &&
          found.value === other &&
          JSON.stringify(found.feasible) ===
            JSON.stringify({ kind: "alternatives", values: [accepted] }) &&
          found.fix.length > 0 &&
          !found.fix.includes(". "),
      );
      TestValidator.predicate(
        `${name}: ${command} accepts an entry ${accepted}`,
        nclose(build(on(accepted), { phases }).duration, phases.duration),
      );
    }
  }
}
