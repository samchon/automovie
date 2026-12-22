import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionGazeAlternation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanLocomotion } from "../../../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { AutoMovieMotionHumanHand } from "../hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanLook } from "./AutoMovieMotionHumanLook";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const identity = { x: 0, y: 0, z: 0, w: 1 };

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts",
  line: 18,
  column: 3,
};

/** Whether a dwell looks aside, its directions' shares summing to one. */
function whole(target: IAutoMovieMotionGazeAlternation.IDwell["target"]): boolean {
  return target.kind === "aside"
    && Math.abs(Object.values(target.directions).reduce((sum, value) => sum + value, 0) - 1) < 1e-12;
}

describe("AutoMovieMotionHumanLook", () => {
  test("glances names the partner as every turn's addressee through groupGlances", () => {
    const turns = [
      { speaker: "a", start: 1, end: 2, anchor: "first" },
      { speaker: "b", start: 2.5, end: 4 },
    ] as const;
    const direct = AutoMovieMotionHumanLook.glances({
      subject: "a",
      partner: "partner",
      turns: [...turns],
    });
    const grouped = AutoMovieMotionHumanLook.groupGlances({
      subject: "a",
      turns: turns.map((turn) => ({ ...turn, addressee: "partner" })),
    });
    assert.deepEqual(direct, grouped);
    assert.equal(direct.type, "gazeAlternation");
    assert.equal(direct.subject, "a");
    assert.deepEqual(direct.spans.map(({ start, end, anchor }) => ({ start, end, anchor })), [
      { start: 1, end: 2, anchor: "first" },
      { start: 2.5, end: 4, anchor: undefined },
    ]);
  });

  test("groupGlances has speakers look at the addressee and listeners at the speaker", () => {
    const turns = [
      { speaker: "a", addressee: "b", start: 0.5, end: 1.5 },
      { speaker: "b", addressee: "c", start: 2, end: 3 },
    ] as const;
    const gaze: IAutoMovieMotionGazeAlternation = AutoMovieMotionHumanLook.groupGlances({
      subject: "a",
      turns: [...turns],
    });
    assert.equal(gaze.spans.length, 2);
    const speaker = gaze.spans[0]!;
    const listener = gaze.spans[1]!;
    assert.deepEqual(speaker.dwells, [
      { target: { kind: "person", subject: "b", region: "face" }, mean: 1.82 },
      { target: { kind: "aside", directions: { right: 0.39, left: 0.19, down: 0.2, diagonal: 0.19, up: 0.03 } }, mean: 0.83 },
    ]);
    assert.deepEqual(listener.dwells, [
      { target: { kind: "person", subject: "b", region: "face" }, mean: 3.89 },
      { target: { kind: "aside", directions: { diagonal: 1 } }, mean: 0.29 },
    ]);
    assert.ok([speaker, listener].every(({ dwells }) => whole(dwells[1]!.target)));
  });

  test("glances and groupGlances turn each person's eyes to the face they look at as a turn opens, the speaker's to the addressee and the listener's to the speaker, for any body", (): void => {
    const turns = [
      { speaker: "a", addressee: "b", start: 0.5, end: 2.5 },
      { speaker: "b", addressee: "a", start: 3, end: 5 },
    ] as const;
    const gazes = [
      AutoMovieMotionHumanLook.glances({ subject: "a", partner: "b", turns: turns.map(({ speaker, start, end }) => ({ speaker, start, end })) }),
      AutoMovieMotionHumanLook.groupGlances({ subject: "b", turns: [...turns] }),
    ];
    const clock: readonly playHumanOperand.IPhase[] = [
      { name: "wait", length: 0.75 },
      { name: "first", length: 2.5, event: true },
      { name: "second", length: 2, event: true },
    ];
    const eyes = (subject: "a" | "b", turn: "first" | "second"): IMotionFeaturePromise[] =>
      (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
        type: "aim",
        subject,
        bone,
        at: { type: "region", subject: subject === "a" ? "b" : "a", region: "face" },
        during: { type: "at", instants: [{ type: "event", subject: "a", event: turn, action: "act" }] },
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
      }));
    playHumanOperand.keeps(["m-average", "f-small"].map((body): IMotionFeatureCase => ({
      name: `look-glances-${body}`,
      seed: `look-glances-settled-${body}`,
      location,
      performers: [
        { subject: "a", body },
        { subject: "b", body, at: { x: 0.8, y: 0, z: 1.2 }, yaw: 180 + Math.atan2(0.8, 1.2) * 180 / Math.PI },
      ],
      gazes,
      composition: playHumanOperand.compose({
        location,
        phases: clock,
        declare: () => [AutoMovieMotionHumanHand.shape({ side: "left", shape: "relaxed", start: "wait" })],
        alongside: [
          AutoMovieMotionHumanChain.subject("b").play({
            id: "stand",
            location,
            ...AutoMovieMotionHumanEveryday.stand({ hold: 5.5 }),
          }),
        ],
      }),
      promises: [
        ...eyes("a", "first"),
        ...eyes("b", "first"),
        ...eyes("a", "second"),
        ...eyes("b", "second"),
      ],
    })));
  });

  test("a performance gaze span tracks a moving partner with both eyes at sampled instants", (): void => {
    const gazes: readonly IAutoMovieMotionGazeAlternation[] = [{
      type: "gazeAlternation",
      subject: "a",
      spans: [{
        start: 0.4,
        end: 3.4,
        anchor: "follow",
        dwells: [{ target: { kind: "person", subject: "b", region: "face" }, mean: 20 }],
      }],
    }];
    const clock: readonly playHumanOperand.IPhase[] = [
      { name: "wait", length: 1.2 },
      { name: "early", length: 1.4, event: true },
      { name: "late", length: 1.2, event: true },
    ];
    const eyesAt = (event: "early" | "late"): IMotionFeaturePromise[] =>
      (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
        type: "aim",
        subject: "a",
        bone,
        at: { type: "region", subject: "b", region: "face" },
        during: { type: "at", instants: [{ type: "event", subject: "a", event, action: "act" }] },
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
      }));
    playHumanOperand.keeps([{
      name: "look-gaze-moving-target",
      location,
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: -0.7, y: 0, z: 2.2 }, yaw: 90 },
      ],
      gazes,
      composition: playHumanOperand.compose({
        location,
        phases: clock,
        declare: () => [AutoMovieMotionHumanHand.shape({ side: "left", shape: "relaxed", start: "wait" })],
        alongside: [
          AutoMovieMotionHumanChain.subject("b").play({
            id: "walk",
            location,
            ...AutoMovieMotionHumanLocomotion.travel({
              mode: "walk",
              path: [{ x: 0.7, y: 0, z: 2.2 }],
              seconds: 3.8,
            }),
          }),
        ],
      }),
      promises: [
        {
          type: "travel",
          point: { type: "joint", subject: "b", bone: "hips" },
          from: { type: "event", subject: "a", event: "early", action: "act" },
          to: { type: "event", subject: "a", event: "late", action: "act" },
          measure: "floor",
          minimum: 0.25,
        },
        ...eyesAt("early"),
        ...eyesAt("late"),
      ],
    }]);
  });

  test("gaze spans yield gaps to action looks, turn aside on aside dwells, and replay deterministically by seed and anchor", (): void => {
    const leftMark = { x: -0.9, y: 1.6, z: 1.8 };
    const gazes: readonly IAutoMovieMotionGazeAlternation[] = [{
      type: "gazeAlternation",
      subject: "a",
      spans: [
        {
          start: 0.3,
          end: 1.4,
          anchor: "open",
          dwells: [{ target: { kind: "person", subject: "b", region: "face" }, mean: 20 }],
        },
        {
          start: 2.7,
          end: 3.9,
          anchor: "away",
          dwells: [
            { target: { kind: "person", subject: "b", region: "face" }, mean: 0.1 },
            { target: { kind: "aside", directions: { right: 1 } }, mean: 20 },
          ],
        },
      ],
    }];
    const clock: readonly playHumanOperand.IPhase[] = [
      { name: "wait", length: 0.8 },
      { name: "inSpan", length: 0.7, event: true },
      { name: "gapStart", length: 0.6 },
      { name: "inGap", length: 0.5, event: true },
      { name: "gapEnd", length: 0.7 },
      { name: "inAside", length: 0.8, event: true },
    ];
    const eyes = (
      event: "inSpan" | "inGap" | "inAside",
      at: IMotionFeaturePromise.IAim["at"],
      bounds: Pick<IMotionFeaturePromise.IAim, "minimum" | "maximum">,
    ): IMotionFeaturePromise[] =>
      (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
        type: "aim",
        subject: "a",
        bone,
        at,
        during: { type: "at", instants: [{ type: "event", subject: "a", event, action: "act" }] },
        ...bounds,
      }));
    const feature: IMotionFeatureCase = {
      name: "look-gaze-gap-aside",
      seed: "look-gaze-anchor-seed",
      location,
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0.6, y: 0, z: 1.8 }, yaw: 180 + Math.atan2(0.6, 1.8) * 180 / Math.PI },
      ],
      gazes,
      composition: playHumanOperand.compose({
        location,
        phases: clock,
        declare: () => [
          AutoMovieMotionHumanLook.at({
            start: "gapStart",
            end: "gapEnd",
            target: { type: "world", transform: { position: leftMark, rotation: identity } },
            recruit: "head",
          }),
        ],
        alongside: [
          AutoMovieMotionHumanChain.subject("b").play({
            id: "stand",
            location,
            ...AutoMovieMotionHumanEveryday.stand({ hold: 4.5 }),
          }),
        ],
      }),
      promises: [
        ...eyes("inSpan", { type: "region", subject: "b", region: "face" }, {
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        }),
        ...eyes("inGap", { type: "world", point: leftMark }, {
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        }),
        ...eyes("inAside", { type: "region", subject: "b", region: "face" }, {
          minimum: 5,
        }),
      ],
    };
    playHumanOperand.keeps([feature]);

    const readEyes = (seed: string) => {
      const played = playMotionFeatureCase(motionSession(), { ...feature, seed });
      if (!played.success) assert.fail(JSON.stringify(played.errors));
      return [0.8, 2.1, 3.3].map((t) => {
        const sample = readPerformance(played.value, t).performers[0]!;
        assert.ok(sample.motion);
        const left = sample.motion.pose.joints.find(({ bone }) => bone === "leftEye");
        const right = sample.motion.pose.joints.find(({ bone }) => bone === "rightEye");
        assert.ok(left && right);
        return [left, right];
      });
    };
    const first = readEyes("look-gaze-anchor-seed");
    assert.deepEqual(first, readEyes("look-gaze-anchor-seed"));
    assert.notDeepEqual(first[0], first[1]);

    const refused = playMotionFeatureCase(motionSession(), {
      ...feature,
      name: "look-gaze-gap-aside-refused",
      gazes: [{
        type: "gazeAlternation",
        subject: "a",
        spans: [
          gazes[0]!.spans[0]!,
          {
            start: 2.7,
            end: 3.9,
            anchor: "away",
            dwells: [{ target: { kind: "aside", directions: { right: 1 } }, mean: 20 }],
          },
        ],
      }],
    });
    assert.equal(refused.success, false);
    assert.ok(
      refused.errors.some((error) => error.kind === "parameter" && error.termination === "invalidInput"),
      JSON.stringify(refused.errors),
    );
  });

  test("aim and tilt bind head targeting and roll declarations on the compiler program", () => {
    const target = { x: 0.8, y: 1.5, z: 1.5 };
    const aim = AutoMovieMotionHumanLook.aim<"aim" | "start" | "end">({
      start: "start",
      end: "end",
      effector: { type: "bone", bone: "head" },
      axis: { x: 0, y: 0, z: 1 },
      root: "neck",
      target: { type: "world", transform: { position: target, rotation: identity } },
      track: "frozen",
    });
    assert.equal(aim.type, "aim");
    assert.equal(aim.props.root, "neck");

    const tilt = AutoMovieMotionHumanLook.tilt<"tilt" | "start" | "end">({
      start: "start",
      end: "end",
      roll: 20,
      yaw: 6,
      toward: "left",
    });
    assert.equal(tilt.type, "lookTilt");
    assert.equal(tilt.props.roll, 20);
    assert.equal(tilt.props.toward, "left");

    for (const [name, op] of [["aim", aim], ["tilt", tilt]] as const) {
      const [action] = humanPerformer(location, "a", [
        {
          name,
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: op.type, name: "gaze" }],
            policy: {},
          },
          binding: {
            timing: { phases: [{ name, length: 1, fixed: true, event: false }] },
            operands: { gaze: op },
          },
        },
      ]).actions;
      assert.ok(action?.program.type === "program");
      const result = motionSession().motion.program(action.program);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
    }
  });
});
