import { AutoMovieArchetypeEnvironment } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaRoutes,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanAgenda } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";

const location = here();

const AGENDA: IAutoMovieMotionAgenda = {
  stations: [
    { id: "counter", capacity: 1, open: [{ start: 0, end: 60 }] },
    { id: "exit", capacity: 1, open: [{ start: 0, end: 60 }] },
  ],
  objects: { box: "counter" },
  actors: [
    {
      subject: "first",
      from: "door",
      start: 0,
      jobs: [
        { type: "visit", station: "counter", dwell: 3 },
        { type: "carry", object: "box", from: "counter", to: "exit", dwell: 1 },
      ],
    },
    {
      subject: "second",
      from: "door",
      start: 1,
      jobs: [{ type: "visit", station: "counter", dwell: 2 }],
    },
  ],
};

/** An open floor of 12 by 8 metres with the three places on it. */
const FLOOR: IAutoMovieEnvironmentDeclaration = {
  type: "environment",
  id: "hall",
  location,
  entries: [{
    type: "place", id: "house", location, place: { offset: { x: 0, y: 0, z: 0 } },
    content: AutoMovieArchetypeEnvironment.building(location, {
      type: "levels", color: "#c1b7a5", wallThickness: 0.15, slabThickness: 0.18,
      levels: [{
        id: "ground", height: 2.8, openings: [],
        rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 12, depth: 8 } } },
      }],
    }),
  }],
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

  test("one counter serves the two actors one after the other and the box changes its place once", () => {
    const command = AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: AGENDA,
      routes: "paths",
    });
    const program: IAutoMovieMotionDefinition = {
      type: "program",
      id: "agenda-board",
      location,
      parameters: [{ type: "agendaRoutes", name: "paths" }],
      commands: [{ id: "plan", location, ...command }],
      outputs: ["plan"],
    };
    const compiler = motionSession();
    const compiled = compiler.motion.author.program(program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    const place = (x: number, z: number) => ({ position: { x, y: 0, z } });
    const walker: IAutoMovieMotionAgendaRoutes.IWalker = {
      speed: 1.2,
      body: {
        shapes: [{
          id: "body", material: "", kind: "capsule", radius: 0.25, halfLength: 0.65,
          transform: { position: { x: 0, y: 0.9, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }],
        contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.5, step: 0.2, gap: 0.3,
      },
    };
    const environments = compiler.replace([FLOOR]);
    if (!environments.success) assert.fail(JSON.stringify(environments.errors));
    const bound = compiled.value.bind([{
      type: "agendaRoutes",
      name: "paths",
      environment: { type: "reference", target: "environment", id: "hall", location },
      value: {
        places: { door: place(1, 1), counter: place(6, 4), exit: place(11, 7) },
        walkers: { first: walker, second: walker },
        spacing: 0.25,
        most: 20_000,
      },
    }]);
    if (!bound.success) assert.fail(JSON.stringify(bound.errors));
    const [output] = bound.value;
    assert.ok(output?.type === "agenda");
    if (!output.value.success) assert.fail(JSON.stringify(output.value.errors));
    const { actors, reservations, owners } = output.value.value;
    assert.deepEqual(actors.map(({ subject, jobs }) => [subject, jobs.map(({ status }) => status)]), [
      ["first", ["done", "done"]], ["second", ["done"]],
    ]);
    // The second actor reaches the counter while the first is served, and waits for the place.
    const counter = reservations.filter(({ station }) => station === "counter");
    assert.deepEqual(counter.slice(0, 2).map(({ subject }) => subject), ["first", "second"]);
    for (const [i, { start }] of counter.entries())
      assert.ok(i === 0 || start >= counter[i - 1]!.end, `reservation ${i} begins before the place is free`);
    assert.ok(nclose(counter[0]!.end - counter[0]!.start, 3));
    // The walk from the door to the counter is the straight 5.83 metres at 1.2 metres a second.
    assert.ok(nclose(counter[0]!.start, Math.hypot(5, 3) / 1.2, 1e-2));
    assert.deepEqual(owners.map(({ object, subject }) => [object, subject]), [["box", "first"]]);
  });
});
