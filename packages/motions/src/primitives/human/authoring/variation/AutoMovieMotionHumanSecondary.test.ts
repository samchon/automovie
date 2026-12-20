import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSecondary,
} from "../../../../index";

/** The film seconds breathing is read at, within a five-second stand. */
const BREATHS: readonly number[] = [1, 1.9, 2.6, 3.3, 3.9];

let body: Awaited<ReturnType<typeof humanFixtureBody>>;
let context: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
  context = motionActionContext(body, {});
});

describe("AutoMovieMotionHumanSecondary", () => {
  test("admits every affect kind with its defaults and keeps explicit duration and amplitude", () => {
    const kinds: readonly IAutoMovieMotionHumanAffect.Kind[] = [
      "laugh", "sigh", "yawn", "cough", "sneeze", "shiver", "sob", "weep", "gasp",
    ];
    const all = requireMotionValue(
      AutoMovieMotionHumanSecondary.affect(kinds.map((kind) => ({ kind, time: 2 }))),
    );
    assert.equal(all.displays.length, kinds.length);
    all.displays.forEach((display, index) => {
      assert.equal(display.name, kinds[index]);
      assert.equal(display.time, 2);
      assert.ok(Number.isFinite(display.duration) && display.duration > 0);
      assert.equal(display.amplitude, 1);
      assert.ok(display.pulses.length > 0);
    });
    const explicit = requireMotionValue(AutoMovieMotionHumanSecondary.affect([
      { kind: "laugh", time: 1, duration: 2.5, amplitude: 0.5, seed: "trial" },
    ]));
    assert.deepEqual(
      explicit.displays.map(({ name, time, duration, amplitude }) => ({ name, time, duration, amplitude })),
      [{ name: "laugh", time: 1, duration: 2.5, amplitude: 0.5 }],
    );
    assert.deepEqual(
      requireMotionValue(AutoMovieMotionHumanSecondary.affect([
        { kind: "laugh", time: 1, duration: 2.5, amplitude: 0.5, seed: "trial" },
      ])),
      explicit,
    );
  });

  test("refuses invalid affect displays, keeps the admitted ones and reports their film time", () => {
    const zero = AutoMovieMotionHumanSecondary.affect([
      { kind: "sigh", time: 1, duration: 0 },
    ]);
    assert.ok(!zero.success);
    assert.equal(readMotionFinding(zero).path, "duration");
    assert.equal(readMotionFinding(zero).location?.filmTime, 1);
    assert.equal(zero.value, null);
    const badAmplitude = AutoMovieMotionHumanSecondary.affect([
      { kind: "yawn", time: 3, amplitude: Number.POSITIVE_INFINITY },
    ]);
    assert.ok(!badAmplitude.success);
    assert.equal(readMotionFinding(badAmplitude).path, "amplitude");
    assert.equal(badAmplitude.value, null);
    const mixed = AutoMovieMotionHumanSecondary.affect([
      { kind: "shiver", time: 0.5, duration: 1 },
      { kind: "cough", time: 2, duration: -1 },
    ]);
    assert.ok(!mixed.success);
    assert.equal(readMotionFinding(mixed).path, "duration");
    assert.equal(mixed.value?.displays.length, 1);
    assert.equal(mixed.value?.displays[0]?.name, "shiver");
  });

  test("breath moves the trunk at its rate over a standing performer, changes in a bout of exertion and leaves the planted feet where they stand, and refuses a level, a recovery or an end out of range or a rate that is not positive", () => {
    const performed = (layers: readonly IAutoMovieMotionHumanLayerBreath[]) => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: "breath",
        performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 5 },
        }).node,
        layers: { a: layers },
      });
      assert.deepEqual(film.success ? [] : film.errors.map(({ axis, reason }) => `${axis}: ${reason}`), []);
      const bones = film.value!.bones("a");
      return (bone: "neck" | "leftFoot" | "rightFoot"): readonly IAutoMovieVector3[] =>
        BREATHS.map((t) => bones(t)[AutoMovieGeometryBoneIndex[bone]]!.worldPosition);
    };
    const apart = (a: readonly IAutoMovieVector3[], b: readonly IAutoMovieVector3[]): number =>
      Math.max(...a.map((p, i) => AutoMovieGeometryVector3.distance(p, b[i]!)));
    const still = performed([]);
    const resting = performed([requireMotionValue(AutoMovieMotionHumanSecondary.breath({ rate: 15 }))]);
    const quick = performed([requireMotionValue(AutoMovieMotionHumanSecondary.breath({ rate: 30 }))]);
    const bout = performed([requireMotionValue(AutoMovieMotionHumanSecondary.breath({
      rate: 15,
      exertion: [{ end: 4.5, level: 1 }],
    }))]);
    const again = performed([requireMotionValue(AutoMovieMotionHumanSecondary.breath({ rate: 15 }))]);
    const axes = (result: ReturnType<typeof AutoMovieMotionHumanSecondary.breath>): readonly string[] =>
      result.success ? [] : result.errors.map(({ axis }) => axis);
    const refused = AutoMovieMotionHumanSecondary.breath({ rate: 0 });

    assert.deepEqual(
      {
        feet: (["leftFoot", "rightFoot"] as const).map((foot) => apart(resting(foot), still(foot)) <= AutoMovieCoreFilmTolerance.REFINEMENT),
        trunk: apart(resting("neck"), still("neck")) > AutoMovieCoreFilmTolerance.REFINEMENT,
        rate: apart(quick("neck"), resting("neck")) > AutoMovieCoreFilmTolerance.REFINEMENT,
        bout: apart(bout("neck"), resting("neck")) > AutoMovieCoreFilmTolerance.REFINEMENT,
        replay: apart(again("neck"), resting("neck")),
        level: axes(AutoMovieMotionHumanSecondary.breath({ exertion: [{ start: 0, end: 2, level: 1.5 }] })),
        recovery: axes(AutoMovieMotionHumanSecondary.breath({ exertion: [{ start: 0, end: 2, level: 0.5, recovery: 0 }] })),
        end: axes(AutoMovieMotionHumanSecondary.breath({ exertion: [{ start: 2, end: 1, level: 0.5 }] })),
        rest: [axes(refused), refused.value],
      },
      {
        feet: [true, true],
        trunk: true,
        rate: true,
        bout: true,
        replay: 0,
        level: ["exertion.level"],
        recovery: ["exertion.recovery"],
        end: ["exertion.end"],
        rest: [["rate"], null],
      },
    );
  });

  test("declares a limp chain that swings after its accelerating driver and replays deterministically", () => {
    const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
    const carriage = (t: number): IAutoMovieMotionHumanPosture => ({
      ...rest,
      root: { ...rest.root, z: rest.root.z + 0.2 * t * t },
    });
    const moving: IAutoMovieMotionHumanPreparedTrack = {
      type: "posture",
      name: "carriage",
      start: 0,
      end: 2,
      slot: 0,
      over: false,
      channels: ["root"],
      driven: ["root"],
      read: carriage,
    };
    const entered: IAutoMovieMotionHumanActionContext = {
      ...context,
      beneath: [preparedMotion.part({ tracks: [moving] })],
    };
    // The declaration carries only the window-independent props; compilation
    // supplies the clock named by start and end.
    const declaration = AutoMovieMotionHumanSecondary.follow<"start" | "hold" | "limp" | "end">({
      chain: ["leftHand"],
      driver: "leftLowerArm",
      start: "limp",
      end: "end",
      frequency: 2,
      damping: 0.7,
    });
    const compile = (): IAutoMovieMotionHumanPrepared => {
      const prepare = AutoMovieMotionCompiler.human<"hold" | "limp">({
        type: "human",
        timing: {
          type: "sequence",
          props: {
            phases: [
              { name: "hold", length: 0.6, fixed: true, event: false },
              { name: "limp", length: 1.4, fixed: true, event: false },
            ],
          },
        },
        base: { type: "input", operation: "follow", index: 0 },
        parts: [],
        policy: {},
      });
      return requireMotionValue(prepare(entered, { operands: [declaration] }));
    };
    const motion = compile();
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const start = read(0.6, [], undefined, rest);
    const swung = read(1.15, [], undefined, rest);
    const end = read(2, [], undefined, rest);
    assert.deepEqual(start.joints.leftHand ?? [0, 0, 0], rest.joints.leftHand ?? [0, 0, 0]);
    assert.notDeepEqual(swung.joints.leftHand ?? [0, 0, 0], rest.joints.leftHand ?? [0, 0, 0]);
    const replay = AutoMovieMotionHumanEvaluator.prepareRead(body, compile());
    assert.deepEqual(replay(1.15, [], undefined, rest), swung);
    assert.notDeepEqual(end.joints.leftHand ?? [0, 0, 0], swung.joints.leftHand ?? [0, 0, 0]);
    const defaultsSwing = AutoMovieMotionCompiler.human<"hold" | "limp">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "hold", length: 0.6, fixed: true, event: false },
            { name: "limp", length: 1.4, fixed: true, event: false },
          ],
        },
      },
      base: { type: "input", operation: "follow", index: 0 },
      parts: [],
      policy: {},
    });
    const defaulted = requireMotionValue(defaultsSwing(entered, {
      operands: [AutoMovieMotionHumanSecondary.follow({
        chain: ["leftHand"],
        driver: "leftLowerArm",
        start: "limp",
        end: "end",
      })],
    }));
    assert.deepEqual(
      defaulted.defaults.map(({ key }) => key),
      ["secondary.frequency", "secondary.damping"],
    );
  });

  test("refuses an invalid limp chain and response values", () => {
    const prepare = AutoMovieMotionCompiler.human<"limp">({
      type: "human",
      timing: {
        type: "sequence",
        props: { phases: [{ name: "limp", length: 1, fixed: true }] },
      },
      base: { type: "input", operation: "follow", index: 0 },
      parts: [],
      policy: {},
    });
    const refused = prepare(context, {
      operands: [AutoMovieMotionHumanSecondary.follow({
        chain: ["leftHand"],
        driver: "leftLowerArm",
        start: "start",
        end: "end",
        frequency: 0,
        damping: -1,
      })],
    });
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.deepEqual(
      refused.errors.map(({ path }) => path),
      ["operands[0].props.frequency", "operands[0].props.damping"],
    );
    const badChain = prepare(context, {
      operands: [AutoMovieMotionHumanSecondary.follow({
        chain: [],
        driver: "leftLowerArm",
        start: "start",
        end: "end",
      })],
    });
    assert.ok(!badChain.success);
    assert.equal(readMotionFinding(badChain).path, "operands[0].props.chain");
  });
});
