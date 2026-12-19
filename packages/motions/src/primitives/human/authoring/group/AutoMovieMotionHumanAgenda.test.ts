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
  walkers: {
    actor: { radius: 0.25, height: 1.7, speed: 1 },
    other: { radius: 0.25, height: 1.7, speed: 1 },
  },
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

  test("serves a full station's waiting actor as a place is freed, and both at once when the station has room", () => {
    const served = (capacity: number) => {
      const planned = bind(compile(AutoMovieMotionHumanAgenda.command({
        source: "scene.board",
        agenda: {
          stations: [{ id: "counter", capacity, open: [{ start: 0, end: 20 }] }],
          objects: {},
          actors: [
            { subject: "actor", from: "door", start: 0, jobs: [{ type: "visit", station: "counter", dwell: 1 }] },
            { subject: "other", from: "door", start: 0.5, jobs: [{ type: "visit", station: "counter", dwell: 1 }] },
          ],
        },
        routes: "paths",
      })));
      assert.ok(planned.value.success, JSON.stringify(planned.value));
      return planned.value.value.reservations.map(({ subject, start, end }) => ({ subject, start, end }));
    };
    assert.deepEqual(
      { full: served(1), room: served(2) },
      {
        // Each walks 2 m at 1 m/s; the other arrives at 2.5 s.
        full: [{ subject: "actor", start: 2, end: 3 }, { subject: "other", start: 3, end: 4 }],
        room: [{ subject: "actor", start: 2, end: 3 }, { subject: "other", start: 2.5, end: 3.5 }],
      },
    );
  });

  test("serves an actor who arrives at a closed station at its next opening, and fails the visit by name, then the actor's later jobs, when it never opens again", () => {
    const visit = (open: readonly { start: number; end: number }[]) => {
      const planned = bind(compile(AutoMovieMotionHumanAgenda.command({
        source: "scene.board",
        agenda: { ...AGENDA, stations: [{ id: "counter", capacity: 1, open }, AGENDA.stations[1]!] },
        routes: "paths",
      })));
      assert.ok(planned.value.success, JSON.stringify(planned.value));
      return planned.value.value.actors[0]!.jobs.map((job) => job.status === "done"
        ? { status: job.status, stays: job.stays.map(({ station, arrive, start, end }) => ({ station, arrive, start, end })) }
        : { status: job.status, cause: job.cause });
    };
    assert.deepEqual(
      // The actor arrives at the counter at 2 s, after it closes at 1.5 s.
      { reopened: visit([{ start: 0, end: 1.5 }, { start: 4, end: 20 }]), closed: visit([{ start: 0, end: 1.5 }]) },
      {
        reopened: [
          { status: "done", stays: [{ station: "counter", arrive: 2, start: 4, end: 5 }] },
          { status: "done", stays: [{ station: "exit", arrive: 7, start: 7, end: 8 }] },
        ],
        closed: [
          { status: "failed", cause: { kind: "closed", station: "counter", arrive: 2 } },
          { status: "failed", cause: { kind: "after", job: 0 } },
        ],
      },
    );
  });

  test("gives a carried object one owner from the take to the end of the give", () => {
    const planned = bind(compile(AutoMovieMotionHumanAgenda.command({
      source: "scene.board",
      agenda: {
        ...AGENDA,
        objects: { box: "counter" },
        actors: [{ subject: "actor", from: "door", start: 0, jobs: [{ type: "carry", object: "box", from: "counter", to: "exit", dwell: 1 }] }],
      },
      routes: "paths",
    })));
    assert.ok(planned.value.success, JSON.stringify(planned.value));
    assert.deepEqual(
      planned.value.value.owners.map(({ object, subject, start, end }) => ({ object, subject, start, end })),
      // The take at the counter from 2 s, the walk of 2 m to the exit, the give until 6 s.
      [{ object: "box", subject: "actor", start: 2, end: 6 }],
    );
  });

  test("refuses a duplicate station, an unknown station, a stay that is not positive, a start before the film, hours out of order and a loop without a finite count", () => {
    const refusal = (agenda: IAutoMovieMotionAgenda): readonly string[] | "planned" => {
      const program = AutoMovieMotionCompiler.compile({
        roots: [{
          name: "agenda",
          parameters: [{ type: "agendaRoutes", name: "paths" }],
          commands: [AutoMovieMotionHumanAgenda.command({ source: "scene.board", agenda, routes: "paths" })],
          outputs: [0],
        }],
      });
      if (!program.success) return program.errors.map(({ path }) => path);
      const planned = bind(program.value);
      return planned.value.success ? "planned" : planned.value.errors.map(({ path }) => path);
    };
    const visit = (job: Partial<IAutoMovieMotionAgenda.IVisit>): IAutoMovieMotionAgenda => ({
      ...AGENDA,
      actors: [{ ...AGENDA.actors[0]!, jobs: [{ type: "visit", station: "counter", dwell: 1, ...job }] }],
    });
    assert.deepEqual(
      {
        duplicate: refusal({ ...AGENDA, stations: [...AGENDA.stations, AGENDA.stations[0]!] }),
        unknown: refusal(visit({ station: "cellar" })),
        stay: refusal(visit({ dwell: 0 })),
        early: refusal({ ...AGENDA, actors: [{ ...AGENDA.actors[0]!, start: -1 }] }),
        hours: refusal({ ...AGENDA, stations: [{ id: "counter", capacity: 1, open: [{ start: 10, end: 20 }, { start: 0, end: 5 }] }, AGENDA.stations[1]!] }),
        loop: refusal({ ...AGENDA, actors: [{ ...AGENDA.actors[0]!, jobs: [{ type: "patrol", route: ["counter", "exit"], repetitions: Infinity }] }] }),
      },
      {
        duplicate: ["stations[2].id"],
        unknown: ["actors[0].jobs[0].station"],
        stay: ["actors[0].jobs[0].dwell"],
        early: ["actors[0].start"],
        hours: ["stations[0].open[1]"],
        loop: ["actors[0].jobs[0].repetitions"],
      },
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
