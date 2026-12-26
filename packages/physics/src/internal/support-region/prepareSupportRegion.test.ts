import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBalance as Balance } from "../../operations/AutoMoviePhysicsBalance";

type Contact = Balance.ISupportContact;
type Region = Balance.ISupportRegion;

const MASS: number = 70;
const WEIGHT: number = MASS * Gravity.STANDARD;
const TOLERANCE: number = 1e-4;
/** The millionth of the weight that a balance may leave open, over a metre and with room. */
const CLOSE: number = 1e-5;
const REST: Vector = V.create(0, 0, 0);
const UP: Vector = V.create(0, 1, 0);

function bare(point: Vector, normal: Vector, friction: number, pull: number = 0): Contact {
  return { point, normal, friction, pull };
}

/** Four corners of a level patch. */
function patch(
  xs: readonly [number, number], y: number, zs: readonly [number, number], friction: number,
): Contact[] {
  return xs.flatMap((x) => zs.map((z) => bare(V.create(x, y, z), UP, friction)));
}

function read(contacts: readonly Contact[], acceleration: Vector = REST) {
  return Balance.prepareSupportRegion({ contacts, tolerance: TOLERANCE })(demanded(acceleration));
}

function balanced(contacts: readonly Contact[], acceleration: Vector = REST): Region {
  const region = read(contacts, acceleration);
  assert.ok(region.success);
  return region;
}

/** How far places reach along a level direction. */
function farthest(points: readonly Vector[], heading: number): number {
  return Math.max(...points.map((p) => Math.cos(heading) * p.x + Math.sin(heading) * p.z));
}

function corners(region: Region): Vector[] {
  return region.corners.map(({ point }) => point);
}

/** Greatest distance of a place beyond the edges. */
function beyond(region: Region, place: Vector): number {
  return Math.max(...region.edges.map(({ normal, offset }) => V.dot(normal, place) - offset));
}

/** The force that a body needs from its contacts. */
function demanded(acceleration: Vector): Vector {
  return V.scale(V.subtract(acceleration, Gravity.down()), MASS);
}

/** Check by hand that forces are inside the friction cones and balance the body. */
function witness(
  contacts: readonly Contact[], forces: readonly Vector[], center: Vector, acceleration: Vector,
): void {
  let force: Vector = REST;
  let moment: Vector = REST;
  for (const [i, { point, normal, friction, pull }] of contacts.entries()) {
    const f: Vector = forces[i]!;
    force = V.add(force, f);
    moment = V.add(moment, V.cross(V.subtract(point, center), f));
    const along: number = V.dot(f, normal);
    const slide: number = V.length(V.addScaled(f, normal, -along));
    if (pull < Infinity) {
      assert.ok(along >= -pull - CLOSE * WEIGHT, `normal lower bound violated: f·n=${along} < -pull=${-pull}`);
      assert.ok(slide <= friction * (along + pull) + CLOSE * WEIGHT);
    } else if (friction === 0) assert.ok(slide <= CLOSE * WEIGHT);
  }
  const report: string = JSON.stringify({ force, moment, forces, center });
  assert.ok(vclose(force, demanded(acceleration), CLOSE * WEIGHT), report);
  assert.ok(vclose(moment, REST, CLOSE * WEIGHT), report);
}

/**
 * Check by hand that no contact force breaks a limit, and tell whether a body
 * would break it.
 */
function separates(
  contacts: readonly Contact[], limit: Balance.ISupportLimit, center: Vector, acceleration: Vector,
): boolean {
  let held: number = 0;
  for (const { point, normal, friction, pull } of contacts) {
    const v: Vector = V.add(limit.force, V.cross(limit.moment, point));
    const along: number = V.dot(v, normal);
    const aside: number = V.length(V.addScaled(v, normal, -along));
    if (pull === Infinity) assert.ok(Math.abs(along) <= CLOSE && (friction === 0 || aside <= CLOSE));
    else {
      assert.ok(along + friction * aside <= CLOSE);
      held -= pull * along;
    }
  }
  assert.ok(nclose(held, limit.bound, CLOSE * (1 + Math.abs(held))));
  const force: Vector = demanded(acceleration);
  return V.dot(limit.force, force) + V.dot(limit.moment, V.cross(center, force)) > limit.bound;
}

