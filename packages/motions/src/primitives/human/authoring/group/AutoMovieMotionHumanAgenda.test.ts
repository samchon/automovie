import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaOutput,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionAgendaRoutes,
  IAutoMovieMotionError,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanAgenda,
} from "../../../../index";

const ENVIRONMENT: IAutoMovieBuiltEnvironment = {
  version: 1,
  id: "agenda-room",
  units: "meter",
  buildings: [{ id: "unit", element: "root", space: "site" }],
  models: [],
  modelReferences: [],
  elements: [{
    id: "root",
    kind: "building",
    parent: null,
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    model: null,
    space: "site",
  }],
  spaces: [
    { id: "site", kind: "building", parent: null, cells: [] },
    { id: "room", kind: "room", parent: "site", cells: [] },
  ],
  boundaries: [],
  openings: [],
  connectors: [],
  surfaces: [{
    space: "room",
    surface: {
      id: "floor",
      kind: "floor",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 6, y: 0, z: 0 },
        { x: 6, y: 0, z: 4 },
        { x: 0, y: 0, z: 4 },
      ],
      height: { kind: "constant", value: 0 },
    },
  }],
  walkable: ["floor"],
};

const ROUTES: IAutoMovieMotionAgendaRoutes = {
  environment: ENVIRONMENT,
  places: {
    door: { space: "room", point: { x: 1, y: 0, z: 1 } },
    counter: { space: "room", point: { x: 1, y: 0, z: 3 } },
    exit: { space: "room", point: { x: 3, y: 0, z: 3 } },
  },
  walkers: { actor: { radius: 0.25, height: 1.7, speed: 1 } },
  tolerance: 0,
};

const AGENDA: IAutoMovieMotionAgenda = {
  stations: [
    { id: "counter", capacity: 1, open: [{ start: 0, end: 20 }] },
    { id: "exit", capacity: 1, open: [{ start: 0, end: 20 }] },
  ],
  objects: {},
  actors: [{
    subject: "actor",
    from: "door",
    start: 0,
    jobs: [
      { type: "visit", station: "counter", dwell: 1 },
      { type: "visit", station: "exit", dwell: 1 },
    ],
  }],
};

function compile(
  command: ReturnType<typeof AutoMovieMotionHumanAgenda.command>,
): IAutoMovieMotionPlan {
  const program = AutoMovieMotionCompiler.compile({
    roots: [{
      name: "agenda",
      parameters: [{ type: "agendaRoutes", name: command.routes }],
      commands: [command],
      outputs: [0],
    }],
  });
  assert.ok(program.success, JSON.stringify(program));
  return program.value;
}

function bind(
  plan: IAutoMovieMotionPlan,
  routes: IAutoMovieMotionAgendaRoutes = ROUTES,
  generation: number = 1,
): IAutoMovieMotionAgendaOutput {
  const bound = plan.bind([{
    type: "agendaRoutes",
    name: "paths",
    generation,
    value: routes,
  }]);
  assert.ok(bound.success, JSON.stringify(bound));
  const output: IAutoMovieMotionOutput | undefined = bound.value[0];
  assert.ok(output?.type === "agenda");
  return output;
}

describe("AutoMovieMotionHumanAgenda", () => {
  test("declares the agenda command with its source, agenda and routes binding", () => {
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
    const plan = compile(command);
    assert.ok(plan !== undefined);
  });

  test("plans each actor's visits and walks once the bound routes are given", () => {
    const command = AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: AGENDA,
      routes: "paths",
    });
    const plan = compile(command);
    const first = bind(plan);
    assert.ok(first.value.success, JSON.stringify(first.value));
    const planned: IAutoMovieMotionAgendaPlan = first.value.value;
    assert.deepEqual(planned.actors.map(({ subject }) => subject), ["actor"]);
    const jobs = planned.actors[0]!.jobs as readonly IAutoMovieMotionAgendaPlan.IDone[];
    assert.deepEqual(
      jobs.map(({ job, type, status }) => ({ job, type, status })),
      [
        { job: 0, type: "visit", status: "done" },
        { job: 1, type: "visit", status: "done" },
      ],
    );
    assert.deepEqual(
      jobs.flatMap(({ legs }) => legs.map(({ from, to, start, end }) => ({ from, to, start, end }))),
      [
        { from: "door", to: "counter", start: 0, end: 2 },
        { from: "counter", to: "exit", start: 3, end: 5 },
      ],
    );
    assert.deepEqual(
      jobs.flatMap(({ stays }) => stays.map(({ station, arrive, start, end }) => ({ station, arrive, start, end }))),
      [
        { station: "counter", arrive: 2, start: 2, end: 3 },
        { station: "exit", arrive: 5, start: 5, end: 6 },
      ],
    );
    assert.equal(jobs[1]!.end, 6);
  });

  test("keeps the same timetable on repeated binds and replans for a new generation", () => {
    const plan = compile(AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: AGENDA,
      routes: "paths",
    }));
    const first = bind(plan);
    const same = bind(plan);
    const next = bind(plan, ROUTES, 2);
    assert.equal(same.value, first.value);
    assert.notEqual(next.value, first.value);
    assert.deepEqual(next.value, first.value);
    assert.deepEqual(
      JSON.parse(JSON.stringify(next.value)),
      JSON.parse(JSON.stringify(first.value)),
    );
  });

  test("publishes an actor without a walker as a refusal at the actor's place in the agenda", () => {
    const plan = compile(AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: {
        ...AGENDA,
        actors: [{ ...AGENDA.actors[0]!, subject: "unknown" }],
      },
      routes: "paths",
    }));
    const refused = bind(plan);
    assert.ok(!refused.value.success);
    const errors: readonly IAutoMovieMotionError[] = refused.value.errors;
    assert.ok(errors.some(({ path }) => path === "actors[0].subject"));
    assert.equal(refused.value.value, null);
  });
});
