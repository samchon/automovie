import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsImpact } from "./AutoMoviePhysicsImpact";

type Impact = typeof AutoMoviePhysicsImpact;
type Body = AutoMoviePhysicsImpact.IBody;
type Link = AutoMoviePhysicsImpact.ILink;

describe("Speeds after an impact", (): void => {
  const zero: Vector = V.create();
  const up: Vector = V.create(0, 1);
  const spin = (degrees: Vector): Vector => V.scale(degrees, Math3.radians(1));

  /** A solid sphere. */
  const ball = (mass: number, linear: Vector, centre: Vector = zero, radius = 0.1, angular: Vector = zero): Body => {
    const inertia: number = 0.4 * mass * radius ** 2;
    return {
      body: 0, root: "answers", freedoms: [],
      links: [{ origin: centre, centre, mass, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), linear, angular }],
    };
  };
  const side = (body: number, link = 0, answers = body >= 0): AutoMoviePhysicsImpact.ISide => ({ body, link, answers });
  const answer = (restitution: number, friction = 0, stated = true): AutoMoviePhysicsImpact.IResponse =>
    ({ friction, restitution, stated, compliance: null });
  const touch = (
    a: AutoMoviePhysicsImpact.ISide, b: AutoMoviePhysicsImpact.ISide, point: Vector,
    response: AutoMoviePhysicsImpact.IResponse | null, normal: Vector = up,
  ): AutoMoviePhysicsImpact.ITouch => ({ statement: -1, a, b, point, normal, response });
  const ask = (props: Partial<AutoMoviePhysicsImpact.IProps>): ReturnType<Impact["resolve"]> =>
    AutoMoviePhysicsImpact.resolve({ bodies: [], touches: [], joins: [], pushes: [], wanted: null, ...props });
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
  const same = (actual: Vector | undefined, expected: Vector, error: number): void => {
    assert.ok(actual && V.distance(actual, expected) <= error, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
  };

  /** The same draws in every run. */
  const draws = (...seed: number[]) => {
    let count: number = 0;
    const between = (low: number, high: number): number => low + (high - low) * Math3.seededValue(...seed, ++count);
    const direction = (): Vector => {
      const height: number = between(-1, 1);
      const angle: number = between(0, 2 * Math.PI);
      const across: number = Math.sqrt(1 - height * height);
      return V.create(across * Math3.cos(angle), height, across * Math3.sin(angle));
    };
    return { between, direction };
  };
  /** A box or a bar whose centre is `centre`. */
  const block = (mass: number, { x, y, z }: Vector, centre: Vector, linear: Vector, angular: Vector = zero): Link => ({
    origin: centre, centre, mass, linear, angular,
    inertia: Float64Array.of(mass * (y * y + z * z) / 12, mass * (z * z + x * x) / 12, mass * (x * x + y * y) / 12, 0, 0, 0),
  });
  /** An open chain in space with a hinge between each two links. All of it moves as one. */
  const chain = (count: number, begin: Vector, { between, direction }: ReturnType<typeof draws>): Body => {
    const linear: Vector = V.scale(direction(), between(0, 4));
    const angular: Vector = V.scale(direction(), between(0, 300));
    const links: Link[] = [];
    const freedoms: AutoMoviePhysicsImpact.IFreedom[] = [];
    let place: Vector = begin;
    for (let link: number = 0; link < count; ++link) {
      const next: Vector = V.addScaled(place, direction(), between(0.1, 0.4));
      const speed: Vector = V.add(linear, V.cross(spin(angular), V.subtract(place, begin)));
      links.push({ ...block(between(0.1, 8), V.create(0.1, 0.2, 0.3), V.mean([place, next]), speed, angular), origin: place });
      if (link) freedoms.push({ link, last: count - 1, turns: link % 3 > 0, axis: direction(), place, state: "free" });
      place = next;
    }
    return { body: 0, root: "answers", links, freedoms };
  };
  /** Kinetic energy and momentum of links whose speeds are known. */
  const sum = (links: readonly Link[]) => {
    let energy: number = 0;
    let momentum: Vector = zero;
    let turning: Vector = zero;
    for (const { mass, inertia, origin, centre, linear, angular } of links) {
      const w: Vector = spin(angular);
      const speed: Vector = V.add(linear, V.cross(w, V.subtract(centre, origin)));
      const own: Vector = V.create(inertia[0] * w.x, inertia[1] * w.y, inertia[2] * w.z);
      energy += ((mass ?? 0) * V.dot(speed, speed) + V.dot(w, own)) / 2;
      momentum = V.addScaled(momentum, speed, mass ?? 0);
      turning = V.add(turning, V.addScaled(own, V.cross(centre, speed), mass ?? 0));
    }
    return { energy, momentum, turning };
  };
  /** The links of an open chain with the speeds that an answer gives them. */
  const follow = ({ links, freedoms }: Body, { linear, angular, rates }: AutoMoviePhysicsImpact.IAfter): Link[] => {
    const moved: Link[] = [];
    for (const [index, link] of links.entries()) {
      const base: Link | undefined = moved[index - 1];
      let turn: Vector = base ? base.angular : angular;
      let speed: Vector = base ? V.add(base.linear, V.cross(spin(base.angular), V.subtract(link.origin, base.origin))) : linear;
      for (const [at, { link: first, turns, axis, place }] of freedoms.entries()) {
        if (first !== index) continue;
        if (turns) turn = V.addScaled(turn, axis, rates[at]);
        speed = turns
          ? V.add(speed, V.cross(V.scale(spin(axis), rates[at]), V.subtract(link.origin, place)))
          : V.addScaled(speed, axis, rates[at]);
      }
      moved.push({ ...link, linear: speed, angular: turn });
    }
    return moved;
  };

  test("a spinning ball leaves the ground with its share of the speed and what friction takes", (): void => {
    for (let index: number = 0; index < 200; ++index) {
      const { between, direction } = draws(1, index);
      const [radius, share, friction] = [between(0.02, 2), between(0, 1), between(0, 1)];
      const linear: Vector = V.create(between(-5, 5), -between(0.1, 9), between(-5, 5));
      const angular: Vector = V.scale(direction(), between(0, 900));
      const { bodies: [after], touches: [met] } = resolve({
        bodies: [ball(between(0.01, 90), linear, V.create(3, radius, 1), radius, angular)],
        touches: [touch(side(-1), side(0), V.create(3, 0, 1), answer(share, friction, index % 2 === 0))],
      });
      // A solid sphere stops slipping after 2 / 7 of its slip has gone.
      const slip: Vector = V.horizontal(V.add(linear, V.cross(spin(angular), V.create(0, -radius))));
      const lost: number = Math.min(friction * (1 + share) * -linear.y, (2 / 7) * V.length(slip));
      same(after?.linear, V.addScaled(V.create(linear.x, -share * linear.y, linear.z), V.normalize(slip), -lost), 1e-12);
      assert.equal(met?.kind, lost < (2 / 7) * V.length(slip) ? "slides" : "sticks");
    }
  });

  test("a slip at the arrival takes the friction in motion, and none takes that at rest", (): void => {
    // The way from the touch to the centre leans, so the push that stops the body needs 0.493 of itself across.
    const strike = (response: Partial<AutoMoviePhysicsImpact.IResponse>, across: number) => ({
      bodies: [ball(1, V.create(across, -1), V.create(0.3, 0.4), Math.sqrt(1 / 4.8))], touches: [touch(side(-1), side(0), zero, { ...answer(0), ...response })],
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
        bodies: [ball(ratio, V.create(0, 2)), ball(1, V.create(0, -4), V.create(0, 0.2))],
        touches: [touch(side(0), side(1), V.create(0, 0.1), answer(1))],
      });
      const common: number = (2 * ratio - 4) / (ratio + 1);
      near(lower?.linear.y, 2 * common - 2, 1e-12);
      near(upper?.linear.y, 2 * common + 4, 1e-12);
      near(lost, 0, 1e-12 * ratio + 1e-12);
    }
  });

  test("a row of balls hands the whole speed to its last one", (): void => {
    for (const [reverse, stated] of [[false, true], [false, false], [true, false]]) {
      const touches = [0, 1, 2, 3].map((one) => touch(side(one), side(one + 1), V.create(one + 0.5), answer(1, 0, stated), V.create(1)));
      const { bodies } = resolve({
        bodies: [0, 1, 2, 3, 4].map((one) => ball(1, V.create(one ? 0 : 3), V.create(one), 0.5)),
        touches: reverse ? touches.reverse() : touches,
      });
      for (const [index, { linear }] of bodies.entries()) near(linear.x, index === 4 ? 3 : 0, 1e-12);
    }
    // Without a rebound all go on together, however many stand in the row.
    const { bodies } = resolve({
      bodies: [0, 1, 2, 3, 4].map((one) => ball(1, V.create(one ? 0 : 3), V.create(one), 0.5)),
      touches: [0, 1, 2, 3].map((one) => touch(side(one), side(one + 1), V.create(one + 0.5), answer(0), V.create(1))),
    });
    for (const { linear } of bodies) near(linear.x, 0.6, 1e-12);
  });

  test("a level box leaves its four corners without turning", (): void => {
    for (const share of [0, 0.5, 1])
      for (const stated of [true, false]) {
        const { bodies: [after], touches } = resolve({
          bodies: [{ body: 0, root: "answers", freedoms: [], links: [block(3, V.create(0.6, 0.4, 0.8), V.create(0, 0.2), V.create(0, -2))] }],
          touches: [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, z]) => touch(side(-1), side(0), V.create(0.3 * x, 0, 0.4 * z), answer(share, 0, stated))),
        });
        same(after?.linear, V.create(0, 2 * share), 1e-9);
        same(after?.angular, zero, 1e-7);
        near(touches.reduce((total, { impulse }) => total + impulse.y, 0), 6 * (1 + share), 1e-9);
      }
  });

  test("a heavy ball stops on a light one that rests, and leaves it with all energy at a full rebound", (): void => {
    for (const mass of [1, 100, 1e5])
      for (const share of [0, 0.5, 1]) {
        const { bodies: [light, heavy], lost } = resolve({
          bodies: [ball(1, zero, V.create(0, 0.1)), ball(mass, V.create(0, -1), V.create(0, 0.3))],
          touches: [touch(side(-1), side(0), zero, answer(share, 0, false)), touch(side(0), side(1), V.create(0, 0.2), answer(share, 0, false))],
        });
        assert.ok(light && heavy && light.linear.y > -1e-7 && heavy.linear.y - light.linear.y > -1e-7);
        const left: number = (light.linear.y ** 2 + mass * heavy.linear.y ** 2) / 2;
        near(lost, mass / 2 - left, 1e-9 * mass);
        // Between great masses the light one is met without an end, so the heavy one stops.
        if (share < 1 && mass > 1) near(heavy.linear.y, 0, 1e-7);
        if (share === 1) near(left, mass / 2, 1e-9 * mass);
      }
  });

  test("energy never grows by materials, and momentum stays about any point", (): void => {
    for (let index: number = 0; index < 100; ++index) {
      const way = draws(2, index);
      const count: number = 2 + (index % 29);
      const stated: boolean = index % 2 === 0;
      const share: number = way.between(0, stated ? 1.2 : 1);
      const bodies: readonly Body[] = [chain(count, zero, way), chain(1 + (index % 4), V.create(1), way)];
      const normal: Vector = way.direction();
      const { bodies: after, touches: [met], lost } = resolve({
        bodies, touches: [touch(side(0, index % count), side(1), V.create(0.5, 0.1), answer(share, way.between(0, 1.5), stated), normal)],
      });
      const [before, end] = [bodies.flatMap(({ links }) => links), bodies.flatMap((body, one) => follow(body, after[one]))].map(sum);
      near(lost, before.energy - end.energy, 1e-11 * before.energy);
      same(end.momentum, before.momentum, 1e-10);
      same(end.turning, before.turning, 1e-10);
      if (!stated) assert.ok(lost >= -1e-12 * before.energy);
      if (!stated || !met || met.kind === "none") continue;
      const [a, b] = [bodies[0], bodies[1]].map((body, one) => {
        const link: Link = follow(body, after[one])[one ? 0 : index % count];
        return V.add(link.linear, V.cross(spin(link.angular), V.subtract(V.create(0.5, 0.1), link.origin)));
      });
      near(V.dot(normal, V.subtract(b, a)), share * met.speed, 1e-10);
    }
  });

  test("a slanted rod parts as its push grows step by step", (): void => {
    let compared: number = 0;
    for (const degrees of [5, 25, 45, 70, 85])
      for (const friction of [0, 0.2, 0.6, 1.5])
        for (const slide of [-3, 0, 2]) {
          const share: number = 0.5;
          const [x, y] = [Math3.cos(Math3.radians(degrees)), Math3.sin(Math3.radians(degrees))];
          const links: readonly Link[] = [{ ...block(2, zero, V.create(x, y), V.create(slide, -1)), inertia: Float64Array.of(1, 1, 2 / 3, 0, 0, 0) }];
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
          near(after?.linear.x, slide + rub / 2, 1e-4);        }
  });

  test("a stiff joint puts more mass behind the touch", (): void => {
    const bars = (state: "free" | "stiff"): Body => ({
      body: 0, root: "answers",
      freedoms: [{ link: 1, last: 1, turns: true, axis: V.create(0, 0, 1), place: V.create(1), state }],
      links: [0.5, 1.5].map((x) => ({ ...block(1, V.create(1), V.create(x), V.create(0, -1)), inertia: Float64Array.of(1e-6, 1 / 12, 1 / 12, 0, 0, 0) })),
    });
    const mass = (state: "free" | "stiff"): number | undefined =>
      resolve({ bodies: [bars(state)], touches: [touch(side(-1), side(0, 1), V.create(2), answer(0))] }).touches[0]?.mass;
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
        freedoms: [zero, V.create(0.3)].map((place, link) => ({ link, last: 1, turns: true, axis: V.create(0, 0, 1), place, state: "free" as const })),
        links: [
          { ...block(2, V.create(0.3), V.create(0.15), V.create(), V.create(0, 0, Math3.degrees(first))), origin: zero },
          { ...block(1, V.create(0, 0.3), V.create(0.3, 0.15), V.create(0, 0.3 * first), V.create(0, 0, Math3.degrees(second))), origin: V.create(0.3) },
        ],
      };
    };
    const point: Vector = V.create(0.3, 0.3);
    const touches = [touch(side(0, 1), side(1), point, answer(0.6), V.create(-1))];
    const target: Body = ball(0.4, V.create(1), V.create(0.2, 0.3));
    // Both joints give the point the same speed along -x, 0.3 for each unit. Their mass
    // matrix is 0.18, 0.03 and 0.03 between them, so the end moves by 3 for a unit push.
    const mobility: number = (0.3 ** 2 * (0.18 + 0.03 - 2 * 0.03)) / (0.18 * 0.03 - 0.03 ** 2);
    const wanted: AutoMoviePhysicsImpact.IWanted = { touch: 0, linear: V.create(-6), angular: null };
    const { needed, touches: [met] } = resolve({ bodies: [arm([0, 0]), target], touches, wanted });
    near(met?.mass, 1 / (mobility + 1 / 0.4), 1e-12);
    // The push is 0.4 kg times 7 m/s, and the closing speed is that push over 1.6 of the mass.
    near(needed?.x, 1 - (0.4 * 7 * (mobility + 1 / 0.4)) / 1.6, 1e-12);
    // Any rates that give the point this speed send the ball away as wanted.
    for (const share of [0, 0.4, 1]) {
      const rate: number = -(needed?.x ?? 0) / 0.3;
      const { bodies: [, away] } = resolve({ bodies: [arm([share * rate, (1 - share) * rate]), target], touches });
      same(away?.linear, wanted.linear, 1e-11);
    }
  });

  test("the arrival that a wish needs gives the wish, with a turning too", (): void => {
    let [asked, parted]: [number, number] = [0, 0];
    for (let index: number = 0; index < 300; ++index) {
      const way = draws(3, index);
      const [radius, normal, centre] = [0.1, way.direction(), V.create(1)];
      const point: Vector = V.addScaled(centre, normal, -radius);
      const striker: Body = chain(1 + (index % 6), zero, way);
      const target: Body = ball(way.between(0.1, 10), V.scale(way.direction(), way.between(0, 4)), centre, radius, V.scale(way.direction(), way.between(0, 500)));
      const [{ mass, inertia, linear, angular }] = target.links;
      const touches = [touch(side(0, striker.links.length - 1), side(1), point, answer(way.between(0, 1), way.between(0.2, 1.2), index % 2 === 0), normal)];
      const change: Vector = V.scale(V.addScaled(normal, way.direction(), way.between(0, 0.8)), way.between(1, 9));
      const turn: Vector = V.scale(V.cross(V.scale(normal, -radius), change), Math3.degrees((mass ?? 0) / inertia[0]));
      const wanted: AutoMoviePhysicsImpact.IWanted = { touch: 0, linear: V.add(linear, change), angular: index % 3 ? null : V.add(angular, turn) };
      const result = ask({ bodies: [striker, target], touches, wanted });
      if (!result.success) {
        const { friction, restitution, stated } = touches[0].response!;
        const along: number = V.dot(change, normal);
        const lean: number = Math3.degrees(Math3.atan2(V.length(V.addScaled(change, normal, -along)), along) - Math3.atan2(friction, 1));
        assert.equal(result.errors[0]?.kind, "missed");
        if (lean > 0) {
          // A push outside the friction is told by the angle that is missing, and the nearest one is played.
          const { needed, touches: [{ impulse }] } = result.value;
          if (!needed) continue;
          const held: number = V.dot(impulse, normal);
          near(held, (mass ?? 0) * along, 1e-8);
          near(V.length(V.addScaled(impulse, normal, -held)), friction * held, 1e-8);
          near(result.errors[0]?.value as number, lean, 1e-9);
          continue;
        }
        // Else friction drives the point of the striker away, so that they would part before they touch.
        const push: Vector = V.scale(change, mass ?? 0);
        const { bodies: [pushed] } = resolve({
          bodies: [striker, target],
          pushes: [{ on: side(0, striker.links.length - 1), point, impulse: V.scale(push, -1), moment: null }, { on: side(1), point, impulse: push, moment: null }],
        });
        const [old, now]: readonly Link[] = [striker.links[striker.links.length - 1], follow(striker, pushed)[striker.links.length - 1]];
        const speedOf = ({ origin, linear: own, angular: turning }: Link): number => V.dot(V.add(own, V.cross(spin(turning), V.subtract(point, origin))), normal);
        const gain: number = V.dot(V.add(change, V.cross(spin(turn), V.scale(normal, -radius))), normal) - speedOf(now) + speedOf(old);
        assert.ok(gain <= 0 || !stated);
        if (stated) near(result.errors[0]?.value as number, -gain / (1 + restitution), 1e-9);
        assert.ok((result.errors[0]?.value as number) >= 0);
        ++parted;
        continue;
      }
      ++asked;
      const last: Link = striker.links[striker.links.length - 1];
      const own: Vector = V.add(last.linear, V.cross(spin(last.angular), V.subtract(point, last.origin)));
      const moved: Body = { ...striker, links: striker.links.map((link) => ({ ...link, linear: V.add(link.linear, V.subtract(result.value.needed!, own)) })) };
      const { bodies: [, away] } = resolve({ bodies: [moved, target], touches });
      same(away?.linear, wanted.linear, 1e-10);
      if (wanted.angular) same(away?.angular, wanted.angular, 1e-7);
    }
    assert.ok(asked > 100 && parted < 10);
  });

  test("a wish that nothing gives is told, and the nearest one is played", (): void => {
    const bodies: readonly Body[] = [ball(3, zero), ball(1, zero, V.create(0, 0.2))];
    const touches = [touch(side(0), side(1), V.create(0, 0.1), answer(0.5, 0.3))];
    const wish = (linear: Vector, angular: Vector | null = null): Partial<AutoMoviePhysicsImpact.IProps> => ({ bodies, touches, wanted: { touch: 0, linear, angular } });
    assert.equal(tell(wish(V.create(0, 5)))[0], undefined);
    // The push along the normal stays, and that across it is what friction gives.
    const [steep, { bodies: [, slid] }] = tell(wish(V.create(5, 5)));
    assert.equal(steep, "missed");
    same(slid.linear, V.create(1.5, 5), 1e-9);
    const [turned, { bodies: [, straight] }] = tell(wish(V.create(0, 5), V.create(0, 90)));
    assert.equal(turned, "missed");
    same(straight.linear, V.create(0, 5), 1e-9);
    same(straight.angular, zero, 1e-9);
    // A pull is no push of a touch, so the balls rest as they did.
    const [pulled, { needed: none, bodies: [, rests] }] = tell(wish(V.create(0, -5)));
    assert.deepEqual([pulled, none], ["missed", null]);
    same(rests.linear, zero, 0);
    // The struck ball rests under a lid that it would be driven into.
    const lid = touch(side(1), side(-1), V.create(0, 0.3), answer(0));
    assert.equal(tell({ ...wish(V.create(0, 5)), touches: [...touches, lid] })[0], "missed");
    // It is passed through, or led.
    for (const more of [{ touches: [{ ...touches[0], response: null }] }, { bodies: [bodies[0], { ...bodies[1], root: "keeps" as const }] }]) {
      const [kind, { needed, bodies: [, kept] }] = tell({ ...wish(V.create(0, 5)), ...more });
      assert.deepEqual([kind, needed], ["unsupported", null]);
      same(kept.linear, zero, 0);
    }
  });

  test("a pair that passes, parts, or does not answer keeps its speeds to the last bit", (): void => {
    const { between, direction } = draws(4);
    const body: Body = chain(4, zero, { between, direction });
    const other: Body = ball(2, V.create(-9, 1), V.create(1));
    const met = (a: boolean, b: boolean, response: AutoMoviePhysicsImpact.IResponse | null, normal = 1) =>
      resolve({ bodies: [body, other], touches: [touch(side(0, 3, a), side(1, 0, b), V.create(0.9), response, V.create(normal))] });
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
    const wall: Vector = V.add(last.linear, V.cross(spin(last.angular), V.subtract(V.create(0.9), last.origin)));
    const { bodies: [still] } = resolve({
      bodies: [ball(2, V.subtract(V.create(-9, 1), wall), V.create(1))],
      touches: [touch(side(-1), side(0), V.create(0.9), answer(0.5, 0.4), V.create(1))],
    });
    assert.deepEqual(kept.linear, body.links[0].linear);
    same(V.subtract(away.linear, wall), still.linear, 1e-12);
  });

  test("a bound stops its joint one way and lets it go the other", (): void => {
    const strike = (state: "free" | "least" | "most" | "stiff"): number | undefined => {
      const door: Body = {
        body: 0, root: "keeps", freedoms: [{ link: 0, last: 0, turns: true, axis: V.create(0, 0, 1), place: zero, state }],
        links: [{ ...block(1, V.create(1), V.create(0.5), zero), origin: zero }],
      };
      return resolve({ bodies: [door, ball(1, V.create(0, -2), V.create(1, 0.1))], touches: [touch(side(0), side(1), V.create(1), answer(0.5))] }).bodies[1]?.linear.y;
    };
    // The end of a hinged bar shows a third of its mass, so the common speed is -1.5.
    for (const state of ["free", "most"] as const) near(strike(state), -1.5 + 0.5 * 0.5, 1e-12);
    // At the least angle it cannot give way. The bar stops the ball as a wall does.
    for (const state of ["least", "stiff"] as const) near(strike(state), 1, 1e-12);
  });

  test("joins hold through the push, and contradicting ones are named", (): void => {
    const unit: Float64Array = Float64Array.from({ length: 36 }, (_, at) => (at % 7 === 0 ? 1 : 0));
    const [left, right] = [ball(1, zero), ball(2, zero, V.create(1))];
    const weld: AutoMoviePhysicsImpact.IJoin = { statement: 7, a: side(0), b: side(1), point: V.create(0.5), rows: unit, speeds: new Float64Array(6) };
    const { bodies: [one, two], touches: [met], joins: [push] } = resolve({
      bodies: [left, right, ball(1, V.create(-3), V.create(1.2))],
      touches: [touch(side(1), side(2), V.create(1.1), answer(0), V.create(1))], joins: [weld],
    });
    // Both welded balls stop the third as one mass of 3 kg, and the first gets its share.
    same(one?.linear, V.create(-0.75), 1e-12);
    same(two?.linear, V.create(-0.75), 1e-12);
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

  test("a declared push changes speed and turning by its mass", (): void => {
    const { bodies: [after], lost } = resolve({
      bodies: [ball(2, V.create(1))],
      pushes: [{ on: side(0), point: V.create(0, 0.1), impulse: V.create(4), moment: V.create(0, 0.02) }],
    });
    same(after?.linear, V.create(3), 1e-12);
    same(after?.angular, V.create(0, Math3.degrees(0.02 / 0.008), -Math3.degrees(0.4 / 0.008)), 1e-9);
    near(lost, -(8 + (0.02 ** 2 + 0.4 ** 2) / 0.016), 1e-9);
  });

  test("speeds do not change with the size of everything", (): void => {
    const at = (size: number) => resolve({
      bodies: [ball(size ** 3, V.create(1, 2), V.create(0, -0.1 * size), 0.1 * size), ball(4 * size ** 3, V.create(0, -3), V.create(0, 0.1 * size), 0.1 * size)],
      touches: [touch(side(0), side(1), zero, answer(0.4, 0.2, false))],
    });
    const base = at(1);
    for (const size of [0.01, 100]) {
      const scaled = at(size);
      for (const [index, { linear }] of scaled.bodies.entries()) same(linear, base.bodies[index].linear, 1e-12);
      same(V.scale(scaled.touches[0].impulse, 1 / size ** 3), base.touches[0].impulse, 1e-11);
    }
  });

  test("the length of a touch is half a swing on the spring of both materials", (): void => {
    const { touches: [met] } = resolve({
      bodies: [ball(2, V.create(0, -1))], touches: [touch(side(-1), side(0), V.create(0, -0.1), { ...answer(0.5), compliance: 8e-8 })],
    });
    near(met?.lasts ?? undefined, Math.PI * 4e-4, 1e-15);
  });

  test("what is unknown or has no direction is told beside the answer", (): void => {
    const [link] = ball(1, V.create(0, -1)).links;
    const bodies = (more: Partial<Link>): readonly Body[] => [{ body: 0, root: "answers", freedoms: [], links: [{ ...link, ...more }] }];
    const touches = [touch(side(-1), side(0), V.create(0, -0.1), answer(0))];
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
});