/** Check every claim of a region against forces and planes. */
function verify(contacts: readonly Contact[], region: Region, acceleration: Vector = REST): void {
  if (region.open.length === 0) {
    assert.ok(region.corners.length > 0, "bounded region must have corners");
    assert.ok(region.edges.length > 0, "bounded region must have edges");
  }
  for (const { point, forces } of region.corners) {
    witness(contacts, forces(), point, acceleration);
    assert.ok(beyond(region, point) <= CLOSE);
  }
  for (const { normal, offset, limit } of region.edges) {
    assert.ok(nclose(V.dot(normal, demanded(acceleration)) / WEIGHT, 0, 1e-9));
    const foot: Vector = V.scale(normal, offset / V.dot(normal, normal));
    const outside: Vector = V.addScaled(foot, V.horizontal(normal), 2 * TOLERANCE);
    assert.ok(separates(contacts, limit, outside, acceleration),
      JSON.stringify({ contacts, acceleration, normal, offset, limit, load: region.load }));
  }
}

const FEET: readonly Contact[] = [
  ...patch([-0.1, 0.16], 0, [0.05, 0.15], 0.6),
  ...patch([-0.02, 0.24], 0, [-0.18, -0.08], 0.6),
];

/** A foot on the floor and a hand on a wall in front and to the side. */
const LEANING: readonly Contact[] = [
  ...patch([-0.05, 0.25], 0, [-0.05, 0.05], 0.6),
  bare(V.create(0.5, 1.3, 0.2), V.create(-1, 0, 0), 0.4),
];

