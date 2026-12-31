import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";
import type { ILoadWarmBasis } from "./ILoadWarmBasis";
import type { IRegionSide } from "./IRegionSide";
import { boundRegion } from "./boundRegion";
import { outlineRegion } from "./outlineRegion";
import { prepareBearing } from "./prepareBearing";
import { prepareLoadSearch } from "./prepareLoadSearch";
import { prepareSupportSearch } from "./prepareSupportSearch";

type Contact = AutoMoviePhysicsBalance.ISupportContact;
type Region = AutoMoviePhysicsBalance.ISupportRegion;

const MASS: number = 70;
const WEIGHT: number = MASS * AutoMovieGeometryGravity.STANDARD;
const TOLERANCE: number = 1e-4;
/** The millionth of the weight that a balance may leave open, over a metre and with room. */
const CLOSE: number = 1e-5;
const REST: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 0, 0);
const UP: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 1, 0);

function bare(point: IAutoMovieVector3, normal: IAutoMovieVector3, friction: number, pull: number = 0): Contact {
  return { point, normal, friction, pull };
}

/** Four corners of a level patch. */
function patch(
  xs: readonly [number, number], y: number, zs: readonly [number, number], friction: number,
): Contact[] {
  return xs.flatMap((x) => zs.map((z) => bare(AutoMovieGeometryVector3.create(x, y, z), UP, friction)));
}

function read(contacts: readonly Contact[], acceleration: IAutoMovieVector3 = REST) {
  return AutoMoviePhysicsBalance.prepareSupportRegion({ contacts, tolerance: TOLERANCE })(demanded(acceleration));
}

function balanced(contacts: readonly Contact[], acceleration: IAutoMovieVector3 = REST): Region {
  const region = read(contacts, acceleration);
  assert.ok(region.success);
  return region;
}

/** How far places reach along a level direction. */
function farthest(points: readonly IAutoMovieVector3[], heading: number): number {
  return Math.max(...points.map((p) => AutoMovieGeometryMath.cos(heading) * p.x + AutoMovieGeometryMath.sin(heading) * p.z));
}

function corners(region: Region): IAutoMovieVector3[] {
  return region.corners.map(({ point }) => point);
}

/** Greatest distance of a place beyond the edges. */
function beyond(region: Region, place: IAutoMovieVector3): number {
  return Math.max(...region.edges.map(({ normal, offset }) => AutoMovieGeometryVector3.dot(normal, place) - offset));
}

/** The force that a body needs from its contacts. */
function demanded(acceleration: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(acceleration, AutoMovieGeometryGravity.down()), MASS);
}

/** Check by hand that forces are inside the friction cones and balance the body. */
function witness(
  contacts: readonly Contact[], forces: readonly IAutoMovieVector3[], center: IAutoMovieVector3, acceleration: IAutoMovieVector3,
): void {
  let force: IAutoMovieVector3 = REST;
  let moment: IAutoMovieVector3 = REST;
  for (const [i, { point, normal, friction, pull }] of contacts.entries()) {
    const f: IAutoMovieVector3 = forces[i]!;
    force = AutoMovieGeometryVector3.add(force, f);
    moment = AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(point, center), f));
    const along: number = AutoMovieGeometryVector3.dot(f, normal);
    const slide: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(f, normal, -along));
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
  contacts: readonly Contact[], limit: AutoMoviePhysicsBalance.ISupportLimit, center: IAutoMovieVector3, acceleration: IAutoMovieVector3,
): boolean {
  let held: number = 0;
  for (const { point, normal, friction, pull } of contacts) {
    const v: IAutoMovieVector3 = AutoMovieGeometryVector3.add(limit.force, AutoMovieGeometryVector3.cross(limit.moment, point));
    const along: number = AutoMovieGeometryVector3.dot(v, normal);
    const aside: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(v, normal, -along));
    if (pull === Infinity) assert.ok(Math.abs(along) <= CLOSE && (friction === 0 || aside <= CLOSE));
    else {
      assert.ok(along + friction * aside <= CLOSE);
      held -= pull * along;
    }
  }
  assert.ok(nclose(held, limit.bound, CLOSE * (1 + Math.abs(held))));
  const force: IAutoMovieVector3 = demanded(acceleration);
  return AutoMovieGeometryVector3.dot(limit.force, force) + AutoMovieGeometryVector3.dot(limit.moment, AutoMovieGeometryVector3.cross(center, force)) > limit.bound;
}

