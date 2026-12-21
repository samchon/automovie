import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionGazeAlternation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHand } from "../hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanLook } from "./AutoMovieMotionHumanLook";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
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
    const eyes = (subject: "a" | "b", turn: "first" | "second"): IMotionFeaturePromise => ({
      type: "aim",
      subject,
      bone: "leftEye",
      at: { type: "region", subject: subject === "a" ? "b" : "a", region: "face" },
      during: { type: "at", instants: [{ type: "event", subject: "a", event: turn, action: "act" }] },
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
    });
    playHumanOperand.keeps(["m-average", "f-small"].map((body): IMotionFeatureCase => ({
      name: `look-glances-${body}`,
      location,
      performers: [
        { subject: "a", body },
        { subject: "b", body, at: { x: 0.8, y: 0, z: 1.2 }, yaw: 180 + Math.atan2(0.8, 1.2) * 180 / Math.PI },
      ],
      ...{ gazes },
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
      promises: [eyes("a", "first"), eyes("b", "first"), eyes("a", "second"), eyes("b", "second")],
    })));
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