describe("prepareSupportRegion", () => {

  test("support outlines match full edges and corners without revisiting each contact per edge", (): void => {
    const line: Contact[] = [-1, 1].map((x) => bare(V.create(x, 0, 0), UP, 0.5, Infinity));
    const half: Contact[] = [
      ...patch([-0.1, 0.2], 0, [-0.1, 0.1], 0),
      bare(V.create(-1, 2, 0), V.create(1, 0, 0), 0),
      bare(V.create(1, 1, 0), V.create(-1, 0, 0), 0),
    ];
    const open: Contact[] = [-1, 1].flatMap((sign) =>
      [0.9, 1.1].flatMap((y) => [-0.1, 0.1].map((z) =>
        bare(V.create(-sign * 0.5, y, z), V.create(sign, 0, 0), 0.8))));
    const pair: Contact[] = [bare(REST, UP, 0.5), bare(V.create(0.3, 0, 0), UP, 0.5, WEIGHT / 4)];
    const shapes: readonly (readonly Contact[])[] = [[], pair.slice(0, 1), pair, line, half, open, FEET, LEANING];
    for (const [length, mass, time] of [[1, 1, 1], [8, 4, 2], [0.25, 2, 4]] as const) {
      const scale: number = mass * length / (time * time);
      const turn = ({ x, y, z }: Vector): Vector => length === 1 ? { x, y, z } : { x: z, y, z: -x };
      for (const shape of shapes) {
        let reads: number = 0;
        const contacts: Contact[] = shape.map(({ point, normal, friction, pull }) => {
          const axis: Vector = turn(normal);
          return bare(V.scale(turn(point), length), { ...axis, get x() { ++reads; return axis.x; } },
            friction, pull * scale);
        });
        const props: Balance.ISupportRegionProps = { contacts, tolerance: TOLERANCE * length };
        const region = Balance.prepareSupportRegion(props);
        const outline = Balance.prepareSupportOutline(props);
        for (const [x, torque] of [[0, 0], [1, 1], [100, 0], [0, 0]] as const) {
          const force: Vector = V.scale(turn(demanded(V.create(x, 0, 0))), scale);
          const twist: number = torque * scale * length;
          reads = 0;
          const full = region(force, twist);
          const visits: number = reads;
          reads = 0;
          const partial = outline(force, twist);
          assert.equal(visits - reads, full.success ? full.edges.length * contacts.length : 0);
          assert.deepEqual(partial, full.success ? {
            success: true,
            edges: full.edges.map(({ normal, offset }) => ({ normal, offset })),
            corners: full.corners.map(({ point }) => ({ point })),
          } : full);
        }
      }
    }
  });

  test("feet on a floor give the hull of their points", () => {
    const points: Vector[] = FEET.map(({ point }) => point);
    const hull: readonly Vector[] = Math3.prepareConvexHull2D()(points);
    // On one plane it takes no friction to stand, and any amount changes nothing.
    for (const friction of [0, 0.6, Infinity]) {
      const contacts: Contact[] = FEET.map((contact) => ({ ...contact, friction }));
      const region: Region = balanced(contacts);
      if (friction < Infinity) verify(contacts, region);
      assert.equal(region.edges.length, hull.length);
      assert.equal(region.corners.length, hull.length);
      assert.equal(region.open.length, 0);
      assert.ok(region.load > 1e3 * WEIGHT);
      for (let heading: number = 0; heading < 6.3; heading += 0.1)
        assert.ok(nclose(farthest(corners(region), heading), farthest(points, heading), CLOSE));
    }
  });

  test("a slope bears its level projection until friction gives way", () => {
    function slope(steepness: number): Contact[] {
      const normal: Vector = V.normalize(V.create(-steepness, 1, 0));
      return patch([-0.2, 0.3], 0, [-0.1, 0.1], 0.5).map(({ point }) =>
        bare(V.create(point.x, steepness * point.x, point.z), normal, 0.5));
    }
    const held: Contact[] = slope(0.5 - 1e-4);
    const region: Region = balanced(held);
    verify(held, region);
    assert.equal(region.edges.length, 4);
    for (const { normal, offset } of region.edges)
      assert.ok(nclose(offset, farthest(held.map(({ point }) => point), Math.atan2(normal.z, normal.x)), CLOSE));

    const steep: Contact[] = slope(0.5 + 1e-4);
    const refused = read(steep);
    assert.ok(!refused.success);
    for (const place of [REST, V.create(0.3, 1, 0), V.create(-5, 1, 4)])
      assert.ok(separates(steep, refused.limit, place, REST));
    assert.ok(refused.load > 100 * WEIGHT);
    assert.ok(!read([]).success);
  });

  test("a hand on a wall moves the edge by the moment of the push that the feet hold", () => {
    const foot: Contact[] = patch([-0.05, 0.25], 0, [-0.05, 0.05], 0.6);
    const wall: Vector = V.create(-1, 0, 0);
    // A smooth wall takes only the push N <= 0.6 W, whose moment is 1.3 N.
    const smooth: Contact[] = [...foot, bare(V.create(0.5, 1.3, 0), wall, 0)];
    const bySmooth: Region = balanced(smooth);
    verify(smooth, bySmooth);
    assert.ok(nclose(farthest(corners(bySmooth), 0), 0.25 + 0.6 * 1.3, TOLERANCE));
    assert.ok(nclose(farthest(corners(bySmooth), Math.PI), 0.05, TOLERANCE));
    // A rough wall presses the hand down by 0.4 N, which the feet feel:
    // N = 0.6 (W + 0.4 N).
    const rough: Contact[] = [...foot, bare(V.create(0.5, 1.3, 0), wall, 0.4)];
    const byRough: Region = balanced(rough);
    verify(rough, byRough);
    assert.ok(nclose(farthest(corners(byRough), 0),
      0.25 + (0.6 / (1 - 0.6 * 0.4)) * (1.3 - 0.4 * 0.25), TOLERANCE));
  });

  test("bearings at two heights brace against each other", () => {
    // Each carries half the weight and braces with half of that over one metre.
    const stair: Contact[] = [bare(REST, UP, 0.5), bare(V.create(0.3, 1, 0), UP, 0.5)];
    const thin: Region = balanced(stair);
    verify(stair, thin);
    assert.equal(thin.edges.length, 4);
    assert.ok(nclose(farthest(corners(thin), 0), 0.4, TOLERANCE));
    assert.ok(nclose(farthest(corners(thin), Math.PI), 0.1, TOLERANCE));
    // One above the other braces every way: a circle, which chords replace.
    const pole: Contact[] = [bare(REST, UP, 0.5), bare(V.create(0, 1, 0), UP, 0.5)];
    const round: Region = balanced(pole);
    verify(pole, round);
    for (const { point } of round.corners)
      assert.ok(nclose(V.length(V.horizontal(point)), 0.25, TOLERANCE));
    for (const { offset } of round.edges)
      assert.ok(offset <= 0.25 + CLOSE && offset >= 0.25 - TOLERANCE);
  });

  test("a seat and feet hold the span between them", () => {
    const seated: Contact[] = [
      ...patch([-0.1, 0.1], 0.45, [-0.15, 0.15], 0.8),
      ...patch([0.4, 0.6], 0, [-0.15, 0.15], 0.8),
    ];
    const region: Region = balanced(seated);
    verify(seated, region);
    assert.ok(nclose(farthest(corners(region), 0), 0.6, TOLERANCE));
    assert.ok(nclose(farthest(corners(region), Math.PI), 0.1, TOLERANCE));
  });

  test("a hang balances below its hands", () => {
    const left: Contact = bare(V.create(-0.3, 2.2, 0.1), UP, 0.7);
    const right: Contact = bare(V.create(0.2, 2.2, 0.1), UP, 0.7);
    const one: Region = balanced([left]);
    verify([left], one);
    assert.equal(one.edges.length, 4);
    assert.equal(one.corners.length, 1);
    assert.ok(vclose(one.corners[0]!.point, left.point, CLOSE));
    assert.ok(vclose(one.corners[0]!.forces()[0]!, V.scale(UP, WEIGHT), CLOSE * WEIGHT));
    const both: Region = balanced([left, right]);
    verify([left, right], both);
    assert.equal(both.edges.length, 4);
    assert.equal(both.corners.length, 2);
    assert.ok(nclose(beyond(both, V.create(-0.1, 1, 0.1)), 0, CLOSE));
    assert.ok(nclose(beyond(both, V.create(0.25, 1, 0.1)), 0.05, CLOSE));
    assert.ok(nclose(beyond(both, V.create(0, 1, 0.13)), 0.03, CLOSE));
  });

  test("grips hold back as far as their strength goes", () => {
    function hands(pull: number, friction: number): Contact[] {
      return [0, 0.5].map((x) => bare(V.create(x, 2, 0.1), UP, friction, pull));
    }
    // One hand pushes with 1.5 W while the other holds back with 0.5 W.
    const strong: Contact[] = hands(0.5 * WEIGHT, 0.6);
    const region: Region = balanced(strong);
    verify(strong, region);
    assert.ok(nclose(farthest(corners(region), 0), 0.75, TOLERANCE));
    assert.ok(nclose(farthest(corners(region), Math.PI), 0.25, TOLERANCE));
    for (const friction of [0, 0.6]) {
      const endless: Contact[] = hands(Infinity, friction);
      const line: Region = balanced(endless);
      verify(endless, line);
      assert.equal(line.open.length, 2);
      assert.equal(line.edges.length, 2);
      assert.ok(nclose(beyond(line, V.create(9, 0, 0.1)), 0, CLOSE));
      assert.ok(nclose(beyond(line, V.create(-9, 0, 0.2)), 0.1, CLOSE));
    }
  });

  test("walls that squeeze a body leave the region open", () => {
    function side(x: number, normal: Vector): Contact[] {
      return [0.9, 1.1].flatMap((y) => [-0.1, 0.1].map((z) => bare(V.create(x, y, z), normal, 0.8)));
    }
    const everywhere: Region = balanced([
      ...side(-0.5, V.create(1, 0, 0)), ...side(0.5, V.create(-1, 0, 0))]);
    assert.equal(everywhere.edges.length, 0);
    assert.ok(everywhere.open.length >= 3);
    // Smooth walls at two heights turn the body one way only.
    const turned: Contact[] = [
      ...patch([-0.1, 0.2], 0, [-0.1, 0.1], 0),
      bare(V.create(-1, 2, 0), V.create(1, 0, 0), 0),
      bare(V.create(1, 1, 0), V.create(-1, 0, 0), 0),
    ];
    const half: Region = balanced(turned);
    verify(turned, half);
    assert.equal(half.edges.length, 3);
    assert.equal(half.open.length, 1);
    assert.ok(vclose(half.open[0]!, V.create(-1, 0, 0), CLOSE));
    assert.ok(nclose(farthest(corners(half), 0), 0.2, CLOSE));
  });

  test("a wedge is borne however hard it braces", () => {
    for (const angle of [Math.PI / 6, Math.PI / 360, Math.PI / 3600]) {
      const walls: Contact[] = [1, -1].map((side) => bare(V.create(-side * 0.05, 0, 0), V.create(side * Math.cos(angle), Math.sin(angle), 0), 0));
      const region: Region = balanced(walls);
      assert.equal(region.corners.length, 1);
      // Both walls lift only by the sine of their slope.
      const push: number = WEIGHT / (2 * Math.sin(angle));
      for (const force of region.corners[0]!.forces()) assert.ok(nclose(V.length(force), push, CLOSE * push));
    }
  });

  test("in motion the region leans with the force and friction bounds it", () => {
    const points: Vector[] = FEET.map(({ point }) => point);
    const acceleration: Vector = V.create(4, 1.5, -2);
    const region: Region = balanced(FEET, acceleration);
    verify(FEET, region, acceleration);
    // On one plane the force goes through the hull whatever its direction.
    for (let heading: number = 0; heading < 6.3; heading += 0.1)
      assert.ok(nclose(farthest(corners(region), heading), farthest(points, heading), CLOSE));
    // A mass centre 0.9 m up balances where that force carries it from the floor.
    const pressure: Vector = V.create(0.05, 0, 0);
    const lean: number = 0.9 / (Gravity.STANDARD + acceleration.y);
    const center: Vector = V.create(0.05 + lean * acceleration.x, 0.9, lean * acceleration.z);
    assert.ok(nclose(beyond(region, center), beyond(region, pressure), 1e-9));
    assert.ok(beyond(region, center) < 0);
    // Friction gives 0.6 g and no more.
    assert.ok(read(FEET, V.create(0.59 * Gravity.STANDARD, 0, 0)).success);
    assert.ok(!read(FEET, V.create(0.61 * Gravity.STANDARD, 0, 0)).success);
  });

  test("the limits of a region at rest hold in motion", () => {
    const rest: Region = balanced(LEANING);
    verify(LEANING, rest);
    for (const acceleration of [V.create(1.5, 0, 0.5), V.create(-2, 1, 0), V.create(0, -3, 1)]) {
      const force: Vector = demanded(acceleration);
      const moving: Region = balanced(LEANING, acceleration);
      verify(LEANING, moving, acceleration);
      for (const { point } of moving.corners)
        for (const { limit } of rest.edges)
          assert.ok(V.dot(limit.force, force) + V.dot(limit.moment, V.cross(point, force)) <=
            limit.bound + TOLERANCE * WEIGHT);
    }
  });

  test("a pressure point good at rest and at the first instant of a stop is good throughout", () => {
    const reader = Balance.prepareSupportRegion({ contacts: LEANING, tolerance: TOLERANCE });
    const regions: Region[] = [0, 0.2, 0.5, 0.8, 1].map((share) => {
      const region = reader(demanded(V.scale(V.create(-2, 0, 1.2), share)));
      assert.ok(region.success);
      return region;
    });
    let kept: number = 0;
    for (let x: number = -0.2; x < 1.2; x += 0.02)
      for (let z: number = -0.2; z < 0.4; z += 0.02) {
        const place: Vector = V.create(x, 0, z);
        if (beyond(regions[0]!, place) > 0 || beyond(regions.at(-1)!, place) > 0) continue;
        ++kept;
        for (const region of regions) assert.ok(beyond(region, place) <= TOLERANCE);
      }
    assert.ok(kept > 0);
  });

  test("a turn about the line of the force is borne up to the friction of two points", () => {
    const [arm, friction]: readonly [number, number] = [0.1, 0.7];
    const contacts: Contact[] = [arm, -arm].map((x) => bare(V.create(x, 0, 0), UP, friction));
    const reader = Balance.prepareSupportRegion({ contacts, tolerance: TOLERANCE });
    for (const side of [1, -1]) {
      assert.ok(reader(demanded(REST), side * 0.999 * friction * WEIGHT * arm).success);
      assert.ok(!reader(demanded(REST), side * 1.001 * friction * WEIGHT * arm).success);
    }
  });

  test("the forces at each corner give the turn about their common line and no other moment", () => {
    const contacts: Contact[] = [
      ...patch([-0.05, 0.2], 0, [0.1, 0.18], 0.9), ...patch([-0.35, -0.1], 0.2, [-0.18, -0.1], 0.9),
    ];
    for (const acceleration of [REST, V.create(1.5, 0.5, -1), V.create(-2, -1, 0.5)])
      for (const twist of [-20, 5, 20]) {
        const region = Balance.prepareSupportRegion({ contacts, tolerance: TOLERANCE })(demanded(acceleration), twist);
        assert.ok(region.success && region.corners.length > 2);
        const whole: Vector = demanded(acceleration);
        for (const { point, forces } of region.corners) {
          const all: readonly Vector[] = forces();
          const moment: Vector = all.reduce((sum, force, i) =>
            V.add(sum, V.cross(V.subtract(contacts[i]!.point, point), force)), REST);
          assert.ok(vclose(all.reduce((sum, force) => V.add(sum, force), REST), whole, CLOSE * WEIGHT));
          assert.ok(vclose(moment, V.scale(whole, twist / V.length(whole)), CLOSE * WEIGHT));
        }
      }
  });

  test("order, heading and weight leave the region as it is", () => {
    const pulling: Contact[] = [
      ...LEANING,
      bare(V.create(-0.4, 1.8, -0.2), V.normalize(V.create(0.3, 1, 0.1)), 0.5, 0.2 * WEIGHT),
    ];
    const region: Region = balanced(pulling);
    verify(pulling, region);
    const turn: number = 0.7;
    function turned({ x, y, z }: Vector): Vector {
      return V.create(Math.cos(turn) * x - Math.sin(turn) * z, y, Math.sin(turn) * x + Math.cos(turn) * z);
    }
    const reversed: Region = balanced([...pulling].reverse());
    const rotated: Region = balanced(pulling.map((contact) => (
      { ...contact, point: turned(contact.point), normal: turned(contact.normal) })));
    const heavy = Balance.prepareSupportRegion({
      contacts: pulling.map((contact) => ({ ...contact, pull: 1000 * contact.pull })),
      tolerance: TOLERANCE,
    })(V.scale(demanded(REST), 1000));
    assert.ok(heavy.success);
    for (let heading: number = 0; heading < 6.3; heading += 0.1) {
      const own: number = farthest(corners(region), heading);
      assert.ok(nclose(farthest(corners(reversed), heading), own, 2 * TOLERANCE));
      assert.ok(nclose(farthest(corners(rotated), heading + turn), own, 2 * TOLERANCE));
      assert.ok(nclose(farthest(corners(heavy), heading), own, 2 * TOLERANCE));
    }
  });

  test("every claim about scattered bearings is proven by forces and planes", () => {
    let state: number = 1;
    function draw(): number {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    }
    let bounded: number = 0;
    let refused: number = 0;
    for (let trial: number = 0; trial < 300; ++trial) {
      const contacts: Contact[] = Array.from({ length: 1 + Math.floor(draw() * 8) }, () => bare(
        V.create(draw() - 0.5, 2 * draw(), draw() - 0.5),
        V.normalize(V.create(draw() - 0.5, draw() - 0.2, draw() - 0.5)),
        draw(),
        draw() < 0.2 ? draw() * WEIGHT : 0,
      ));
      const acceleration: Vector = trial % 2 ? V.create(draw() - 0.5, draw() - 0.5, draw() - 0.5) : REST;
      const region = read(contacts, acceleration);
      if (region.success) {
        verify(contacts, region, acceleration);
        if (!region.open.length) ++bounded;
      } else {
        ++refused;
        assert.ok(separates(contacts, region.limit, V.create(draw(), draw(), draw()), acceleration));
      }
    }
    assert.ok(bounded > 30 && refused > 30);
  });

  // A reader that is used again must not remember anything of its earlier reads.
  const hand: Contact[] = [1.25, 1.35].flatMap((y) => [0.1, 0.18].map((z) =>
    bare(V.create(0.5, y, z), V.create(-1, 0, 0), 0.4)));
  const stances: readonly (readonly Contact[])[] = [
    [...patch([-0.05, 0.2], 0, [0.1, 0.18], 0.6).slice(0, 3), hand[0]!],
    [...patch([-0.05, 0.2], 0, [0.1, 0.18], 0.6), ...hand],
    [
      ...patch([-0.05, 0.2], 0, [0.1, 0.18], 0.6), ...hand,
      ...patch([-0.35, -0.1], 0.2, [-0.18, -0.1], 0.6),
      ...patch([-0.4, -0.2], 0.45, [-0.1, 0.1], 0.5),
    ],
  ];
  for (const contacts of stances)
    test(`${contacts.length} bearings read the same again as cold, 200 times each`, () => {
      const reader = Balance.prepareSupportRegion({ contacts, tolerance: 1e-3 });
      for (let i: number = 0; i < 200; ++i) {
        const force: Vector = demanded(V.create(Math.sin(i), Math.sin(2 * i), Math.cos(i)));
        const warm = reader(force);
        const cold = Balance.prepareSupportRegion({ contacts, tolerance: 1e-3 })(force);
        assert.ok(warm.success && cold.success);
        assert.equal(warm.edges.length, cold.edges.length);
        for (const [e, { offset }] of warm.edges.entries()) assert.equal(offset, cold.edges[e]!.offset);
      }
    });

  test("warm A -> infeasible B -> A matches cold A on edges, limits, open, load, corners, and evaluated forces", () => {
    const reader = Balance.prepareSupportRegion({ contacts: LEANING, tolerance: TOLERANCE });
    const forceA: Vector = demanded(REST);
    const forceInfeasible: Vector = demanded(V.create(100, 0, 0)); // +X lateral demand exceeding floor friction cone while wall pushes only -X
    const warmFirst = reader(forceA);
    const infeasible = reader(forceInfeasible);
    const warmAfter = reader(forceA);
    const coldA = Balance.prepareSupportRegion({ contacts: LEANING, tolerance: TOLERANCE })(forceA);
    assert.ok(warmFirst.success && !infeasible.success && warmAfter.success && coldA.success);
    assert.equal(warmAfter.edges.length, coldA.edges.length);
    assert.equal(warmAfter.corners.length, coldA.corners.length);
    assert.deepEqual(warmAfter.open, coldA.open);
    assert.equal(warmAfter.load, coldA.load);
    for (let e: number = 0; e < coldA.edges.length; ++e) {
      assert.deepEqual(warmAfter.edges[e]!.normal, coldA.edges[e]!.normal);
      assert.equal(warmAfter.edges[e]!.offset, coldA.edges[e]!.offset);
      assert.deepEqual(warmAfter.edges[e]!.limit, coldA.edges[e]!.limit);
    }
    for (let c: number = 0; c < coldA.corners.length; ++c) {
      assert.deepEqual(warmAfter.corners[c]!.point, coldA.corners[c]!.point);
      assert.deepEqual(warmAfter.corners[c]!.forces(), coldA.corners[c]!.forces());
    }
    // Retained first-call corner force closures still produce valid witnesses after the intervening infeasible call.
    verify(LEANING, warmFirst, REST);
    verify(LEANING, warmAfter, REST);
  });
});