/** Check every claim of a region against forces and planes. */
function verify(contacts: readonly Contact[], region: Region, acceleration: IAutoMovieVector3 = REST): void {
  if (region.open.length === 0) {
    assert.ok(region.corners.length > 0, "bounded region must have corners");
    assert.ok(region.edges.length > 0, "bounded region must have edges");
  }
  for (const { point, forces } of region.corners) {
    witness(contacts, forces(), point, acceleration);
    assert.ok(beyond(region, point) <= CLOSE);
  }
  for (const { normal, offset, limit } of region.edges) {
    assert.ok(nclose(AutoMovieGeometryVector3.dot(normal, demanded(acceleration)) / WEIGHT, 0, 1e-9));
    const foot: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(normal, offset / AutoMovieGeometryVector3.dot(normal, normal));
    const outside: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(foot, AutoMovieGeometryVector3.horizontal(normal), 2 * TOLERANCE);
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
  bare(AutoMovieGeometryVector3.create(0.5, 1.3, 0.2), AutoMovieGeometryVector3.create(-1, 0, 0), 0.4),
];

describe("prepareSupportRegion", () => {

  test("support outlines match full edges and corners without revisiting each contact per edge", (): void => {
    const line: Contact[] = [-1, 1].map((x) => bare(AutoMovieGeometryVector3.create(x, 0, 0), UP, 0.5, Infinity));
    const half: Contact[] = [
      ...patch([-0.1, 0.2], 0, [-0.1, 0.1], 0),
      bare(AutoMovieGeometryVector3.create(-1, 2, 0), AutoMovieGeometryVector3.create(1, 0, 0), 0),
      bare(AutoMovieGeometryVector3.create(1, 1, 0), AutoMovieGeometryVector3.create(-1, 0, 0), 0),
    ];
    const open: Contact[] = [-1, 1].flatMap((sign) =>
      [0.9, 1.1].flatMap((y) => [-0.1, 0.1].map((z) =>
        bare(AutoMovieGeometryVector3.create(-sign * 0.5, y, z), AutoMovieGeometryVector3.create(sign, 0, 0), 0.8))));
    const pair: Contact[] = [bare(REST, UP, 0.5), bare(AutoMovieGeometryVector3.create(0.3, 0, 0), UP, 0.5, WEIGHT / 4)];
    const shapes: readonly (readonly Contact[])[] = [[], pair.slice(0, 1), pair, line, half, open, FEET, LEANING];
    for (const [length, mass, time] of [[1, 1, 1], [8, 4, 2], [0.25, 2, 4]] as const) {
      const scale: number = mass * length / (time * time);
      const turn = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => length === 1 ? { x, y, z } : { x: z, y, z: -x };
      for (const shape of shapes) {
        let reads: number = 0;
        const contacts: Contact[] = shape.map(({ point, normal, friction, pull }) => {
          const axis: IAutoMovieVector3 = turn(normal);
          return bare(AutoMovieGeometryVector3.scale(turn(point), length), { ...axis, get x() { ++reads; return axis.x; } },
            friction, pull * scale);
        });
        const props: AutoMoviePhysicsBalance.ISupportRegionProps = { contacts, tolerance: TOLERANCE * length };
        const region = AutoMoviePhysicsBalance.prepareSupportRegion(props);
        const outline = AutoMoviePhysicsBalance.prepareSupportOutline(props);
        for (const [x, torque] of [[0, 0], [1, 1], [100, 0], [0, 0]] as const) {
          const force: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(turn(demanded(AutoMovieGeometryVector3.create(x, 0, 0))), scale);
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
    const points: IAutoMovieVector3[] = FEET.map(({ point }) => point);
    const hull: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(points);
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
      const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(-steepness, 1, 0));
      return patch([-0.2, 0.3], 0, [-0.1, 0.1], 0.5).map(({ point }) =>
        bare(AutoMovieGeometryVector3.create(point.x, steepness * point.x, point.z), normal, 0.5));
    }
    const held: Contact[] = slope(0.5 - 1e-4);
    const region: Region = balanced(held);
    verify(held, region);
    assert.equal(region.edges.length, 4);
    for (const { normal, offset } of region.edges)
      assert.ok(nclose(offset, farthest(held.map(({ point }) => point), AutoMovieGeometryMath.atan2(normal.z, normal.x)), CLOSE));

    const steep: Contact[] = slope(0.5 + 1e-4);
    const refused = read(steep);
    assert.ok(!refused.success);
    for (const place of [REST, AutoMovieGeometryVector3.create(0.3, 1, 0), AutoMovieGeometryVector3.create(-5, 1, 4)])
      assert.ok(separates(steep, refused.limit, place, REST));
    assert.ok(refused.load > 100 * WEIGHT);
    assert.ok(!read([]).success);
  });

  test("a hand on a wall moves the edge by the moment of the push that the feet hold", () => {
    const foot: Contact[] = patch([-0.05, 0.25], 0, [-0.05, 0.05], 0.6);
    const wall: IAutoMovieVector3 = AutoMovieGeometryVector3.create(-1, 0, 0);
    // A smooth wall takes only the push N <= 0.6 W, whose moment is 1.3 N.
    const smooth: Contact[] = [...foot, bare(AutoMovieGeometryVector3.create(0.5, 1.3, 0), wall, 0)];
    const bySmooth: Region = balanced(smooth);
    verify(smooth, bySmooth);
    assert.ok(nclose(farthest(corners(bySmooth), 0), 0.25 + 0.6 * 1.3, TOLERANCE));
    assert.ok(nclose(farthest(corners(bySmooth), Math.PI), 0.05, TOLERANCE));
    // A rough wall presses the hand down by 0.4 N, which the feet feel:
    // N = 0.6 (W + 0.4 N).
    const rough: Contact[] = [...foot, bare(AutoMovieGeometryVector3.create(0.5, 1.3, 0), wall, 0.4)];
    const byRough: Region = balanced(rough);
    verify(rough, byRough);
    assert.ok(nclose(farthest(corners(byRough), 0),
      0.25 + (0.6 / (1 - 0.6 * 0.4)) * (1.3 - 0.4 * 0.25), TOLERANCE));
  });

  test("bearings at two heights brace against each other", () => {
    // Each carries half the weight and braces with half of that over one metre.
    const stair: Contact[] = [bare(REST, UP, 0.5), bare(AutoMovieGeometryVector3.create(0.3, 1, 0), UP, 0.5)];
    const thin: Region = balanced(stair);
    verify(stair, thin);
    assert.equal(thin.edges.length, 4);
    assert.ok(nclose(farthest(corners(thin), 0), 0.4, TOLERANCE));
    assert.ok(nclose(farthest(corners(thin), Math.PI), 0.1, TOLERANCE));
    // One above the other braces every way: a circle, which chords replace.
    const pole: Contact[] = [bare(REST, UP, 0.5), bare(AutoMovieGeometryVector3.create(0, 1, 0), UP, 0.5)];
    const round: Region = balanced(pole);
    verify(pole, round);
    for (const { point } of round.corners)
      assert.ok(nclose(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.horizontal(point)), 0.25, TOLERANCE));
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
    const left: Contact = bare(AutoMovieGeometryVector3.create(-0.3, 2.2, 0.1), UP, 0.7);
    const right: Contact = bare(AutoMovieGeometryVector3.create(0.2, 2.2, 0.1), UP, 0.7);
    const one: Region = balanced([left]);
    verify([left], one);
    assert.equal(one.edges.length, 4);
    assert.equal(one.corners.length, 1);
    assert.ok(vclose(one.corners[0]!.point, left.point, CLOSE));
    assert.ok(vclose(one.corners[0]!.forces()[0]!, AutoMovieGeometryVector3.scale(UP, WEIGHT), CLOSE * WEIGHT));
    const both: Region = balanced([left, right]);
    verify([left, right], both);
    assert.equal(both.edges.length, 4);
    assert.equal(both.corners.length, 2);
    assert.ok(nclose(beyond(both, AutoMovieGeometryVector3.create(-0.1, 1, 0.1)), 0, CLOSE));
    assert.ok(nclose(beyond(both, AutoMovieGeometryVector3.create(0.25, 1, 0.1)), 0.05, CLOSE));
    assert.ok(nclose(beyond(both, AutoMovieGeometryVector3.create(0, 1, 0.13)), 0.03, CLOSE));
  });

  test("grips hold back as far as their strength goes", () => {
    function hands(pull: number, friction: number): Contact[] {
      return [0, 0.5].map((x) => bare(AutoMovieGeometryVector3.create(x, 2, 0.1), UP, friction, pull));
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
      assert.ok(nclose(beyond(line, AutoMovieGeometryVector3.create(9, 0, 0.1)), 0, CLOSE));
      assert.ok(nclose(beyond(line, AutoMovieGeometryVector3.create(-9, 0, 0.2)), 0.1, CLOSE));
    }
  });

  test("walls that squeeze a body leave the region open", () => {
    function side(x: number, normal: IAutoMovieVector3): Contact[] {
      return [0.9, 1.1].flatMap((y) => [-0.1, 0.1].map((z) => bare(AutoMovieGeometryVector3.create(x, y, z), normal, 0.8)));
    }
    const everywhere: Region = balanced([
      ...side(-0.5, AutoMovieGeometryVector3.create(1, 0, 0)), ...side(0.5, AutoMovieGeometryVector3.create(-1, 0, 0))]);
    assert.equal(everywhere.edges.length, 0);
    assert.ok(everywhere.open.length >= 3);
    // Smooth walls at two heights turn the body one way only.
    const turned: Contact[] = [
      ...patch([-0.1, 0.2], 0, [-0.1, 0.1], 0),
      bare(AutoMovieGeometryVector3.create(-1, 2, 0), AutoMovieGeometryVector3.create(1, 0, 0), 0),
      bare(AutoMovieGeometryVector3.create(1, 1, 0), AutoMovieGeometryVector3.create(-1, 0, 0), 0),
    ];
    const half: Region = balanced(turned);
    verify(turned, half);
    assert.equal(half.edges.length, 3);
    assert.equal(half.open.length, 1);
    assert.ok(vclose(half.open[0]!, AutoMovieGeometryVector3.create(-1, 0, 0), CLOSE));
    assert.ok(nclose(farthest(corners(half), 0), 0.2, CLOSE));
  });

  test("a wedge is borne however hard it braces", () => {
    for (const angle of [Math.PI / 6, Math.PI / 360, Math.PI / 3600]) {
      const walls: Contact[] = [1, -1].map((side) => bare(AutoMovieGeometryVector3.create(-side * 0.05, 0, 0), AutoMovieGeometryVector3.create(side * AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle), 0), 0));
      const region: Region = balanced(walls);
      assert.equal(region.corners.length, 1);
      // Both walls lift only by the sine of their slope.
      const push: number = WEIGHT / (2 * AutoMovieGeometryMath.sin(angle));
      for (const force of region.corners[0]!.forces()) assert.ok(nclose(AutoMovieGeometryVector3.length(force), push, CLOSE * push));
    }
  });

  test("in motion the region leans with the force and friction bounds it", () => {
    const points: IAutoMovieVector3[] = FEET.map(({ point }) => point);
    const acceleration: IAutoMovieVector3 = AutoMovieGeometryVector3.create(4, 1.5, -2);
    const region: Region = balanced(FEET, acceleration);
    verify(FEET, region, acceleration);
    // On one plane the force goes through the hull whatever its direction.
    for (let heading: number = 0; heading < 6.3; heading += 0.1)
      assert.ok(nclose(farthest(corners(region), heading), farthest(points, heading), CLOSE));
    // A mass centre 0.9 m up balances where that force carries it from the floor.
    const pressure: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0.05, 0, 0);
    const lean: number = 0.9 / (AutoMovieGeometryGravity.STANDARD + acceleration.y);
    const center: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0.05 + lean * acceleration.x, 0.9, lean * acceleration.z);
    assert.ok(nclose(beyond(region, center), beyond(region, pressure), 1e-9));
    assert.ok(beyond(region, center) < 0);
    // Friction gives 0.6 g and no more.
    assert.ok(read(FEET, AutoMovieGeometryVector3.create(0.59 * AutoMovieGeometryGravity.STANDARD, 0, 0)).success);
    assert.ok(!read(FEET, AutoMovieGeometryVector3.create(0.61 * AutoMovieGeometryGravity.STANDARD, 0, 0)).success);
  });

  test("the limits of a region at rest hold in motion", () => {
    const rest: Region = balanced(LEANING);
    verify(LEANING, rest);
    for (const acceleration of [AutoMovieGeometryVector3.create(1.5, 0, 0.5), AutoMovieGeometryVector3.create(-2, 1, 0), AutoMovieGeometryVector3.create(0, -3, 1)]) {
      const force: IAutoMovieVector3 = demanded(acceleration);
      const moving: Region = balanced(LEANING, acceleration);
      verify(LEANING, moving, acceleration);
      for (const { point } of moving.corners)
        for (const { limit } of rest.edges)
          assert.ok(AutoMovieGeometryVector3.dot(limit.force, force) + AutoMovieGeometryVector3.dot(limit.moment, AutoMovieGeometryVector3.cross(point, force)) <=
            limit.bound + TOLERANCE * WEIGHT);
    }
  });

  test("a pressure point good at rest and at the first instant of a stop is good throughout", () => {
    const reader = AutoMoviePhysicsBalance.prepareSupportRegion({ contacts: LEANING, tolerance: TOLERANCE });
    const regions: Region[] = [0, 0.2, 0.5, 0.8, 1].map((share) => {
      const region = reader(demanded(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.create(-2, 0, 1.2), share)));
      assert.ok(region.success);
      return region;
    });
    let kept: number = 0;
    for (let x: number = -0.2; x < 1.2; x += 0.02)
      for (let z: number = -0.2; z < 0.4; z += 0.02) {
        const place: IAutoMovieVector3 = AutoMovieGeometryVector3.create(x, 0, z);
        if (beyond(regions[0]!, place) > 0 || beyond(regions.at(-1)!, place) > 0) continue;
        ++kept;
        for (const region of regions) assert.ok(beyond(region, place) <= TOLERANCE);
      }
    assert.ok(kept > 0);
  });

  test("a turn about the line of the force is borne up to the friction of two points", () => {
    const [arm, friction]: readonly [number, number] = [0.1, 0.7];
    const contacts: Contact[] = [arm, -arm].map((x) => bare(AutoMovieGeometryVector3.create(x, 0, 0), UP, friction));
    const reader = AutoMoviePhysicsBalance.prepareSupportRegion({ contacts, tolerance: TOLERANCE });
    for (const side of [1, -1]) {
      assert.ok(reader(demanded(REST), side * 0.999 * friction * WEIGHT * arm).success);
      assert.ok(!reader(demanded(REST), side * 1.001 * friction * WEIGHT * arm).success);
    }
  });

  test("the forces at each corner give the turn about their common line and no other moment", () => {
    const contacts: Contact[] = [
      ...patch([-0.05, 0.2], 0, [0.1, 0.18], 0.9), ...patch([-0.35, -0.1], 0.2, [-0.18, -0.1], 0.9),
    ];
    for (const acceleration of [REST, AutoMovieGeometryVector3.create(1.5, 0.5, -1), AutoMovieGeometryVector3.create(-2, -1, 0.5)])
      for (const twist of [-20, 5, 20]) {
        const region = AutoMoviePhysicsBalance.prepareSupportRegion({ contacts, tolerance: TOLERANCE })(demanded(acceleration), twist);
        assert.ok(region.success && region.corners.length > 2);
        const whole: IAutoMovieVector3 = demanded(acceleration);
        for (const { point, forces } of region.corners) {
          const all: readonly IAutoMovieVector3[] = forces();
          const moment: IAutoMovieVector3 = all.reduce((sum, force, i) =>
            AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(contacts[i]!.point, point), force)), REST);
          assert.ok(vclose(all.reduce((sum, force) => AutoMovieGeometryVector3.add(sum, force), REST), whole, CLOSE * WEIGHT));
          assert.ok(vclose(moment, AutoMovieGeometryVector3.scale(whole, twist / AutoMovieGeometryVector3.length(whole)), CLOSE * WEIGHT));
        }
      }
  });

  test("order, heading and weight leave the region as it is", () => {
    const pulling: Contact[] = [
      ...LEANING,
      bare(AutoMovieGeometryVector3.create(-0.4, 1.8, -0.2), AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(0.3, 1, 0.1)), 0.5, 0.2 * WEIGHT),
    ];
    const region: Region = balanced(pulling);
    verify(pulling, region);
    const turn: number = 0.7;
    function turned({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieGeometryVector3.create(AutoMovieGeometryMath.cos(turn) * x - AutoMovieGeometryMath.sin(turn) * z, y, AutoMovieGeometryMath.sin(turn) * x + AutoMovieGeometryMath.cos(turn) * z);
    }
    const reversed: Region = balanced([...pulling].reverse());
    const rotated: Region = balanced(pulling.map((contact) => (
      { ...contact, point: turned(contact.point), normal: turned(contact.normal) })));
    const heavy = AutoMoviePhysicsBalance.prepareSupportRegion({
      contacts: pulling.map((contact) => ({ ...contact, pull: 1000 * contact.pull })),
      tolerance: TOLERANCE,
    })(AutoMovieGeometryVector3.scale(demanded(REST), 1000));
    assert.ok(heavy.success);
    for (let heading: number = 0; heading < 6.3; heading += 0.1) {
      const own: number = farthest(corners(region), heading);
      assert.ok(nclose(farthest(corners(reversed), heading), own, 2 * TOLERANCE));
      assert.ok(nclose(farthest(corners(rotated), heading + turn), own, 2 * TOLERANCE));
      assert.ok(nclose(farthest(corners(heavy), heading), own, 2 * TOLERANCE));
    }
  });

  test("a beam that presses down on a body opens the region away from it", () => {
    // Pushed down by N at x = 0.3, the floor bears W + N. So a place of the floor x, z carries the
    // weight at x + (x - 0.3) N / W and z (1 + N / W), for any N. The farthest corners of the
    // foot give the sides x <= 0.25 and x +- z <= 0.3.
    const contacts: Contact[] = [
      ...patch([-0.05, 0.25], 0, [-0.05, 0.05], 0.6), bare(AutoMovieGeometryVector3.create(0.3, 2, 0), AutoMovieGeometryVector3.create(0, -1, 0), 0),
    ];
    const region: Region = balanced(contacts);
    verify(contacts, region);
    assert.equal(region.edges.length, 3);
    assert.equal(region.open.length, 2);
    for (const { x, z } of region.open) assert.ok(nclose(x, -Math.SQRT1_2, CLOSE) && nclose(Math.abs(z), Math.SQRT1_2, CLOSE));
    assert.ok(nclose(farthest(corners(region), 0), 0.25, TOLERANCE));
    for (const heading of [Math.PI / 4, -Math.PI / 4])
      assert.ok(nclose(farthest(corners(region), heading), 0.3 * Math.SQRT1_2, TOLERANCE));
  });

  test.each([1, 2, 3, 4, 5, 6, 7, 8])("every claim about %d scattered bearings is proven by forces and planes", (count) => {
    let state: number = count;
    function draw(): number {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    }
    for (const moves of [false, true]) {
      const contacts: Contact[] = Array.from({ length: count }, () => bare(
        AutoMovieGeometryVector3.create(draw() - 0.5, 2 * draw(), draw() - 0.5),
        AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(draw() - 0.5, draw() - 0.2, draw() - 0.5)),
        draw(),
        draw() < 0.2 ? draw() * WEIGHT : 0,
      ));
      const acceleration: IAutoMovieVector3 = moves ? AutoMovieGeometryVector3.create(draw() - 0.5, draw() - 0.5, draw() - 0.5) : REST;
      const region = read(contacts, acceleration);
      if (region.success) verify(contacts, region, acceleration);
      else assert.ok(separates(contacts, region.limit, AutoMovieGeometryVector3.create(draw(), draw(), draw()), acceleration));
    }
  });

  /** Two feet, a seat and a hand on the wall of `LEANING`. */
  const seated: readonly Contact[] = [
    ...patch([-0.05, 0.2], 0, [0.1, 0.18], 0.6),
    ...[1.25, 1.35].flatMap((y) => [0.1, 0.18].map((z) => bare(AutoMovieGeometryVector3.create(0.5, y, z), AutoMovieGeometryVector3.create(-1, 0, 0), 0.4))),
    ...patch([-0.35, -0.1], 0.2, [-0.18, -0.1], 0.6),
    ...patch([-0.4, -0.2], 0.45, [-0.1, 0.1], 0.5),
  ];
  test.each([
    { name: "a foot and a hand", contacts: LEANING },
    { name: "two feet, a seat and a hand", contacts: seated },
  ])("a refused force leaves nothing in the reader of $name", ({ contacts }) => {
    const reader = AutoMoviePhysicsBalance.prepareSupportRegion({ contacts, tolerance: TOLERANCE });
    const forceA: IAutoMovieVector3 = demanded(REST);
    // The wall pushes only along -X, and the floor holds no such push along +X.
    const forceInfeasible: IAutoMovieVector3 = demanded(AutoMovieGeometryVector3.create(100, 0, 0));
    const warmFirst = reader(forceA);
    const infeasible = reader(forceInfeasible);
    const warmAfter = reader(forceA);
    const coldA = AutoMoviePhysicsBalance.prepareSupportRegion({ contacts, tolerance: TOLERANCE })(forceA);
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
    // The forces of the first answer are still those of its corners after the refused force.
    verify(contacts, warmFirst, REST);
    verify(contacts, warmAfter, REST);
  });

  test("level support shares one hull across forces and prepares cones only on refusal", (): void => {
    for (const n of [8, 16]) {
      let normalReads = 0;
      let pointReads = 0;
      let frictionReads = 0;
      const contacts = Array.from({ length: n }, (_, i) => {
        const angle = (2 * Math.PI * i) / n;
        const px = AutoMovieGeometryMath.cos(angle);
        const pz = AutoMovieGeometryMath.sin(angle);
        return {
          point: { get x() { ++pointReads; return px; }, y: 0, z: pz },
          normal: { get x() { ++normalReads; return 0; }, y: 1, z: 0 },
          get friction() { ++frictionReads; return 0.6; },
          pull: 0,
        };
      });
      const props = { contacts, tolerance: TOLERANCE };
      const forces = [REST, AutoMovieGeometryVector3.create(2, 0, 1), AutoMovieGeometryVector3.create(-2, 0, -1), REST].map(demanded);
      const outside = demanded(AutoMovieGeometryVector3.create(10, 0, 0));
      const outsideOther = demanded(AutoMovieGeometryVector3.create(-10, 0, 0));

      const outline = AutoMoviePhysicsBalance.prepareSupportOutline(props);
      assert.ok(normalReads <= n + 1, `setup normalReads=${normalReads} > ${n + 1}`);
      assert.ok(pointReads <= 2 * n, `setup pointReads=${pointReads} > ${2 * n}`);
      assert.ok(frictionReads <= n + 1, `setup frictionReads=${frictionReads} > ${n + 1}`);
      const setupNormals = normalReads;
      const setupPoints = pointReads;
      const setupFriction = frictionReads;

      const first = outline(forces[0]!);
      assert.equal(first.success, true);
      assert.equal(normalReads - setupNormals, 0);
      assert.equal(pointReads - setupPoints, 0);
      assert.equal(frictionReads - setupFriction, 0);

      const rest = forces.slice(1).map((force) => outline(force));
      assert.equal(normalReads - setupNormals, 0);
      assert.equal(pointReads - setupPoints, 0);
      assert.equal(frictionReads - setupFriction, 0);

      // Level support shares the exact projected corner set across all feasible loads.
      for (const answer of rest) {
        assert.equal(answer.success, true);
        assert.equal(answer.corners.length, first.corners.length);
        for (let c = 0; c < first.corners.length; ++c) {
          assert.ok(Object.is(answer.corners[c]!.point.x, first.corners[c]!.point.x));
          assert.ok(Object.is(answer.corners[c]!.point.y, first.corners[c]!.point.y));
          assert.ok(Object.is(answer.corners[c]!.point.z, first.corners[c]!.point.z));
        }
      }

      // Unoptimized/fallback control: an out-of-cone load prepares cones lazily, strictly
      // exceeding the zero query-time cone-preparation bound of feasible level queries.
      const failed = outline(outside);
      assert.equal(failed.success, false);
      const refusalNormalDelta = normalReads - setupNormals;
      const refusalFrictionDelta = frictionReads - setupFriction;
      assert.ok(refusalNormalDelta >= n, `refusal normalReads delta=${refusalNormalDelta} < ${n}`);
      assert.ok(refusalFrictionDelta > 0 && refusalFrictionDelta <= n);
      assert.deepEqual(failed, AutoMoviePhysicsBalance.prepareSupportRegion(props)(outside));

      // Cones prepared on the first refusal are reused on a second refusal and do not disturb feasible reuse.
      const afterFirstRefusalFriction = frictionReads;
      const failedOther = outline(outsideOther);
      assert.equal(failedOther.success, false);
      assert.equal(frictionReads - afterFirstRefusalFriction, 0);
      assert.deepEqual(failedOther, AutoMoviePhysicsBalance.prepareSupportRegion(props)(outsideOther));

      const afterRefusalsNormals = normalReads;
      const afterRefusalsFriction = frictionReads;
      const repeated = outline(forces[0]!);
      assert.deepEqual(repeated, first);
      assert.equal(normalReads - afterRefusalsNormals, 0);
      assert.equal(frictionReads - afterRefusalsFriction, 0);

      for (const [i, answer] of [first, ...rest].entries()) {
        const full = AutoMoviePhysicsBalance.prepareSupportRegion(props)(forces[i]!);
        assert.ok(full.success);
        assert.equal(full.corners.length, n);
        assert.deepEqual(answer, {
          success: true,
          edges: full.edges.map(({ normal, offset }) => ({ normal, offset })),
          corners: full.corners.map(({ point }) => ({ point })),
        });
      }

      // Positive control: tilted non-level coplanar contacts still skip cone preparation on
      // feasible loads, while re-projecting distinct corners for distinct force directions.
      let tiltedFrictionReads = 0;
      const tiltedNormal = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(-0.2, 1, 0));
      const tiltedContacts = Array.from({ length: n }, (_, i) => {
        const angle = (2 * Math.PI * i) / n;
        const x = AutoMovieGeometryMath.cos(angle);
        return {
          point: AutoMovieGeometryVector3.create(x, 0.2 * x, AutoMovieGeometryMath.sin(angle)),
          normal: tiltedNormal,
          get friction() { ++tiltedFrictionReads; return 0.8; },
          pull: 0,
        };
      });
      const tiltedOutline = AutoMoviePhysicsBalance.prepareSupportOutline({ contacts: tiltedContacts, tolerance: TOLERANCE });
      const tiltedSetupFriction = tiltedFrictionReads;
      const t0 = tiltedOutline(forces[0]!);
      const t1 = tiltedOutline(forces[1]!);
      assert.equal(t0.success, true);
      assert.equal(t1.success, true);
      assert.equal(tiltedFrictionReads - tiltedSetupFriction, 0);
      const tiltedMoved = t0.corners.some(
        (corner, idx) => Math.abs(corner.point.x - t1.corners[idx]!.point.x) > 1e-6,
      );
      assert.ok(tiltedMoved, "tilted coplanar support must re-project corners when load tilts");
      // Twisting a level load forces cone/simplex fallback on the first query, exceeding the zero bound.
      let twistedFrictionReads = 0;
      const twistedContacts = Array.from({ length: n }, (_, i) => {
        const angle = (2 * Math.PI * i) / n;
        return {
          point: AutoMovieGeometryVector3.create(AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle)),
          normal: UP,
          get friction() { ++twistedFrictionReads; return 0.6; },
          pull: 0,
        };
      });
      const twistedOutline = AutoMoviePhysicsBalance.prepareSupportOutline({ contacts: twistedContacts, tolerance: TOLERANCE });
      const twistedSetupFriction = twistedFrictionReads;
      const twisted = twistedOutline(forces[0]!, 1);
      assert.equal(twisted.success, true);
      assert.ok(
        twistedFrictionReads - twistedSetupFriction >= n,
        "twisted control must prepare cones, exceeding zero-cone-prep bound",
      );
    }
  });

  test("coplanar single-normal contacts inside every friction cone return the projected hull with zero simplex reads", () => {
    const n: number = 24;
    let normalReads: number = 0;
    const contacts: Contact[] = Array.from({ length: n }, (_, i) => {
      const angle: number = (2 * Math.PI * i) / n;
      return bare(
        AutoMovieGeometryVector3.create(0.2 * AutoMovieGeometryMath.cos(angle), 0, 0.2 * AutoMovieGeometryMath.sin(angle)),
        {
          get x(): number {
            ++normalReads;
            return 0;
          },
          y: 1,
          z: 0,
        },
        0.6,
      );
    });
    const props: AutoMoviePhysicsBalance.ISupportRegionProps = { contacts, tolerance: TOLERANCE };
    const regionReader = AutoMoviePhysicsBalance.prepareSupportRegion(props);
    const outlineReader = AutoMoviePhysicsBalance.prepareSupportOutline(props);

    // Inside-cone vertical and tilted forces take the direct hull path: 0 normal reads during outline evaluation!
    for (const acc of [REST, AutoMovieGeometryVector3.create(2.0, 0, 1.0)]) {
      const force: IAutoMovieVector3 = demanded(acc);
      normalReads = 0;
      const outline = outlineReader(force);
      assert.ok(outline.success);
      assert.equal(normalReads, 0, `expected 0 simplex normal reads on coplanar hull, got ${normalReads}`);
      assert.equal(outline.corners.length, n);
      assert.equal(outline.edges.length, n);

      normalReads = 0;
      const full = regionReader(force);
      assert.ok(full.success);
      // Only limit(proof) reads each bearing's normal once per edge: n * n.
      assert.equal(normalReads, full.edges.length * n);
      verify(contacts, full, acc);
    }

    // Positive control: acceleration outside the friction cone (tan = 10 / 9.80665 > 0.6) falls back to simplex and refuses.
    normalReads = 0;
    const outside = regionReader(demanded(AutoMovieGeometryVector3.create(10, 0, 0)));
    assert.equal(outside.success, false);
    assert.ok(normalReads > 0, "out-of-cone force must run the simplex search");
    assert.ok(separates(contacts, outside.limit, REST, AutoMovieGeometryVector3.create(10, 0, 0)));
  });

  test("thin tilted supports project again for each force and retain the earlier answer", (): void => {
    for (const n of [8, 16]) {
      const normal = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(-0.25, 1, 0));
      const contacts = Array.from({ length: n }, (_, i) => {
        const angle = (2 * Math.PI * i) / n;
        const x = AutoMovieGeometryMath.cos(angle);
        return bare(AutoMovieGeometryVector3.create(x, x / 4, 2e-6 * AutoMovieGeometryMath.sin(angle)), normal, 0.8);
      });
      const props = { contacts, tolerance: TOLERANCE };
      const outline = AutoMoviePhysicsBalance.prepareSupportOutline(props);
      const initial = outline(UP);
      assert.ok(initial.success);
      for (const x of [0.2, 0.2 + Number.EPSILON, -0.2, 0]) {
        const force = AutoMovieGeometryVector3.create(x, 1, 0);
        const answer = outline(force);
        assert.ok(answer.success);
        assert.deepEqual(answer, AutoMoviePhysicsBalance.prepareSupportOutline(props)(force));
        const far = Math.max(...answer.corners.map(({ point }) => point.x));
        assert.ok(nclose(far, 1 - x / 4, CLOSE));
      }
      assert.deepEqual(initial, outline(UP));
    }
  });

  test("S2: prepareLoadSearch warm-starts neighboring forces with zero Phase-I simplex reads and falls back cleanly when infeasible", () => {
    const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      LEANING.reduce((sum, { point }) => AutoMovieGeometryVector3.add(sum, point), REST),
      1 / LEANING.length,
    );
    const rawBearings = LEANING.map((contact) => prepareBearing(contact, middle));
    const extent: number = rawBearings.reduce((most, { arm }) => Math.max(most, AutoMovieGeometryVector3.length(arm)), 0) || 1;
    let armReads: number = 0;
    const countedBearings = rawBearings.map((b) => ({
      ...b,
      get arm(): IAutoMovieVector3 {
        ++armReads;
        return b.arm;
      },
    }));
    const warm: ILoadWarmBasis = {
      owners: new Int32Array(4).fill(-1),
      forces: new Float64Array(12),
      push: new Float64Array(3),
      demand: new Float64Array(4),
      shares: new Float64Array(4),
      valid: false,
    };

    // 1. Cold carry runs Phase-I simplex pivots (many arm reads) and records a valid warm basis.
    armReads = 0;
    const push1: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const demand1: Float64Array = Float64Array.of(0, 1, 0, 0);
    const search1 = prepareLoadSearch(countedBearings, push1, demand1, extent, warm);
    const res1 = search1.carry();
    assert.equal(res1.success, true);
    assert.equal(warm.valid, true);
    const coldReads: number = armReads;
    assert.ok(coldReads >= countedBearings.length * 4, `expected >= ${countedBearings.length * 4} cold arm reads, got ${coldReads}`);

    // 2. Warm carry on a nearby tilted force reuses the basis with 0 Phase-I seek reads (only 4 arm reads to build B)
    // and produces the exact same support extent as a cold search within tolerance.
    const push2: IAutoMovieVector3 = { x: -0.02, y: 1, z: 0.01 };
    const demand2: Float64Array = Float64Array.of(-0.02, 1, 0.01, 0);
    armReads = 0;
    const searchWarm = prepareLoadSearch(countedBearings, push2, demand2, extent, warm);
    const resWarm = searchWarm.carry();
    const warmCarryReads: number = armReads;
    assert.equal(resWarm.success, true);
    assert.equal(warmCarryReads, 4, `expected exactly 4 basis-build arm reads and 0 simplex seek reads, got ${warmCarryReads}`);

    const searchCold = prepareLoadSearch(rawBearings, push2, demand2, extent);
    assert.equal(searchCold.carry().success, true);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const rw = searchWarm.reach(dx, dz);
      const rc = searchCold.reach(dx, dz);
      assert.equal(rw.open, rc.open);
      const valWarm: number = dx * rw.x + dz * rw.z;
      const valCold: number = dx * rc.x + dz * rc.z;
      assert.ok(Math.abs(valWarm - valCold) <= 1e-6, `reach(${dx},${dz}) support value: warm=${valWarm} vs cold=${valCold}`);
      assert.ok(Math.abs(rw.x - rc.x) <= 1e-5, `reach(${dx},${dz}).x: warm=${rw.x} vs cold=${rc.x}`);
      assert.ok(Math.abs(rw.z - rc.z) <= 1e-5, `reach(${dx},${dz}).z: warm=${rw.z} vs cold=${rc.z}`);
    }

    // 3. Positive control: infeasible force falls back to Phase-I simplex, rejects, and leaves warm basis intact.
    const pushBad: IAutoMovieVector3 = { x: 100, y: 1, z: 0 };
    const demandBad: Float64Array = Float64Array.of(100, 1, 0, 0);
    armReads = 0;
    const searchBad = prepareLoadSearch(countedBearings, pushBad, demandBad, extent, warm);
    const resBad = searchBad.carry();
    assert.equal(resBad.success, false);
    assert.ok(armReads > 4, "infeasible force must fall back to simplex");
    assert.equal(warm.valid, true, "failed carry must preserve prior valid warm basis");
  });

  test("prepareSupportSearch returns bit-identical answers regardless of prior query order", () => {
    const loads: readonly (readonly [IAutoMovieVector3, number])[] = [
      [{ x: 0, y: WEIGHT, z: 0 }, 0],
      [{ x: -0.02 * WEIGHT, y: WEIGHT, z: 0.01 * WEIGHT }, 0],
      [{ x: 0.03 * WEIGHT, y: WEIGHT, z: -0.02 * WEIGHT }, 0.5],
      [{ x: -0.01 * WEIGHT, y: WEIGHT, z: 0.02 * WEIGHT }, -0.4],
    ];
    const directions: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const probe = (search: ReturnType<typeof prepareSupportSearch>, [force, twist]: readonly [IAutoMovieVector3, number]): readonly number[] => {
      const carried = search.carry(force, twist, false);
      assert.equal(carried.success, true);
      return directions.flatMap(([dx, dz]) => {
        const r = carried.reach(dx, dz);
        return [r.open ? 1 : 0, r.x, r.z];
      });
    };
    const forwardSearch = prepareSupportSearch({ contacts: LEANING });
    const forward: readonly (readonly number[])[] = loads.map((load) => probe(forwardSearch, load));
    const reverseSearch = prepareSupportSearch({ contacts: LEANING });
    const reverse: readonly (readonly number[])[] = [...loads].reverse().map((load) => probe(reverseSearch, load)).reverse();
    const fresh: readonly (readonly number[])[] = loads.map((load) => probe(prepareSupportSearch({ contacts: LEANING }), load));
    assert.deepEqual(forward, fresh);
    assert.deepEqual(reverse, fresh);
  });

  test("boundRegion performs zero side sorts [0, 0] on closed hulls via local output buffer instrumentation and sorts open regions", (): void => {
    const watchSides = (): { readonly out: IRegionSide[]; readonly sorts: () => number } => {
      let sortCalls: number = 0;
      const out: IRegionSide[] = [];
      Object.defineProperty(out, "sort", {
        value(...args: Parameters<IRegionSide[]["sort"]>): IRegionSide[] {
          ++sortCalls;
          return Array.prototype.sort.apply(this, args);
        },
      });
      return { out, sorts: () => sortCalls };
    };
    const closedSorts: number[] = [];
    for (const n of [8, 16]) {
      // Shift starting angle so cyclic rotation to the canonical (-pi, pi] first normal is exercised.
      const places = Array.from({ length: n }, (_, i) => {
        const angle = (2 * Math.PI * i) / n + 0.7;
        return {
          value: 0, open: false, x: AutoMovieGeometryMath.cos(angle), z: AutoMovieGeometryMath.sin(angle),
          held: 1, excess: 0, moment: REST, force: REST, loads: null,
        };
      });
      const hull = outlineRegion(places, 1e-6);
      const local = watchSides();
      const sides = boundRegion(places, [], 1e-6, 1e-4, local.out);
      closedSorts.push(local.sorts());
      assert.equal(sides, local.out);
      assert.equal(sides.length, hull.length);
      assert.equal(sides.length, n);
      // Verify canonical (-pi, pi] starting side and strictly counter-clockwise cyclic order.
      for (let i = 0; i < sides.length; ++i) {
        const a = sides[i]!;
        const b = sides[(i + 1) % sides.length]!;
        assert.ok(a.x * b.z - a.z * b.x > 0, `not CCW at ${i}`);
        if (i + 1 < sides.length)
          assert.ok(AutoMovieGeometryMath.atan2(a.z, a.x) <= AutoMovieGeometryMath.atan2(b.z, b.x) + 1e-12);
      }
    }
    // Zero sorts on closed hulls at both sizes; restoring sides.sort() fails this immediately as [1, 1].
    assert.deepEqual(closedSorts, [0, 0]);
    // Positive control: open directions merge open and hull sides and invoke out.sort() at least once.
    const openPlaces = [
      { value: 0, open: false, x: 0, z: 0, held: 1, excess: 0, moment: REST, force: REST, loads: null },
      { value: 0, open: false, x: 1, z: 0, held: 1, excess: 0, moment: REST, force: REST, loads: null },
      { value: 0, open: false, x: 0, z: 1, held: 1, excess: 0, moment: REST, force: REST, loads: null },
    ];
    const openLocal = watchSides();
    const openSides = boundRegion(openPlaces, [{ x: -1, z: 0, curved: false }], 1e-6, 1e-4, openLocal.out);
    assert.ok(openLocal.sorts() >= 1, `expected open region to invoke local out.sort(), got ${openLocal.sorts()}`);
    assert.ok(openSides.length >= 2);
    for (let i = 0; i + 1 < openSides.length; ++i) {
      const a = openSides[i]!;
      const b = openSides[i + 1]!;
      assert.ok(AutoMovieGeometryMath.atan2(a.z, a.x) <= AutoMovieGeometryMath.atan2(b.z, b.x) + 1e-12);
    }
  });

  test("prepareLoadSearch rejects a stale warm basis when friction cones narrow on the same demand (Finding 9)", (): void => {
    const wideContacts: readonly Contact[] = patch([-0.2, 0.2], 0, [-0.1, 0.1], 0.8);
    const narrowContacts: readonly Contact[] = patch([-0.2, 0.2], 0, [-0.1, 0.1], 0.05);
    const middle: IAutoMovieVector3 = REST;
    const wideBearings = wideContacts.map((c) => prepareBearing(c, middle, AutoMovieGeometryVector3.subtract(c.point, middle)));
    const narrowBearings = narrowContacts.map((c) => prepareBearing(c, middle, AutoMovieGeometryVector3.subtract(c.point, middle)));
    const extent: number = AutoMovieGeometryMath.hypot(0.2, 0.1);
    const push: IAutoMovieVector3 = { x: 0.5, y: 1, z: 0 };
    const demand: Float64Array = Float64Array.of(0.5, 1, 0, 0);
    const warm: ILoadWarmBasis = {
      owners: new Int32Array(4),
      forces: new Float64Array(12),
      push: new Float64Array(3),
      demand: new Float64Array(4),
      shares: new Float64Array(4),
      valid: false,
    };
    const wideRes = prepareLoadSearch(wideBearings, push, demand, extent, warm).carry();
    assert.equal(wideRes.success, true);
    assert.equal(warm.valid, true);
    // Lateral push 0.5 > narrow friction 0.05 is physically infeasible; reusing the wide warm basis MUST fail.
    const narrowRes = prepareLoadSearch(narrowBearings, push, demand, extent, warm).carry();
    assert.equal(narrowRes.success, false, "warm basis from mu=0.8 must not certify mu=0.05 under push.x=0.5");
  });

  test("twisted coplanar infeasibility returns exact O(1) Farkas limit with zero cone prep, while feasible twist preserves outline/region parity", (): void => {
    for (const n of [8, 16]) {
      let normalReads: number = 0;
      let frictionReads: number = 0;
      const contacts: Contact[] = Array.from({ length: n }, (_, i) => {
        const angle: number = (2 * Math.PI * i) / n;
        return {
          point: AutoMovieGeometryVector3.create(0.2 * AutoMovieGeometryMath.cos(angle), 0, 0.15 * AutoMovieGeometryMath.sin(angle)),
          normal: {
            get x(): number {
              ++normalReads;
              return 0;
            },
            y: 1,
            z: 0,
          },
          get friction(): number {
            ++frictionReads;
            return 0.6;
          },
          pull: 0,
        };
      });
      const props: AutoMoviePhysicsBalance.ISupportRegionProps = { contacts, tolerance: TOLERANCE };
      const region = AutoMoviePhysicsBalance.prepareSupportRegion(props);
      const outline = AutoMoviePhysicsBalance.prepareSupportOutline(props);
      const distance = AutoMoviePhysicsBalance.prepareSupportDistance(props);

      // Out-of-cone force with non-zero twist: exact O(1) analytical certificate, zero query-time reads.
      const accOut: IAutoMovieVector3 = AutoMovieGeometryVector3.create(8, 0, 0);
      const fOut: IAutoMovieVector3 = demanded(accOut);
      normalReads = 0;
      frictionReads = 0;
      const refusedReg = region(fOut, 15);
      const refusedOut = outline(fOut, 15);
      const refusedDist = distance(fOut, 15, AutoMovieGeometryVector3.create(0, 1, 0));
      assert.equal(refusedReg.success, false);
      assert.equal(refusedOut.success, false);
      assert.equal(refusedDist.success, false);
      assert.equal(normalReads, 0, `expected 0 query normal reads at N=${n}, got ${normalReads}`);
      assert.equal(frictionReads, 0, `expected 0 query friction reads at N=${n}, got ${frictionReads}`);
      assert.equal(refusedReg.load, Infinity);
      assert.deepEqual(refusedOut, refusedReg);
      assert.deepEqual(refusedDist, refusedReg);
      for (const place of [REST, AutoMovieGeometryVector3.create(0.2, 1, -0.1), AutoMovieGeometryVector3.create(-3, 2, 4)])
        assert.ok(separates(contacts, refusedReg.limit, place, accOut));

      // Feasible curved twisted positive control: exact outline/region parity, load headroom, and exact normal-read delta.
      const fIn: IAutoMovieVector3 = demanded(REST);
      normalReads = 0;
      frictionReads = 0;
      const full = region(fIn, -60);
      const visits: number = normalReads;
      const fullFriction: number = frictionReads;
      assert.ok(full.success);
      assert.ok(full.edges.length >= 8, `expected curved boundary at N=${n}, got ${full.edges.length} edges`);
      assert.ok(full.load > 1e3 * WEIGHT, `load=${full.load} <= 1e3*WEIGHT`);
      assert.ok(fullFriction >= n, "feasible twisted load must lazily prepare cones");
      normalReads = 0;
      const partial = outline(fIn, -60);
      assert.equal(visits - normalReads, full.edges.length * n);
      assert.deepEqual(partial, {
        success: true,
        edges: full.edges.map(({ normal, offset }) => ({ normal, offset })),
        corners: full.corners.map(({ point }) => ({ point })),
      });
    }
  });
});
