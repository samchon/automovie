import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IBody = AutoMoviePhysicsLooseSimulation.IBody;
type IContact = AutoMoviePhysicsLooseSimulation.IContact;
type IState = AutoMoviePhysicsLooseSimulation.IState;
type ILed = IProps["led"][number];

describe("Loose motion event controls", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  const glass: IAutoMovieRigMaterial = { id: "glass", friction: 0, restitution: 0 };
  const stone: IAutoMovieRigMaterial = { id: "stone", friction: 0, restitution: 0 };
  const RADIUS: number = 0.1;

  function ball(id: string): IAutoMovieRigSolid {
    return { kind: "sphere", id, material: "glass", radius: RADIUS, transform: { position: zero, rotation: still } };
  }
  function rigOf(solids: readonly IAutoMovieRigSolid[], mass: number): IAutoMovieResolvedRig {
    const moment: number = 0.4 * mass * RADIUS * RADIUS;
    return {
      rig: {
        type: "rig", id: "one", materials: [glass],
        links: [{ id: "root", solids, mass: { mass, centre: zero, moments: { x: moment, y: moment, z: moment }, products: zero } }],
      },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
  }
  function free(body: number, mass: number): IBody {
    return { body, loose: [], pieces: null, shape: [], rig: rigOf([ball("ball")], mass) };
  }
  function at(body: number, place: readonly number[], speed: readonly number[]): IState {
    return {
      part: { body, link: null, loose: null },
      places: Float64Array.of(...place, 0, 0, 0, 1),
      speeds: Float64Array.of(...speed, 0, 0, 0),
      rest: null,
      memory: new Float64Array(0),
    };
  }
  function simulate(props: Partial<IProps> & Pick<IProps, "bodies" | "start">): AutoMoviePhysicsLooseSimulation.ISimulated {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, most: 1e12, ...props,
    });
    assert.ok(read.success, read.success ? "" : read.errors[0]!.reason);
    return read.value;
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  function contact(statement: number, a: number, b: number, restitution: number): IContact {
    return {
      statement, a: [{ body: a, link: null, loose: null }], b: [{ body: b, link: null, loose: null }],
      during: always, response: { type: "meets", restitution }, resists: null, breaks: null,
    };
  }
  function sample(curve: IAutoMovieStagedCurve, second: number, side: "left" | "right"): { value: Float64Array; rate: Float64Array } {
    const value = new Float64Array(3), rate = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
    return { value, rate };
  }
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind, width: values.length as 3 | 4,
      times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    };
  }
  function stillMove(): AutoMoviePhysicsInfluencePreparing.IMove {
    return { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) };
  }
  function plate(): ILed {
    return {
      body: 9, link: 0, material: stone, move: stillMove(),
      solid: {
        kind: "box", id: "plate", material: "stone", halfExtents: { x: 5, y: 0.5, z: 2 },
        transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still },
      },
    };
  }
  function restingContact(statement: number): IContact {
    return {
      statement, during: always, resists: null, breaks: null,
      response: { friction: 0, restitution: 0, stated: true, compliance: null },
      a: [{ body: 0, link: null, loose: null }], b: [{ body: 9, link: null, loose: null }],
    };
  }
  function impulseLaw(size: number, second: number): IProps["laws"][number] {
    return {
      statement: 4, type: "impulse", during: { start: second, end: second }, size: null, moment: null,
      impulse: { x: size, y: 0, z: 0 },
      at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      in: { type: "moves", move: stillMove() },
    };
  }

  test("an elastic impact has continuous position and event-side rates that conserve momentum", (): void => {
    const props: Partial<IProps> & Pick<IProps, "bodies" | "start"> = {
      bodies: [free(0, 1), free(1, 5)],
      contacts: [contact(3, 0, 1, 1)],
      start: [at(0, [0, 0, 0], [1, 0, 0]), at(1, [0.4 + 2 * RADIUS, 0, 0], [0, 0, 0])],
    };
    const { events, pieces, end } = simulate(props);
    assert.deepEqual(events.map(({ kind, statement }) => [kind, statement]), [["impact", 3]]);
    const second: number = events[0]!.second;
    near(second, 0.4, 0.002, "impact second");
    const before: readonly number[] = [1, 0];
    const after: readonly number[] = [(1 - 5) / 6, (2 * 1) / 6];
    for (const body of [0, 1] as const) {
      const place: IAutoMovieStagedCurve = pieces[body]!.place!;
      const left = sample(place, second, "left");
      const right = sample(place, second, "right");
      assert.equal(left.value[0], right.value[0], `body ${body} position continuous`);
      near(left.rate[0]!, before[body]!, 1e-3, `body ${body} incoming rate`);
      near(right.rate[0]!, after[body]!, 1e-3, `body ${body} outgoing rate`);
      near(end[body]!.speeds[0]!, after[body]!, 1e-3, `body ${body} final rate`);
    }
    // Momentum and kinetic energy are conserved independently of the solver.
    near(1 * after[0]! + 5 * after[1]!, 1, 1e-12, "momentum");
    near(0.5 * 1 * after[0]! * after[0]! + 0.5 * 5 * after[1]! * after[1]!, 0.5, 1e-12, "energy");
    // A fresh solve of the same request gives the same ordered events and end state.
    const fresh = simulate(props);
    assert.deepEqual(fresh.events, events);
    assert.deepEqual(Array.from(fresh.end[0]!.speeds), Array.from(end[0]!.speeds));
    // Splitting before, at and after the event delivers the impact exactly once.
    for (const offset of [-0.01, 0, 0.01]) {
      const cut: number = second + offset;
      const first = simulate({ ...props, interval: { start: 0, end: cut } });
      const rest = simulate({ ...props, start: first.end, interval: { start: cut, end: 1 } });
      const ordered = [...first.events, ...rest.events];
      assert.deepEqual(ordered.map(({ kind, statement }) => [kind, statement]), [["impact", 3]],
        `split at ${cut}: ${JSON.stringify(ordered.map(({ kind, statement }) => [kind, statement]))}`);
      for (const body of [0, 1] as const) {
        near(rest.end[body]!.places[0]!, end[body]!.places[0]!, 2e-3, `split ${cut} body ${body} place`);
        near(rest.end[body]!.speeds[0]!, end[body]!.speeds[0]!, 2e-3, `split ${cut} body ${body} speed`);
      }
    }
  });

  test("a two-newton-second jolt belongs to the outgoing side of a free two-kilogram root", () => {
    const props = {
      bodies: [free(0, 2)], start: [at(0, [0, 0, 0], [0, 0, 0])],
      interval: { start: 0, end: 1.5 }, laws: [impulseLaw(2, 0.5)],
    };
    const whole = simulate(props);
    const curve = whole.pieces[0]!.place!;
    near(sample(curve, 0.5, "left").rate[0]!, 0, 1e-12, "incoming");
    for (const t of [0.5, 0.625, 1, 1.5]) {
      const { value, rate } = sample(curve, t, t === 1.5 ? "left" : "right");
      near(value[0]!, t - 0.5, 1e-9, "integrated displacement");
      near(2 * rate[0]!, 2, 1e-9, "momentum");
      near(rate[0]! ** 2 + rate[1]! ** 2 + rate[2]! ** 2, 1, 1e-9, "kinetic energy");
    }
    for (const cut of [0.375, 0.5, 0.625]) {
      const before = simulate({ ...props, interval: { start: 0, end: cut } });
      const after = simulate({ ...props, start: before.end, interval: { start: cut, end: 1.5 } });
      near(after.end[0]!.places[0]!, 1, 1e-9, "resumed displacement");
      near(after.end[0]!.speeds[0]!, 1, 1e-9, "resumed speed");
      assert.deepEqual([...before.events, ...after.events], whole.events);
    }
  });

  test("an unaffected contact group matches its isolated evolution", (): void => {
    const both = simulate({
      bodies: [free(0, 1), free(1, 5), free(2, 1), free(3, 5)],
      contacts: [contact(3, 0, 1, 1), contact(4, 2, 3, 1)],
      start: [
        at(0, [0, 0, 0], [1, 0, 0]), at(1, [0.6, 0, 0], [0, 0, 0]),
        at(2, [10, 0, 0], [0.5, 0, 0]), at(3, [10.6, 0, 0], [0, 0, 0]),
      ],
    });
    const isolated = simulate({
      bodies: [free(0, 1), free(1, 5)],
      contacts: [contact(4, 0, 1, 1)],
      start: [at(0, [10, 0, 0], [0.5, 0, 0]), at(1, [10.6, 0, 0], [0, 0, 0])],
    });
    const own = both.events.filter(({ statement }) => statement === 4);
    assert.equal(own.length, 1);
    assert.deepEqual(
      own.map(({ kind, statement, second, impulse }) => [kind, statement, second, impulse]),
      isolated.events.map(({ kind, statement, second, impulse }) => [kind, statement, second, impulse]),
    );
    for (const [body, other] of [[2, 0], [3, 1]] as const) {
      near(both.end[body]!.places[0]!, isolated.end[other]!.places[0]!, 1e-12, `body ${body} place`);
      near(both.end[body]!.speeds[0]!, isolated.end[other]!.speeds[0]!, 1e-12, `body ${body} speed`);
    }
  });

  test("a reversed chain keeps ordered events and final state", (): void => {
    const forward = simulate({
      bodies: [free(0, 1), free(1, 1), free(2, 1)],
      contacts: [contact(3, 0, 1, 1), contact(4, 1, 2, 1)],
      start: [at(0, [0, 0, 0], [1, 0, 0]), at(1, [0.6, 0, 0], [0, 0, 0]), at(2, [1.2, 0, 0], [0, 0, 0])],
    });
    // Same physical chain listed in reverse: bodies 2, 1, 0 become indices 0, 1, 2.
    const reversed = simulate({
      bodies: [free(0, 1), free(1, 1), free(2, 1)],
      contacts: [contact(4, 1, 0, 1), contact(3, 2, 1, 1)],
      start: [at(0, [1.2, 0, 0], [0, 0, 0]), at(1, [0.6, 0, 0], [0, 0, 0]), at(2, [0, 0, 0], [1, 0, 0])],
    });
    assert.deepEqual(
      reversed.events.map(({ kind, statement }) => [kind, statement]),
      forward.events.map(({ kind, statement }) => [kind, statement]),
    );
    const map: readonly number[] = [2, 1, 0];
    for (const [k, event] of forward.events.entries()) {
      near(reversed.events[k]!.second, event.second, 1e-3, `event ${k} second`);
      // The event reports its pair in index order, so a reversed listing flips the sign.
      const direction: number = reversed.events[k]!.a.body === map[event.a.body]! &&
        reversed.events[k]!.b?.body === map[event.b!.body]! ? 1 : -1;
      near(reversed.events[k]!.impulse.x, direction * event.impulse.x, 1e-3, `event ${k} impulse`);
    }
    for (let physical: number = 0; physical < 3; ++physical) {
      const index: number = map[physical]!;
      near(reversed.end[index]!.places[0]!, forward.end[physical]!.places[0]!, 1e-3, `body ${physical} place`);
      near(reversed.end[index]!.speeds[0]!, forward.end[physical]!.speeds[0]!, 1e-3, `body ${physical} speed`);
    }
  });

  test("a late impulse during contact changes velocity by impulse over mass", (): void => {
    const second: number = 0.05;
    const size: number = 0.5;
    const props: Partial<IProps> & Pick<IProps, "bodies" | "start"> = {
      bodies: [free(0, 1)],
      led: [plate()],
      contacts: [restingContact(7)],
      laws: [impulseLaw(size, second)],
      gravity: { x: 0, y: -9.81, z: 0 },
      interval: { start: 0, end: 0.2 },
      start: [at(0, [0, RADIUS + 0.001, 0], [0, 0, 0])],
    };
    const { events, pieces, end } = simulate(props);
    const place: IAutoMovieStagedCurve = pieces[0]!.place!;
    const left = sample(place, second, "left");
    const right = sample(place, second, "right");
    const after: number = place.times.indexOf(second);
    assert.ok(after > 0, "the impulse starts a piece at its second");
    const width: number = place.times[after + 1]! - place.times[after]!;
    near(left.rate[0]!, 0, 1e-12, "rate before the impulse");
    near(place.coefficients[12 * after]!, left.value[0]!, 1e-12, "position continuous at the impulse");
    near(right.rate[0]!, size, 1e-9,
      `right rate ${right.rate[0]} coeffs ${JSON.stringify(Array.from(place.coefficients.slice(12 * (after - 1), 12 * after + 12)))}`);
    near(
      AutoMovieGeometryCubicPieceOperations.cubicRate(place.coefficients, 12 * after, width),
      size,
      1e-9,
      "rate at the end of the impulse piece",
    );
    near(end[0]!.speeds[0]!, size, 1e-3, "final speed");
    near(end[0]!.places[0]!, size * (0.2 - second), 2e-3, "displacement after the impulse");
    // A prescribed impulse is not reported as a contact event of its own statement.
    assert.equal(events.filter(({ statement }) => statement === 4).length, 0);
    // Splitting at the impulse delivers it once and matches the uninterrupted run.
    const first = simulate({ ...props, interval: { start: 0, end: second } });
    near(first.end[0]!.speeds[0]!, 0, 1e-12, "speed before the impulse");
    const rest = simulate({ ...props, start: first.end, interval: { start: second, end: 0.2 } });
    near(rest.end[0]!.speeds[0]!, end[0]!.speeds[0]!, 1e-3, "split final speed");
    near(rest.end[0]!.places[0]!, end[0]!.places[0]!, 2e-3, "split final place");
  });

  test("a closed contact loop keeps ordered events against a fresh and a split solve", (): void => {
    const side: number = 2 * RADIUS;
    const height: number = side * Math.sqrt(3) / 2;
    const props: Partial<IProps> & Pick<IProps, "bodies" | "start"> = {
      bodies: [free(0, 1), free(1, 1), free(2, 1)],
      contacts: [contact(3, 0, 1, 0.5), contact(4, 1, 2, 0.5), contact(5, 0, 2, 0.5)],
      interval: { start: 0, end: 0.1 },
      start: [
        at(0, [0, 0, 0], [0.5, 0, 0]),
        at(1, [side, 0, 0], [0, 0, 0]),
        at(2, [side / 2, height, 0], [0, 0, 0]),
      ],
    };
    const fresh = simulate(props);
    assert.ok(fresh.events.length > 0, "the loop produced contacts");
    const again = simulate(props);
    assert.deepEqual(again.events, fresh.events);
    assert.deepEqual(Array.from(again.end[0]!.speeds), Array.from(fresh.end[0]!.speeds));
    const cut: number = 0.04;
    const first = simulate({ ...props, interval: { start: 0, end: cut } });
    const rest = simulate({ ...props, start: first.end, interval: { start: cut, end: 0.1 } });
    const ordered = [...first.events, ...rest.events].map(({ kind, statement, second }) => [kind, statement, second]);
    assert.deepEqual(ordered, fresh.events.map(({ kind, statement, second }) => [kind, statement, second]));
    for (const body of [0, 1, 2] as const) {
      near(rest.end[body]!.places[0]!, fresh.end[body]!.places[0]!, 2e-3, `body ${body} place`);
      near(rest.end[body]!.speeds[0]!, fresh.end[body]!.speeds[0]!, 2e-3, `body ${body} speed`);
    }
  });
});
