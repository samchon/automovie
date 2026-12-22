import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanAgenda } from "../../../../index";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.test.ts",
  line: 12,
  column: 3,
};

const AGENDA: IAutoMovieMotionAgenda = {
  stations: [
    { id: "counter", capacity: 1, open: [{ start: 0, end: 20 }] },
    { id: "exit", capacity: 1, open: [{ start: 0, end: 20 }] },
  ],
  objects: { box: "counter" },
  actors: [
    {
      subject: "actor",
      from: "door",
      start: 0,
      jobs: [
        { type: "visit", station: "counter", dwell: 1 },
        { type: "carry", object: "box", from: "counter", to: "exit", dwell: 1 },
        { type: "patrol", route: ["counter", "exit"], repetitions: 2 },
      ],
    },
  ],
};

describe("AutoMovieMotionHumanAgenda", () => {
  test("command declares the agenda operation with source, agenda and routes binding", () => {
    const command = AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: AGENDA,
      routes: "paths",
    });
    assert.deepEqual(command, {
      type: "agenda",
      source: "scene.board",
      agenda: AGENDA,
      routes: "paths",
    });
  });

  test("command admits in a motion program and refuses execution until the agenda evaluator law is bound", () => {
    const command = AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: AGENDA,
      routes: "paths",
    });
    const program: IAutoMovieMotionDefinition = {
      type: "program",
      id: "agenda-board",
      location,
      parameters: [],
      commands: [{ id: "plan", location, ...command }],
      outputs: ["plan"],
    };
    const compiled = motionSession().motion.author.program(program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    const bound = compiled.value.bind([]);
    assert.equal(bound.success, false);
    assert.ok(bound.errors.some((error) => error.kind === "physics"));
  });
});
