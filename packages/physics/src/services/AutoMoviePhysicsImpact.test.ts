import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMoviePhysicsImpact } from "./AutoMoviePhysicsImpact";

type Impact = typeof AutoMoviePhysicsImpact;
type Body = AutoMoviePhysicsImpact.IBody;
type Link = AutoMoviePhysicsImpact.ILink;

describe("Speeds after an impact", (): void => {
  const zero: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 1);
  const spin = (degrees: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.scale(degrees, AutoMovieGeometryMath.radians(1));

  /** A solid sphere. */
  const ball = (mass: number, linear: IAutoMovieVector3, centre: IAutoMovieVector3 = zero, radius = 0.1, angular: IAutoMovieVector3 = zero): Body => {
    const inertia: number = 0.4 * mass * (radius * radius);
    return {
      body: 0, root: "answers", freedoms: [],
      links: [{ origin: centre, centre, mass, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), linear, angular }],
    };
  };
  const side = (body: number, link = 0, answers = body >= 0): AutoMoviePhysicsImpact.ISide => ({ body, link, answers });
  const answer = (restitution: number, friction = 0, stated = true): AutoMoviePhysicsImpact.IResponse =>
    ({ friction, restitution, stated, compliance: null });
  const touch = (
    a: AutoMoviePhysicsImpact.ISide, b: AutoMoviePhysicsImpact.ISide, point: IAutoMovieVector3,
    response: AutoMoviePhysicsImpact.IResponse | null, normal: IAutoMovieVector3 = up,
  ): AutoMoviePhysicsImpact.ITouch => ({ statement: -1, a, b, point, normal, response });
  const ask = (props: Partial<AutoMoviePhysicsImpact.IProps>): ReturnType<Impact["resolve"]> =>
    AutoMoviePhysicsImpact.resolve({ bodies: [], touches: [], joins: [], pushes: [], ...props });
  const resolve = (props: Partial<AutoMoviePhysicsImpact.IProps>): AutoMoviePhysicsImpact.IImpact => {
    const result = ask(props);
    assert.ok(result.success);
    return result.value;
  };
  /** What is told first beside an answer, and the answer. */
  const tell = (props: Partial<AutoMoviePhysicsImpact.IProps>): readonly [kind: string | undefined, value: AutoMoviePhysicsImpact.IImpact] => {
    const result = ask(props);
    return [(result.success ? result.warnings : result.errors)?.[0]?.kind, result.value];
  };
  const near = (actual: number | undefined, expected: number, error: number): void => {
    assert.ok(actual !== undefined && Math.abs(actual - expected) <= error, `${actual} is not ${expected}`);
  };
  const same = (actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3, error: number): void => {
    assert.ok(actual && AutoMovieGeometryVector3.distance(actual, expected) <= error, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
  };

  /** The same draws in every run. */
  const draws = (...seed: number[]) => {
    let count: number = 0;
    const between = (low: number, high: number): number => low + (high - low) * AutoMovieGeometryMath.seededValue(...seed, ++count);
    const direction = (): IAutoMovieVector3 => {
      const height: number = between(-1, 1);
      const angle: number = between(0, 2 * Math.PI);
      const across: number = Math.sqrt(1 - height * height);
      return AutoMovieGeometryVector3.create(across * AutoMovieGeometryMath.cos(angle), height, across * AutoMovieGeometryMath.sin(angle));
    };
    return { between, direction };
  };
  /** A box or a bar whose centre is `centre`. */
  const block = (mass: number, { x, y, z }: IAutoMovieVector3, centre: IAutoMovieVector3, linear: IAutoMovieVector3, angular: IAutoMovieVector3 = zero): Link => ({
    origin: centre, centre, mass, linear, angular,
    inertia: Float64Array.of(mass * (y * y + z * z) / 12, mass * (z * z + x * x) / 12, mass * (x * x + y * y) / 12, 0, 0, 0),
  });
  /** An open chain in space with a hinge between each two links. All of it moves as one. */
  const chain = (count: number, begin: IAutoMovieVector3, { between, direction }: ReturnType<typeof draws>): Body => {
    const linear: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(direction(), between(0, 4));
    const angular: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(direction(), between(0, 300));
    const links: Link[] = [];
    const freedoms: AutoMoviePhysicsImpact.IFreedom[] = [];
    let place: IAutoMovieVector3 = begin;
    for (let link: number = 0; link < count; ++link) {
      const next: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(place, direction(), between(0.1, 0.4));
      const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(linear, AutoMovieGeometryVector3.cross(spin(angular), AutoMovieGeometryVector3.subtract(place, begin)));
      links.push({ ...block(between(0.1, 8), AutoMovieGeometryVector3.create(0.1, 0.2, 0.3), AutoMovieGeometryVector3.mean([place, next]), speed, angular), origin: place });
      if (link) freedoms.push({ link, last: count - 1, turns: link % 3 > 0, axis: direction(), place, state: "free" });
      place = next;
    }
    return { body: 0, root: "answers", links, freedoms };
  };
  /** Kinetic energy and momentum of links whose speeds are known. */
  const sum = (links: readonly Link[]) => {
    let energy: number = 0;
    let momentum: IAutoMovieVector3 = zero;
    let turning: IAutoMovieVector3 = zero;
    for (const { mass, inertia, origin, centre, linear, angular } of links) {
      const w: IAutoMovieVector3 = spin(angular);
      const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(linear, AutoMovieGeometryVector3.cross(w, AutoMovieGeometryVector3.subtract(centre, origin)));
      const own: IAutoMovieVector3 = AutoMovieGeometryVector3.create(inertia[0] * w.x, inertia[1] * w.y, inertia[2] * w.z);
      energy += ((mass ?? 0) * AutoMovieGeometryVector3.dot(speed, speed) + AutoMovieGeometryVector3.dot(w, own)) / 2;
      momentum = AutoMovieGeometryVector3.addScaled(momentum, speed, mass ?? 0);
      turning = AutoMovieGeometryVector3.add(turning, AutoMovieGeometryVector3.addScaled(own, AutoMovieGeometryVector3.cross(centre, speed), mass ?? 0));
    }
    return { energy, momentum, turning };
  };
  /** The links of an open chain with the speeds that an answer gives them. */
  const follow = ({ links, freedoms }: Body, { linear, angular, rates }: AutoMoviePhysicsImpact.IAfter): Link[] => {
    const moved: Link[] = [];
    for (const [index, link] of links.entries()) {
      const base: Link | undefined = moved[index - 1];
      let turn: IAutoMovieVector3 = base ? base.angular : angular;
      let speed: IAutoMovieVector3 = base ? AutoMovieGeometryVector3.add(base.linear, AutoMovieGeometryVector3.cross(spin(base.angular), AutoMovieGeometryVector3.subtract(link.origin, base.origin))) : linear;
      for (const [at, { link: first, turns, axis, place }] of freedoms.entries()) {
        if (first !== index) continue;
        if (turns) turn = AutoMovieGeometryVector3.addScaled(turn, axis, rates[at]);
        speed = turns
          ? AutoMovieGeometryVector3.add(speed, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.scale(spin(axis), rates[at]), AutoMovieGeometryVector3.subtract(link.origin, place)))
          : AutoMovieGeometryVector3.addScaled(speed, axis, rates[at]);
      }
      moved.push({ ...link, linear: speed, angular: turn });
    }
    return moved;
  };

  test.each([8, 16])("reads the joint ranges of %i unstruck links once in chain and sibling order", (count): void => {
    const links = Array.from({ length: count }, (_, i) =>
      block(1, AutoMovieGeometryVector3.create(1, 1, 1), zero, AutoMovieGeometryVector3.create(i + 1)));
    for (const span of [1, 3, count]) {
      let reads = 0;
      const freedoms = links.map((_, i): AutoMoviePhysicsImpact.IFreedom => ({
        get link() { ++reads; return i; },
        get last() { ++reads; return Math.min(count - 1, i + span - i % span - 1); },
        axis: AutoMovieGeometryVector3.create(1), place: zero, turns: false, state: "free",
      }));
      const result = resolve({ bodies: [{ body: 0, root: "keeps", links, freedoms }] });
      // The first link after a finished group moves against the world.
      assert.deepEqual(Array.from(result.bodies[0].rates), links.map((_, i) => i % span === 0 ? i + 1 : 1));
      assert.ok(reads <= 2 * count, JSON.stringify({ span, reads }));
    }
  });

  test("separate bounces inspect their responses linearly and apply only their own push", (): void => {
    for (const count of [16, 32])
      for (const pushed of [false, true]) {
        let reads: number = 0;
        const bodies = Array.from({ length: count }, (_, body) =>
          ({ ...ball(2, AutoMovieGeometryVector3.create(0, -2), AutoMovieGeometryVector3.create(0, 0.1)), body }));
        const touches = bodies.map(({ body }) => ({
          ...touch(side(-1), side(body), zero, null),
          get response() { ++reads; return answer(0.5); },
        }));
        const pushes = pushed
          ? bodies.map(({ body }) => ({ on: side(body), point: zero, impulse: AutoMovieGeometryVector3.create(0, 2), moment: null }))
          : [];
        const found = resolve({ bodies, touches, pushes });
        assert.ok(reads > 0 && reads <= 8 * count, String(reads));
        const speed: number = pushed ? 1 : 2;
        for (const { body } of bodies) {
          near(found.bodies[body].linear.y, speed / 2, 1e-12);
          near(found.touches[body].impulse.y, 3 * speed, 1e-12);
          near(found.touches[body].speed, speed, 1e-12);
        }
        near(found.lost, count * (4 - speed * speed / 4), 1e-10);
      }
  });

  test("a missing normal points only at the affected touch in either order", () => {
    const bodies = [ball(1, zero), ball(2, zero)];
    const good = touch(side(-1), side(0), zero, answer(0));
    const bad = touch(side(-1), side(1), zero, answer(0), zero);
    for (const touches of [[good, bad], [bad, good]]) {
      const result = ask({ bodies, touches });
      assert.ok(!result.success);
      const index = touches.indexOf(bad);
      assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]),
        [["range", ["touches", index, "normal"], index]]);
    }
  });

  test("a spinning ball leaves the ground with its share of the speed and what friction takes", (): void => {
    for (let index: number = 0; index < 200; ++index) {
      const { between, direction } = draws(1, index);
      const [radius, share, friction] = [between(0.02, 2), between(0, 1), between(0, 1)];
      const linear: IAutoMovieVector3 = AutoMovieGeometryVector3.create(between(-5, 5), -between(0.1, 9), between(-5, 5));
      const angular: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(direction(), between(0, 900));
      const { bodies: [after], touches: [met] } = resolve({
        bodies: [ball(between(0.01, 90), linear, AutoMovieGeometryVector3.create(3, radius, 1), radius, angular)],
        touches: [touch(side(-1), side(0), AutoMovieGeometryVector3.create(3, 0, 1), answer(share, friction, index % 2 === 0))],
      });
      // A solid sphere stops slipping after 2 / 7 of its slip has gone.
      const slip: IAutoMovieVector3 = AutoMovieGeometryVector3.horizontal(AutoMovieGeometryVector3.add(linear, AutoMovieGeometryVector3.cross(spin(angular), AutoMovieGeometryVector3.create(0, -radius))));
      const lost: number = Math.min(friction * (1 + share) * -linear.y, (2 / 7) * AutoMovieGeometryVector3.length(slip));
      same(after?.linear, AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.create(linear.x, -share * linear.y, linear.z), AutoMovieGeometryVector3.normalize(slip), -lost), 1e-12);
      assert.equal(met?.kind, lost < (2 / 7) * AutoMovieGeometryVector3.length(slip) ? "slides" : "sticks");
    }
  });

  test("a slip at the arrival takes the friction in motion, and none takes that at rest", (): void => {
    // The way from the touch to the centre leans, so the push that stops the body needs 0.493 of itself across.
    const strike = (response: Partial<AutoMoviePhysicsImpact.IResponse>, across: number) => ({
      bodies: [ball(1, AutoMovieGeometryVector3.create(across, -1), AutoMovieGeometryVector3.create(0.3, 0.4), Math.sqrt(1 / 4.8))], touches: [touch(side(-1), side(0), zero, { ...answer(0), ...response })],
    });
    const both = { friction: 0.6, sliding: 0.2 };
    assert.deepEqual(resolve(strike(both, 0)), resolve(strike({ friction: 0.6 }, 0)));
    assert.deepEqual(resolve(strike(both, 3)), resolve(strike({ friction: 0.2 }, 3)));
    assert.equal(resolve(strike(both, 0)).touches[0].kind, "sticks");
    assert.equal(resolve(strike({ friction: 0.2 }, 0)).touches[0].kind, "slides");
    // One that is greater in motion than at rest contradicts itself.
    const [kind, value] = tell(strike({ friction: 0.2, sliding: 0.6 }, 3));
    assert.equal(kind, "conflict");
    assert.deepEqual(value, resolve(strike({ friction: 0.2 }, 3)));
  });

  test("two balls keep momentum, and all energy at a full rebound", (): void => {
    for (const ratio of [1e-3, 1 / 3, 1, 40, 1e3]) {
      const { bodies: [lower, upper], lost } = resolve({
        bodies: [ball(ratio, AutoMovieGeometryVector3.create(0, 2)), ball(1, AutoMovieGeometryVector3.create(0, -4), AutoMovieGeometryVector3.create(0, 0.2))],
        touches: [touch(side(0), side(1), AutoMovieGeometryVector3.create(0, 0.1), answer(1))],
      });
      const common: number = (2 * ratio - 4) / (ratio + 1);
      near(lower?.linear.y, 2 * common - 2, 1e-12);
      near(upper?.linear.y, 2 * common + 4, 1e-12);
      near(lost, 0, 1e-12 * ratio + 1e-12);
    }
  });

  test("a row of balls hands the whole speed to its last one", (): void => {
    for (const [reverse, stated] of [[false, true], [false, false], [true, false]]) {
      const touches = [0, 1, 2, 3].map((one) => touch(side(one), side(one + 1), AutoMovieGeometryVector3.create(one + 0.5), answer(1, 0, stated), AutoMovieGeometryVector3.create(1)));
      const { bodies } = resolve({
        bodies: [0, 1, 2, 3, 4].map((one) => ball(1, AutoMovieGeometryVector3.create(one ? 0 : 3), AutoMovieGeometryVector3.create(one), 0.5)),
        touches: reverse ? touches.reverse() : touches,
      });
      for (const [index, { linear }] of bodies.entries()) near(linear.x, index === 4 ? 3 : 0, 1e-12);
    }
    // Without a rebound all go on together, however many stand in the row.
    const { bodies } = resolve({
      bodies: [0, 1, 2, 3, 4].map((one) => ball(1, AutoMovieGeometryVector3.create(one ? 0 : 3), AutoMovieGeometryVector3.create(one), 0.5)),
      touches: [0, 1, 2, 3].map((one) => touch(side(one), side(one + 1), AutoMovieGeometryVector3.create(one + 0.5), answer(0), AutoMovieGeometryVector3.create(1))),
    });
    for (const { linear } of bodies) near(linear.x, 0.6, 1e-12);
  });

  test("four sliding supports separate in either order when the body lands at a tilt", () => {
    const center = AutoMovieGeometryVector3.create(0, 0.4655, 0);
    const feet = [AutoMovieGeometryVector3.create(0.1, 0, 0.25), AutoMovieGeometryVector3.create(-0.1, 0, 0.25),
      AutoMovieGeometryVector3.create(0.1, 0, -0.25), AutoMovieGeometryVector3.create(-0.1, 0, -0.25)];
    const failures: string[] = [];
    const offset = feet.map(({ x, z }) => AutoMovieGeometryVector3.create(x - 0.015026, 0, z + 0.0189));
    for (const order of [feet, feet.slice().reverse(), offset, offset.slice().reverse()])
      for (const friction of [0.6, 0.8, 1])
        for (const vx of [-0.04427611248477706, -0.08938992995698229, -0.15, -0.4])
          for (const vy of [-0.001, -0.01, -0.04, -0.040875, -0.2, -0.4])
            for (const [wx, wz] of [[-2, 3], [0.5, -0.5], [1, -4], [-0.5, 0], [0, 0]] as const) {
              const result = ask({
                bodies: [{
                  body: 0, root: "answers", freedoms: [],
                  links: [{
                    origin: center, centre: center, mass: 20,
                    inertia: Float64Array.of(0.6, 0.8, 0.3, 0, 0, 0),
                    linear: AutoMovieGeometryVector3.create(vx, vy, 0.01), angular: AutoMovieGeometryVector3.create(wx, 0, wz),
                  }],
                }],
                touches: order.map((point) => touch(side(-1), side(0), point, answer(0, friction))),
              });
              for (const { impulse } of result.value.touches) {
                assert.ok(impulse.y >= -1e-12);
                assert.ok(Math.hypot(impulse.x, impulse.z) <= friction * Math.max(0, impulse.y) + 1e-11);
              }
              const after = result.value.bodies[0]!;
              const speeds = order.map((point) =>
                after.linear.y + AutoMovieGeometryVector3.cross(spin(after.angular), AutoMovieGeometryVector3.subtract(point, center)).y);
              if (!result.success || speeds.some((speed) => speed < -1e-9))
                failures.push([order[0]!.x, order[0]!.z, friction, vx, vy, wx, wz,
                  Math.min(...speeds), result.success ? "closing" : result.errors[0]?.value].join(" "));
            }
    assert.deepEqual(failures, []);
  });

  test("a level box leaves its four corners without turning", (): void => {
    for (const share of [0, 0.5, 1])
      for (const stated of [true, false]) {
        const { bodies: [after], touches } = resolve({
          bodies: [{ body: 0, root: "answers", freedoms: [], links: [block(3, AutoMovieGeometryVector3.create(0.6, 0.4, 0.8), AutoMovieGeometryVector3.create(0, 0.2), AutoMovieGeometryVector3.create(0, -2))] }],
          touches: [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, z]) => touch(side(-1), side(0), AutoMovieGeometryVector3.create(0.3 * x, 0, 0.4 * z), answer(share, 0, stated))),
        });
        same(after?.linear, AutoMovieGeometryVector3.create(0, 2 * share), 1e-9);
        same(after?.angular, zero, 1e-7);
        near(touches.reduce((total, { impulse }) => total + impulse.y, 0), 6 * (1 + share), 1e-9);
      }
  });

  test("a heavy ball stops on a light one that rests, and leaves it with all energy at a full rebound", (): void => {
    for (const mass of [1, 4, 100, 1e5])
      for (const share of [0, 0.5, 1]) {
        const { bodies: [light, heavy], lost } = resolve({
          bodies: [ball(1, zero, AutoMovieGeometryVector3.create(0, 0.1)), ball(mass, AutoMovieGeometryVector3.create(0, -1), AutoMovieGeometryVector3.create(0, 0.3))],
          touches: [touch(side(-1), side(0), zero, answer(share, 0, false)), touch(side(0), side(1), AutoMovieGeometryVector3.create(0, 0.2), answer(share, 0, false))],
        });
        assert.ok(light && heavy && light.linear.y > -1e-7 && heavy.linear.y - light.linear.y > -1e-7);
        const left: number = ((light.linear.y * light.linear.y) + mass * (heavy.linear.y * heavy.linear.y)) / 2;
        near(lost, mass / 2 - left, 1e-9 * mass);
        // Between great masses the light one is met about pi times the root of their ratio, which is more than ten rounds, so the heavy one stops.
        if (mass >= 100) near(heavy.linear.y, 0, 1e-7);
        else if (share === 1) near(left, mass / 2, 1e-9 * mass);
      }
  });

  test("energy never grows by materials, and momentum stays about any point", (): void => {
    for (let index: number = 0; index < 100; ++index) {
      const way = draws(2, index);
      const count: number = 2 + (index % 29);
      const stated: boolean = index % 2 === 0;
      const share: number = way.between(0, stated ? 1.2 : 1);
      const bodies: readonly Body[] = [chain(count, zero, way), chain(1 + (index % 4), AutoMovieGeometryVector3.create(1), way)];
      const normal: IAutoMovieVector3 = way.direction();
      const { bodies: after, touches: [met], lost } = resolve({
        bodies, touches: [touch(side(0, index % count), side(1), AutoMovieGeometryVector3.create(0.5, 0.1), answer(share, way.between(0, 1.5), stated), normal)],
      });
      const [before, end] = [bodies.flatMap(({ links }) => links), bodies.flatMap((body, one) => follow(body, after[one]))].map(sum);
      near(lost, before.energy - end.energy, 1e-11 * before.energy);
      same(end.momentum, before.momentum, 1e-10);
      same(end.turning, before.turning, 1e-10);
      if (!stated) assert.ok(lost >= -1e-12 * before.energy);
      if (!stated || !met || met.kind === "none") continue;
      const [a, b] = [bodies[0], bodies[1]].map((body, one) => {
        const link: Link = follow(body, after[one])[one ? 0 : index % count];
        return AutoMovieGeometryVector3.add(link.linear, AutoMovieGeometryVector3.cross(spin(link.angular), AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.create(0.5, 0.1), link.origin)));
      });
      near(AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.subtract(b, a)), share * met.speed, 1e-10);
    }
  });

  test.each([1, 2 ** 20].flatMap((speed) =>
    [0.75, 0.5, 0.5 - 2 ** -35].map((friction) => ({ speed, friction }))))(
    "a friction disk separates interior cancellation from genuine slip just outside its rim speed=$speed friction=$friction",
    ({ speed, friction }) => {
      // Unit mass and inertia at (1,1) give contact mobility [[2,-1],[-1,2]].
      // For zero incoming tangent the sticking impulse has Jt = Jn/2.
      const link = {
        ...block(1, zero, AutoMovieGeometryVector3.create(1, 1), AutoMovieGeometryVector3.create(0, -speed)),
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
      };
      const result = resolve({
        bodies: [{ body: 0, root: "answers", freedoms: [], links: [link] }],
        touches: [touch(side(-1), side(0), zero, answer(0, friction))],
      });
      const row = result.touches[0]!;
      const ratio = Math.min(friction, 0.5);
      const normal = speed / (2 - ratio);
      const slip = normal * (2 * ratio - 1);
      const detail = JSON.stringify({ speed, friction, normal, slip, row });
      assert.equal(row.kind, slip === 0 ? "sticks" : "slides", detail);
      // The two products in the tangential equation cancel almost entirely.
      // Check the returned velocity as well as the contact classification.
      const tolerance = 16 * Number.EPSILON * speed;
      near(row.impulse.y, normal, tolerance);
      near(row.impulse.x, ratio * normal, tolerance);
      near(row.slip.x, slip, tolerance);
      const body = result.bodies[0]!;
      near(body.linear.x + spin(body.angular).z, slip, tolerance);
      if (slip !== 0) assert.ok(row.slip.x < 0, detail);
    },
  );

  test.each([-300, 0, 300].flatMap((exponent) => [
    { inertia: 1, friction: 0.5 - 2 ** -54, rate: -(2 ** -53) },
    { inertia: 1, friction: 0.5, rate: 0 },
    { inertia: 1, friction: 0.5 + 2 ** -53, rate: 0 },
    { inertia: 1, friction: 0.5 - 2 ** -35, rate: -(2 ** -34) },
    // The nearest double to 1/3 is below it. The rounded quotient
    // equals friction, but 3 * friction - 1 is exactly -2^-54.
    { inertia: 2, friction: 1 / 3, rate: -(2 ** -55) },
    // One ULP changes (3 * friction - 1) / 2 by 3 * 2^-55.
    { inertia: 2, friction: 1 / 3 - 2 ** -54, rate: -(2 ** -53) },
    { inertia: 2, friction: 1 / 3 + 2 ** -54, rate: 0 },
  ].map((row) => ({ ...row, exponent }))))(
    "a centered friction disk distinguishes adjacent limits mass=2^$exponent inertia=$inertia friction=$friction",
    ({ exponent, inertia, friction, rate }) => {
      // The opposite zero push puts the moment origin at the centre.
      // Scaling mass and inertia together leaves speeds unchanged while
      // a direct fourth power of mobility would overflow or underflow.
      const mass = 2 ** exponent;
      const moment = mass * inertia;
      const speed = 1.5;
      const link = {
        ...block(mass, zero, AutoMovieGeometryVector3.create(1, 1), AutoMovieGeometryVector3.create(0, -speed)),
        inertia: Float64Array.of(moment, moment, moment, 0, 0, 0),
      };
      const result = resolve({
        bodies: [{ body: 0, root: "answers", freedoms: [], links: [link] }],
        pushes: [{ on: side(0), point: AutoMovieGeometryVector3.create(2, 2), impulse: zero, moment: null }],
        touches: [touch(side(-1), side(0), zero, answer(0, friction))],
      });
      // Momentum gives spin = (Jt - Jn) / moment. Vanishing contact
      // tangent then requires Jt/Jn = 1/(1 + inertia).
      const ratio = Math.min(friction, 1 / (1 + inertia));
      const normal = speed / (1 + (1 - ratio) / inertia);
      const slip = normal * rate;
      const row = result.touches[0]!;
      const body = result.bodies[0]!;
      const residual = body.linear.x + spin(body.angular).z;
      const detail = JSON.stringify({ exponent, inertia, friction, slip, residual, row });
      const tolerance = 16 * Number.EPSILON * speed;
      near(row.impulse.y / mass, normal, tolerance);
      near(row.impulse.x / mass, ratio * normal, tolerance);
      near(row.slip.x, slip, tolerance);
      near(residual, slip, tolerance);
      assert.equal(row.kind, rate === 0 ? "sticks" : "slides", detail);
      if (slip < -tolerance) assert.ok(row.slip.x < 0 && residual < 0, detail);
    },
  );

  test("opposing normal impulses cannot mask a small transverse slip", () => {
    const drift = 2 ** -20;
    for (const closing of [1, 2 ** 20]) {
      const bodies: Body[] = [
        ball(1, AutoMovieGeometryVector3.create(drift, 0)),
        { ...ball(1, AutoMovieGeometryVector3.create(0, closing)), body: 1, root: "keeps" },
        { ...ball(1, AutoMovieGeometryVector3.create(0, -closing)), body: 2, root: "keeps" },
      ];
      const result = ask({ bodies, touches: [
        touch(side(1, 0, false), side(0), AutoMovieGeometryVector3.create(0, -0.1), answer(0)),
        touch(side(2, 0, false), side(0), AutoMovieGeometryVector3.create(0, 0.1), answer(0), AutoMovieGeometryVector3.create(0, -1)),
      ] });
      assert.ok(!result.success && result.errors.some(({ kind }) => kind === "undecided"));
      assert.equal(result.value.bodies[0]!.linear.x, drift);
      assert.equal(result.value.touches.length, 2);
      for (const row of result.value.touches) {
        assert.equal(row.slip.x, drift);
        assert.equal(row.kind, "slides");
      }
    }
  });

  test("the normal and tangential impulses of a rod include sticking and reversed slip", (): void => {
    const modes = new Set<string>();
    for (const degrees of [5, 25, 45, 70, 85])
      for (const friction of [0, 0.2, 0.6, 1.5])
        for (const slide of [-3, 0, 0.5, 2]) {
          const x = AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(degrees));
          const y = AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(degrees));
          const link = {
            ...block(2, zero, AutoMovieGeometryVector3.create(x, y), AutoMovieGeometryVector3.create(slide, -1)),
            inertia: Float64Array.of(1, 1, 2 / 3, 0, 0, 0),
          };
          const body: Body = { body: 0, root: "answers", freedoms: [], links: [link] };
          const { bodies, touches, lost } = resolve({
            bodies: [body], touches: [touch(side(-1), side(0), zero, answer(0.5, friction, false))],
          });
          // At maximum compression the normal speed is zero. Solve the
          // two momentum equations for sticking first, then on the cone
          // boundary when the required tangential impulse is unavailable.
          const nn = 0.5 + 1.5 * x * x;
          const tt = 0.5 + 1.5 * y * y;
          const nt = -1.5 * x * y;
          const determinant = nn * tt - nt * nt;
          const stopped = (tt + nt * slide) / determinant;
          const needed = -(nn * slide + nt) / determinant;
          const compression = Math.abs(needed) <= friction * stopped
            ? stopped
            : 1 / (nn + Math.sign(needed) * friction * nt);
          const push = 1.5 * compression;
          const limit = friction * push;
          const rub = Math.max(-limit, Math.min(limit, -(slide + nt * push) / tt));
          const slip = slide + nt * push + tt * rub;
          const mode = Math.abs(slip) < 1e-12 ? "sticks" : "slides";
          modes.add(slide * slip < -1e-12 ? "reverses" : mode);
          assert.equal(touches[0]!.kind, mode, JSON.stringify({
            degrees, friction, slide, stopped, needed, push, limit, rub, slip, touch: touches[0],
          }));
          same(touches[0]!.impulse, AutoMovieGeometryVector3.create(rub, push), 1e-10);
          same(touches[0]!.slip, AutoMovieGeometryVector3.create(slip), 1e-10);
          same(bodies[0]!.linear, AutoMovieGeometryVector3.create(slide + rub / 2, -1 + push / 2), 1e-10);
          const spin = 1.5 * (y * rub - x * push);
          const along = slide + rub / 2;
          const away = -1 + push / 2;
          const energy = along * along + away * away + spin * spin / 3;
          near(lost, (slide * slide) + 1 - energy, 1e-10);
          assert.ok(lost >= -1e-12);
        }
    assert.deepEqual(modes, new Set(["sticks", "slides", "reverses"]));
  });

  test("a slanted rod parts as its push grows step by step", (): void => {
    let compared: number = 0;
    for (const degrees of [5, 25, 45, 70, 85])
      for (const friction of [0, 0.2, 0.6, 1.5])
        for (const slide of [-3, 0, 2]) {
          const share: number = 0.5;
          const [x, y] = [AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(degrees)), AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(degrees))];
          const links: readonly Link[] = [{ ...block(2, zero, AutoMovieGeometryVector3.create(x, y), AutoMovieGeometryVector3.create(slide, -1)), inertia: Float64Array.of(1, 1, 2 / 3, 0, 0, 0) }];
          const { bodies: [after] } = resolve({
            bodies: [{ body: 0, root: "answers", freedoms: [], links }],
            touches: [touch(side(-1), side(0), zero, answer(share, friction, false))],
          });
          // The push grows by small steps, first to the end of the approach, then by its share.
          const [nn, tt, nt] = [1 / 2 + 1.5 * x * x, 1 / 2 + 1.5 * y * y, -1.5 * x * y];
          const step: number = 1e-5;
          let [normal, across, push, rub, end] = [-1, slide, 0, 0, Infinity];
          while (push < end) {
            const hold: number = -(across / step + nt) / tt;
            const force: number = Math.abs(hold) <= friction ? hold : friction * Math.sign(hold);
            normal += (nn + nt * force) * step;
            across += (nt + tt * force) * step;
            push += step;
            rub += force * step;
            if (normal >= 0 && end === Infinity) end = (1 + share) * push;
          }
          // Friction is one push for the whole touch, so only a slip that never turns compares.
          if (slide !== 0 && Math.sign(across) !== Math.sign(slide)) continue;
          ++compared;
          near(after?.linear.y, -1 + push / 2, 1e-4);
          near(after?.linear.x, slide + rub / 2, 1e-4);
        }
    assert.ok(compared >= 20, `expected non-reversing slanted-rod comparisons, got ${compared}`);
  });

  test("a stiff joint puts more mass behind the touch", (): void => {
    const bars = (state: "free" | "stiff"): Body => ({
      body: 0, root: "answers",
      freedoms: [{ link: 1, last: 1, turns: true, axis: AutoMovieGeometryVector3.create(0, 0, 1), place: AutoMovieGeometryVector3.create(1), state }],
      links: [0.5, 1.5].map((x) => ({ ...block(1, AutoMovieGeometryVector3.create(1), AutoMovieGeometryVector3.create(x), AutoMovieGeometryVector3.create(0, -1)), inertia: Float64Array.of(1e-6, 1 / 12, 1 / 12, 0, 0, 0) })),
    });
    const mass = (state: "free" | "stiff"): number | undefined =>
      resolve({ bodies: [bars(state)], touches: [touch(side(-1), side(0, 1), AutoMovieGeometryVector3.create(2), answer(0))] }).touches[0]?.mass;
    // One rigid bar of 2 kg and 2 m shows 1 / (1/2 + 1/(2/3)) = 0.5 kg at its end.
    near(mass("stiff"), 0.5, 1e-12);
    // With a hinge in the middle the end shows 1 / 3.5 kg.
    near(mass("free"), 1 / 3.5, 1e-12);
  });

  test("one arm strikes one ball, and the arm answers with the mass that its pose shows", (): void => {
    // A held arm of two bars, 2 kg and 1 kg, each 0.3 m, bent by a right angle.
    const arm = (rates: readonly [number, number]): Body => {
      const [first, second] = [rates[0], rates[0] + rates[1]];
      return {
        body: 0, root: "keeps",
        freedoms: [zero, AutoMovieGeometryVector3.create(0.3)].map((place, link) => ({ link, last: 1, turns: true, axis: AutoMovieGeometryVector3.create(0, 0, 1), place, state: "free" as const })),
        links: [
          { ...block(2, AutoMovieGeometryVector3.create(0.3), AutoMovieGeometryVector3.create(0.15), AutoMovieGeometryVector3.create(), AutoMovieGeometryVector3.create(0, 0, AutoMovieGeometryMath.degrees(first))), origin: zero },
          { ...block(1, AutoMovieGeometryVector3.create(0, 0.3), AutoMovieGeometryVector3.create(0.3, 0.15), AutoMovieGeometryVector3.create(0, 0.3 * first), AutoMovieGeometryVector3.create(0, 0, AutoMovieGeometryMath.degrees(second))), origin: AutoMovieGeometryVector3.create(0.3) },
        ],
      };
    };
    const point: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0.3, 0.3);
    const touches = [touch(side(0, 1), side(1), point, answer(0.6), AutoMovieGeometryVector3.create(-1))];
    const target: Body = ball(0.4, AutoMovieGeometryVector3.create(1), AutoMovieGeometryVector3.create(0.2, 0.3));
    // Both joints give the point the same speed along -x, 0.3 for each unit. Their mass
    // matrix is 0.18, 0.03 and 0.03 between them, so the end moves by 3 for a unit push.
    const mobility: number = ((0.3 * 0.3) * (0.18 + 0.03 - 2 * 0.03)) / (0.18 * 0.03 - (0.03 * 0.03));
    // The point arrives with 6 m/s against the ball, which comes with 1. Any rates that give it this speed do the same.
    for (const share of [0, 0.4, 1]) {
      const rate: number = 6 / 0.3;
      const { bodies: [, away], touches: [met] } = resolve({ bodies: [arm([share * rate, (1 - share) * rate]), target], touches });
      near(met?.mass, 1 / (mobility + 1 / 0.4), 1e-12);
      same(away?.linear, AutoMovieGeometryVector3.create(1 - (1.6 * 7) / (mobility + 1 / 0.4) / 0.4), 1e-11);
    }
  });

  test("a pair that passes, parts, or does not answer keeps its speeds to the last bit", (): void => {
    const { between, direction } = draws(4);
    const body: Body = chain(4, zero, { between, direction });
    const other: Body = ball(2, AutoMovieGeometryVector3.create(-9, 1), AutoMovieGeometryVector3.create(1));
    const met = (a: boolean, b: boolean, response: AutoMoviePhysicsImpact.IResponse | null, normal = 1) =>
      resolve({ bodies: [body, other], touches: [touch(side(0, 3, a), side(1, 0, b), AutoMovieGeometryVector3.create(0.9), response, AutoMovieGeometryVector3.create(normal))] });
    for (const { bodies: [one, two], touches: [through], lost } of [
      met(true, true, null), met(false, false, answer(1, 1)), met(true, true, answer(1, 1), -1),
    ]) {
      assert.deepEqual([one.linear, one.angular], [body.links[0].linear, body.links[0].angular]);
      assert.deepEqual(two, { linear: other.links[0].linear, angular: zero, rates: new Float64Array() });
      assert.equal(through.kind, "none");
      assert.equal(lost, 0);
    }
    // A side that goes on is a wall that moves with the speed of its point.
    const { bodies: [kept, away] } = met(false, true, answer(0.5, 0.4));
    const last: Link = body.links[3];
    const wall: IAutoMovieVector3 = AutoMovieGeometryVector3.add(last.linear, AutoMovieGeometryVector3.cross(spin(last.angular), AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.create(0.9), last.origin)));
    const { bodies: [still] } = resolve({
      bodies: [ball(2, AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.create(-9, 1), wall), AutoMovieGeometryVector3.create(1))],
      touches: [touch(side(-1), side(0), AutoMovieGeometryVector3.create(0.9), answer(0.5, 0.4), AutoMovieGeometryVector3.create(1))],
    });
    assert.deepEqual(kept.linear, body.links[0].linear);
    same(AutoMovieGeometryVector3.subtract(away.linear, wall), still.linear, 1e-12);
  });

  test("a bound stops its joint one way and lets it go the other", (): void => {
    const strike = (state: "free" | "least" | "most" | "stiff"): number | undefined => {
      const door: Body = {
        body: 0, root: "keeps", freedoms: [{ link: 0, last: 0, turns: true, axis: AutoMovieGeometryVector3.create(0, 0, 1), place: zero, state }],
        links: [{ ...block(1, AutoMovieGeometryVector3.create(1), AutoMovieGeometryVector3.create(0.5), zero), origin: zero }],
      };
      return resolve({ bodies: [door, ball(1, AutoMovieGeometryVector3.create(0, -2), AutoMovieGeometryVector3.create(1, 0.1))], touches: [touch(side(0), side(1), AutoMovieGeometryVector3.create(1), answer(0.5))] }).bodies[1]?.linear.y;
    };
    // The end of a hinged bar shows a third of its mass, so the common speed is -1.5.
    for (const state of ["free", "most"] as const) near(strike(state), -1.5 + 0.5 * 0.5, 1e-12);
    // At the least angle it cannot give way. The bar stops the ball as a wall does.
    for (const state of ["least", "stiff"] as const) near(strike(state), 1, 1e-12);
  });

  test("joins hold through the push, and contradicting ones are named", (): void => {
    const unit: Float64Array = Float64Array.from({ length: 36 }, (_, at) => (at % 7 === 0 ? 1 : 0));
    const [left, right] = [ball(1, zero), ball(2, zero, AutoMovieGeometryVector3.create(1))];
    const weld: AutoMoviePhysicsImpact.IJoin = { statement: 7, a: side(0), b: side(1), point: AutoMovieGeometryVector3.create(0.5), rows: unit, speeds: new Float64Array(6) };
    const { bodies: [one, two], touches: [met], joins: [push] } = resolve({
      bodies: [left, right, ball(1, AutoMovieGeometryVector3.create(-3), AutoMovieGeometryVector3.create(1.2))],
      touches: [touch(side(1), side(2), AutoMovieGeometryVector3.create(1.1), answer(0), AutoMovieGeometryVector3.create(1))], joins: [weld],
    });
    // Both welded balls stop the third as one mass of 3 kg, and the first gets its share.
    same(one?.linear, AutoMovieGeometryVector3.create(-0.75), 1e-12);
    same(two?.linear, AutoMovieGeometryVector3.create(-0.75), 1e-12);
    near(met?.mass, 0.75, 1e-12);
    near(push?.[3], 0.75, 1e-12);

    const pull = (statement: number, speed: number): AutoMoviePhysicsImpact.IJoin => ({
      statement, a: side(-1), b: side(0), point: zero, rows: Float64Array.of(0, 0, 0, 1, 0, 0), speeds: Float64Array.of(speed),
    });
    near(resolve({ bodies: [left], joins: [pull(4, 2), pull(5, 2)] }).bodies[0]?.linear.x, 2, 1e-12);
    const result = ask({ bodies: [left], joins: [pull(4, 2), pull(5, 1)] });
    assert.ok(!result.success && result.errors[0].kind === "conflict");
    // The first of both holds.
    assert.deepEqual(result.errors[0].value, [5, 4]);
    near(result.value.bodies[0]?.linear.x, 2, 1e-12);
  });

  test.each([8, 16])("uses a point list only on overflow for %i pushes and restores the same motion", (count) => {
    const mean = vi.spyOn(AutoMovieGeometryVector3, "mean");
    try {
      const run = (x: number) => {
        const center = AutoMovieGeometryVector3.create(x);
        return resolve({
          bodies: [ball(2, zero, center)],
          pushes: Array.from({ length: count }, () => ({
            on: side(0), point: center, impulse: AutoMovieGeometryVector3.create(0, 2 / count), moment: null,
          })),
        });
      };
      const original = run(0);
      same(original.bodies[0]?.linear, up, 1e-12);
      same(original.bodies[0]?.angular, zero, 1e-12);
      const shifted = run(1e6);
      const finitePoints = mean.mock.calls.reduce((sum, [points]) => sum + points.length, 0);
      assert.deepEqual(shifted, original);
      assert.deepEqual(run(Number.MAX_VALUE), original);
      assert.deepEqual(run(0), original);
      assert.equal(finitePoints, 0);
      assert.deepEqual(mean.mock.calls.map(([points]) => points.length), [count]);
    } finally {
      mean.mockRestore();
    }
  });

  test("matches fresh impulses and findings after contact edits and undo", () => {
    const bodies = [ball(2, AutoMovieGeometryVector3.create(0, -2), AutoMovieGeometryVector3.create(0, 0.1))];
    const touches = [touch(side(-1), side(0), zero, answer(0.5))];
    const original = ask({ bodies, touches });
    for (const restitution of [1, 0, 0.5]) {
      touches[0] = touch(side(-1), side(0), zero, answer(restitution));
      const actual = ask({ bodies, touches });
      assert.deepEqual(actual, ask({
        bodies: [ball(2, AutoMovieGeometryVector3.create(0, -2), AutoMovieGeometryVector3.create(0, 0.1))],
        touches: [touch(side(-1), side(0), zero, answer(restitution))],
      }));
      near(actual.value.touches[0]?.impulse.y, 4 * (1 + restitution), 1e-12);
      if (restitution === 0.5) assert.deepEqual(actual, original);
    }
  });

  test("a declared push changes speed and turning by its mass", (): void => {
    const { bodies: [after], lost } = resolve({
      bodies: [ball(2, AutoMovieGeometryVector3.create(1))],
      pushes: [{ on: side(0), point: AutoMovieGeometryVector3.create(0, 0.1), impulse: AutoMovieGeometryVector3.create(4), moment: AutoMovieGeometryVector3.create(0, 0.02) }],
    });
    same(after?.linear, AutoMovieGeometryVector3.create(3), 1e-12);
    same(after?.angular, AutoMovieGeometryVector3.create(0, AutoMovieGeometryMath.degrees(0.02 / 0.008), -AutoMovieGeometryMath.degrees(0.4 / 0.008)), 1e-9);
    near(lost, -(8 + ((0.02 * 0.02) + (0.4 * 0.4)) / 0.016), 1e-9);
  });

  test("speeds do not change with the size of everything", (): void => {
    const at = (size: number) => resolve({
      bodies: [ball(AutoMovieGeometryMath.pow(size, 3), AutoMovieGeometryVector3.create(1, 2), AutoMovieGeometryVector3.create(0, -0.1 * size), 0.1 * size), ball(4 * AutoMovieGeometryMath.pow(size, 3), AutoMovieGeometryVector3.create(0, -3), AutoMovieGeometryVector3.create(0, 0.1 * size), 0.1 * size)],
      touches: [touch(side(0), side(1), zero, answer(0.4, 0.2, false))],
    });
    const base = at(1);
    for (const size of [0.01, 100]) {
      const scaled = at(size);
      for (const [index, { linear }] of scaled.bodies.entries()) same(linear, base.bodies[index].linear, 1e-12);
      same(AutoMovieGeometryVector3.scale(scaled.touches[0].impulse, 1 / AutoMovieGeometryMath.pow(size, 3)), base.touches[0].impulse, 1e-11);
    }
  });

  test("the length of a touch is half a swing on the spring of both materials", (): void => {
    const { touches: [met] } = resolve({
      bodies: [ball(2, AutoMovieGeometryVector3.create(0, -1))], touches: [touch(side(-1), side(0), AutoMovieGeometryVector3.create(0, -0.1), { ...answer(0.5), compliance: 8e-8 })],
    });
    near(met?.lasts ?? undefined, Math.PI * 4e-4, 1e-15);
  });

  test("what is unknown or has no direction is told beside the answer", (): void => {
    const [link] = ball(1, AutoMovieGeometryVector3.create(0, -1)).links;
    const bodies = (more: Partial<Link>): readonly Body[] => [{ body: 0, root: "answers", freedoms: [], links: [{ ...link, ...more }] }];
    const touches = [touch(side(-1), side(0), AutoMovieGeometryVector3.create(0, -0.1), answer(0))];
    // Against the ground every mass stops alike, so an assumed one only warns.
    const assumed = ask({ bodies: bodies({ mass: null }), touches });
    assert.ok(assumed.success && assumed.warnings?.[0]?.kind === "missing");
    near(assumed.value.bodies[0]?.linear.y, 0, 1e-12);
    // Nothing resists there, so nothing can push it.
    const [light, { bodies: [through] }] = tell({ bodies: bodies({ mass: 0, inertia: new Float64Array(6) }), touches });
    assert.equal(light, "range");
    near(through.linear.y, -1, 0);
    // The line from the ground to the centre tells the direction.
    const [blind, { bodies: [stopped] }] = tell({ bodies: bodies({}), touches: [{ ...touches[0], normal: zero }] });
    assert.equal(blind, "range");
    near(stopped.linear.y, 0, 1e-12);
    // A mass that nothing asks for may stay unknown.
    assert.equal(tell({ bodies: bodies({ mass: null }), touches: [{ ...touches[0], response: null }] })[0], undefined);
  });

  test("only an unknown mass needs the solids and only their placement needs a frame", () => {
    const stated = { mass: 4, centre: zero, moments: AutoMovieGeometryVector3.create(2, 2, 2), products: zero };
    const work: number[][] = [];
    for (const count of [8, 16]) {
      let lists = 0;
      let placements = 0;
      let faces = 0;
      let closed = false;
      const solids = Array.from({ length: count }, (_, i) => ({
        kind: "mesh" as const, id: String(i), material: "foam",
        get closed() { return closed; },
        get transform() {
          ++placements;
          return { position: zero, rotation: { ...zero, w: 1 } };
        },
        positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
        get indices() {
          ++faces;
          return Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3);
        },
      }));
      function weigh(mass: typeof stated | null) {
        lists = placements = faces = 0;
        const result = AutoMoviePhysicsImpact.weigh({
          mass,
          get solids() { ++lists; return solids; },
        });
        work.push([lists, placements, faces]);
        return result;
      }
      assert.equal(weigh(stated), stated);
      const open = weigh(null);
      assert.equal(open.mass, 1);
      closed = true;
      const full = weigh(null);
      near(full.mass, 1000 * count / 6, 1e-9);
      assert.deepEqual(full.centre, AutoMovieGeometryVector3.create(0.5, 0.5, 0.5));
      near(full.moments.x, 0.3 * full.mass, 1e-9);
      closed = false;
      assert.deepEqual(weigh(null), open);
      assert.equal(weigh(stated), stated);
    }
    assert.deepEqual(work, [8, 16].flatMap((n) => [
      [0, 0, 0], [1, n, 0], [1, n, n], [1, n, 0], [0, 0, 0],
    ]));
  });

  test("weigh returns stated link mass verbatim and rescales assumed solid mass across shapes", (): void => {
    const stated = {
      mass: 4.5,
      centre: AutoMovieGeometryVector3.create(0.1, -0.2, 0.3),
      moments: AutoMovieGeometryVector3.create(0.5, 0.6, 0.7),
      products: AutoMovieGeometryVector3.create(0.01, -0.02, 0.03),
    };
    assert.equal(AutoMoviePhysicsImpact.weigh({ mass: stated, solids: [] }), stated);

    const still = { x: 0, y: 0, z: 0, w: 1 };
    const boxSolid = (sL: number) => ({
      kind: "box" as const,
      id: "b",
      material: "wood",
      halfExtents: { x: 0.1 * sL, y: 0.2 * sL, z: 0.15 * sL },
      transform: { position: zero, rotation: still },
    });
    const base = AutoMoviePhysicsImpact.weigh({ mass: null, solids: [boxSolid(1)] });
    const sL: number = 2.5;
    const scaled = AutoMoviePhysicsImpact.weigh({ mass: null, solids: [boxSolid(sL)] });
    // Box 0.2 x 0.4 x 0.3 at water density 1000 kg/m^3 -> 24 kg and even-ball moment (2/5) * 24 * 0.0725 = 0.696.
    near(base.mass, 24, 1e-12);
    near(base.moments.x, 0.696, 1e-12);
    near(scaled.mass / base.mass, AutoMovieGeometryMath.pow(sL, 3), 1e-12);
    near(scaled.moments.x / base.moments.x, AutoMovieGeometryMath.pow(sL, 5), 1e-12);
  });

  test("a common velocity cannot hide a rebound or an impossible pair of closing walls", () => {
    for (const speed of [0, 2 ** 31, -(2 ** 31)]) {
      const bodies: Body[] = [
        ball(1, AutoMovieGeometryVector3.create(0, speed)),
        { ...ball(1, AutoMovieGeometryVector3.create(0, speed + 1), AutoMovieGeometryVector3.create(0, -0.2)), body: 1, root: "keeps" },
        { ...ball(1, AutoMovieGeometryVector3.create(0, speed - 1), AutoMovieGeometryVector3.create(0, 0.2)), body: 2, root: "keeps" },
      ];
      const touches = [
        touch(side(1, 0, false), side(0), AutoMovieGeometryVector3.create(0, -0.1), answer(0)),
        touch(side(2, 0, false), side(0), AutoMovieGeometryVector3.create(0, 0.1), answer(0), AutoMovieGeometryVector3.create(0, -1)),
      ];
      const trapped = ask({ bodies, touches });
      assert.ok(!trapped.success && trapped.errors.some(({ kind }) => kind === "undecided"), String(speed));
      const free = resolve({ bodies, touches: [touches[0]!] });
      assert.equal(free.bodies[0]!.linear.y - speed, 1);
      assert.equal(free.touches[0]!.impulse.y, 1);
    }
  });

  test("frictionless compliant impacts keep momentum, restitution, duration and energy loss at two scales", () => {
    const [m1, m2, e, compliance] = [1, 3, 0.5, 1e-4];
    const effective = (m1 * m2) / (m1 + m2);
    for (const scale of [1, 1e-3]) {
      const v = 2 * scale;
      const bodies: Body[] = [
        { ...ball(m1, AutoMovieGeometryVector3.create(v, 0, 0)), body: 0 },
        { ...ball(m2, AutoMovieGeometryVector3.create(-v, 0, 0), AutoMovieGeometryVector3.create(0.2, 0, 0)), body: 1 },
      ];
      const response: AutoMoviePhysicsImpact.IResponse = { friction: 0, restitution: e, stated: true, compliance };
      const result = ask({
        bodies,
        touches: [touch(side(0), side(1), AutoMovieGeometryVector3.create(0.1, 0, 0), response, AutoMovieGeometryVector3.create(1, 0, 0))],
      });
      assert.ok(result.success, result.success ? "" : result.errors[0]?.reason);
      const impact = result.value;
      const closing = 2 * v;
      const impulse = effective * (1 + e) * closing;
      const touched = impact.touches[0]!;
      near(touched.impulse.x, impulse, 1e-9 * scale);
      near(touched.impulse.y, 0, 1e-12 * scale);
      near(touched.impulse.z, 0, 1e-12 * scale);
      near(touched.speed, closing, 1e-9 * scale);
      near(touched.mass, effective, 1e-12);
      near(touched.lasts ?? NaN, Math.PI * Math.sqrt(effective * compliance), 1e-9);
      const v0 = v - impulse / m1;
      const v1 = -v + impulse / m2;
      near(impact.bodies[0]!.linear.x, v0, 1e-9 * scale);
      near(impact.bodies[1]!.linear.x, v1, 1e-9 * scale);
      near(v0 - v1, -e * closing, 1e-9 * scale);
      near(m1 * v0 + m2 * v1, m1 * v + m2 * -v, 1e-9 * scale);
      near(impact.lost, 0.5 * effective * (1 - e * e) * closing * closing, 1e-8 * scale * scale);
    }
  });

  test("reports undecided when opposing non-answering walls close on a body, and rescales respond compliance by units", (): void => {
    // Two non-answering walls closing on a rigid ball from opposite sides cannot both separate,
    // exhausting the round budget and reporting an undecided finding.
    const result = ask({
      bodies: [
        ball(1, AutoMovieGeometryVector3.create(0, 0), AutoMovieGeometryVector3.create(0, 0), 0.1),
        { ...ball(1, AutoMovieGeometryVector3.create(0, 1), AutoMovieGeometryVector3.create(0, -0.2), 0.1), body: 1, root: "keeps" },
        { ...ball(1, AutoMovieGeometryVector3.create(0, -1), AutoMovieGeometryVector3.create(0, 0.2), 0.1), body: 2, root: "keeps" },
      ],
      touches: [
        touch(side(1, 0, false), side(0, 0, true), AutoMovieGeometryVector3.create(0, -0.1), answer(0, 0, false), AutoMovieGeometryVector3.create(0, 1)),
        touch(side(2, 0, false), side(0, 0, true), AutoMovieGeometryVector3.create(0, 0.1), answer(0, 0, false), AutoMovieGeometryVector3.create(0, -1)),
      ],
    });
    assert.equal(result.success, false);
    assert.ok(result.errors.some(({ kind }) => kind === "undecided"));

    // Two scales of the opposing walls: the approach-share branch stays invariant, retains
    // impulses and differs from the single-wall solution.
    const shares: number[] = [];
    for (const scale of [1, 1e-3]) {
      const request: AutoMoviePhysicsImpact.IProps = {
        joins: [], pushes: [],
        bodies: [
          ball(1, AutoMovieGeometryVector3.create(0, 0), AutoMovieGeometryVector3.create(0, 0), 0.1),
          { ...ball(1, AutoMovieGeometryVector3.create(0, 1 * scale), AutoMovieGeometryVector3.create(0, -0.2), 0.1), body: 1, root: "keeps" },
          { ...ball(1, AutoMovieGeometryVector3.create(0, -1 * scale), AutoMovieGeometryVector3.create(0, 0.2), 0.1), body: 2, root: "keeps" },
        ],
        touches: [
          touch(side(1, 0, false), side(0, 0, true), AutoMovieGeometryVector3.create(0, -0.1), answer(0, 0, false), AutoMovieGeometryVector3.create(0, 1)),
          touch(side(2, 0, false), side(0, 0, true), AutoMovieGeometryVector3.create(0, 0.1), answer(0, 0, false), AutoMovieGeometryVector3.create(0, -1)),
        ],
      };
      const trapped = ask(request);
      assert.equal(trapped.success, false);
      const finding = trapped.errors.find(({ kind }) => kind === "undecided");
      assert.ok(finding && finding.reason.includes("still approach"), finding?.reason);
      assert.ok(!finding.reason.includes("Contact pushes converged"));
      const share = Number(finding.value);
      assert.ok(share > 1 / 1000, `approach share ${share} must exceed ENDED`);
      shares.push(share);
      assert.ok(trapped.value !== null);
      assert.equal(trapped.value.touches.length, 2);
      assert.ok(trapped.value.touches.every(({ impulse }) =>
        Number.isFinite(impulse.x) && Number.isFinite(impulse.y) && Number.isFinite(impulse.z)));
      assert.ok(trapped.value.touches.some(({ impulse }) => Math.abs(impulse.y) > 0));
      assert.ok(Number.isFinite(trapped.value.bodies[0]!.linear.y));
      // Independent relative normal velocities from the returned bodies and row scale.
      const bodyY = trapped.value.bodies[0]!.linear.y;
      const closing = Math.max(0, scale - bodyY, scale + bodyY);
      const independent = closing / scale;
      assert.ok(Math.abs(share - independent) <= 1e-6,
        `share=${share}, bodyY=${bodyY}, independent=${independent}`);
      const mirrored = ask({ ...request, touches: [...request.touches].reverse() });
      assert.ok(!mirrored.success && mirrored.value);
      assert.deepEqual(mirrored.errors.map(({ kind }) => kind), ["undecided"]);
      const speed = mirrored.value.bodies[0]!.linear.y;
      near(Number(mirrored.errors[0]!.value), Math.max(scale + speed, scale - speed) / scale, 1e-6);
      near(speed, -bodyY, 1e-6 * scale);
      assert.deepEqual(ask(request), trapped);
      // At a capped solve the unit mass still receives the vector sum of
      // the two pushes. The retained walls have no tangential motion.
      for (const order of [request.touches, [...request.touches].reverse()]) {
        const sliding = ask({
          ...request,
          bodies: [ball(1, AutoMovieGeometryVector3.create(4 * scale)), ...request.bodies.slice(1)],
          touches: order.map((contact) => ({ ...contact, response: answer(0, 0.001, false) })),
        });
        assert.ok(!sliding.success && sliding.value);
        assert.deepEqual(sliding.errors.map(({ kind }) => kind), ["undecided"]);
        const body = sliding.value.bodies[0]!;
        const pushes = sliding.value.touches;
        assert.equal(pushes.length, 2);
        near(body.linear.y, pushes[0]!.impulse.y + pushes[1]!.impulse.y, 1e-12 * scale);
        near(body.linear.x, 4 * scale + pushes[0]!.impulse.x + pushes[1]!.impulse.x, 1e-12 * scale);
        for (const [index, hit] of pushes.entries()) {
          const lever = order[index]!.point;
          const relative = body.linear.x - spin(body.angular).z * lever.y;
          assert.ok(relative > 0);
          assert.equal(hit.kind, "slides");
          near(hit.slip.x, relative, 1e-12 * scale);
          assert.ok(hit.impulse.x < 0);
          near(-hit.impulse.x, 0.001 * Math.abs(hit.impulse.y), 1e-12 * scale);
        }
      }
      // Single wall answers: the ball is carried at the wall speed, with no failure.
      const single = resolve({
        bodies: [
          ball(1, AutoMovieGeometryVector3.create(0, 0), AutoMovieGeometryVector3.create(0, 0), 0.1),
          { ...ball(1, AutoMovieGeometryVector3.create(0, 1 * scale), AutoMovieGeometryVector3.create(0, -0.2), 0.1), body: 1, root: "keeps" },
        ],
        touches: [
          touch(side(1, 0, false), side(0, 0, true), AutoMovieGeometryVector3.create(0, -0.1), answer(0, 0, false), AutoMovieGeometryVector3.create(0, 1)),
        ],
      });
      near(single.bodies[0]!.linear.y, scale, 1e-9 * scale);
    }
    assert.equal(shares.length, 2);

    // AutoMoviePhysicsImpact.respond rescales compliance by sL / sF while keeping friction and restitution invariant.
    const sL: number = 2.5;
    const sF: number = 4.0;
    const wood = { id: "wood", friction: 0.4, restitution: 0.5, compliance: 2e-6, maximumCompression: 0.002 };
    const steel = { id: "steel", friction: 0.6, restitution: 0.7, compliance: 1e-6, maximumCompression: 0.001 };
    const baseResp = AutoMoviePhysicsImpact.respond({ a: wood, b: steel });
    const scaledResp = AutoMoviePhysicsImpact.respond({
      a: { ...wood, compliance: wood.compliance * (sL / sF), maximumCompression: wood.maximumCompression * sL },
      b: { ...steel, compliance: steel.compliance * (sL / sF), maximumCompression: steel.maximumCompression * sL },
    });
    assert.ok(baseResp.success && scaledResp.success);
    near(scaledResp.value.friction, baseResp.value.friction, 1e-12);
    near(scaledResp.value.restitution, baseResp.value.restitution, 1e-12);
    assert.ok(baseResp.value.compliance !== null && scaledResp.value.compliance !== null);
    near(scaledResp.value.compliance / baseResp.value.compliance, sL / sF, 1e-12);
  });
});
