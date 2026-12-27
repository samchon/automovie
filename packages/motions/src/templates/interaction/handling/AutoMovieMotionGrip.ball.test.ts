import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieCoordinateReference, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsPoseSolve, AutoMovieKinematicsStepPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { describe, test, vi } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { checkGripGap } from "../../../internal/test/staging/checkGripGap";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { playActs } from "../../../internal/test/staging/playActs";
import { grip } from "../../../internal/handling/grip";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/** A wrist and its five digits. Each phalanx carries a round pad at the middle of its bone. */
function hand(scale: number): IAutoMovieStagingBody {
  const { rig } = placeGesturer("a");
  assert.ok(rig.type === "rig");
  const scaled = ({ x, y, z }: IAutoMovieVector3) => ({ x: x * scale, y: y * scale, z: z * scale });
  const digit = (id: string) => /^right(Thumb|Index|Middle|Ring|Little)/.test(id);
  const links = rig.links.filter(({ id }) => id === "rightHand" || digit(id)).map((link): IAutoMovieRigLink => {
    if (!digit(link.id)) return link;
    const next = rig.joints?.find(({ parent }) => parent === link.id);
    const axis = link.id.startsWith("rightThumb") ? "z" : "y";
    const length = next?.frame.position[axis] ?? (axis === "z" ? 0.02 : -0.02);
    const position = scaled({ ...ORIGIN, [axis]: length / 2 });
    return { ...link, solids: [{
      id: link.id + "Pad", kind: "sphere", material: "skin", radius: 0.008 * scale, transform: { position, rotation: rotatedBy("y", 0) },
    }] };
  });
  return {
    id: "a", fixed: true,
    rig: {
      type: "rig", id: "hand", materials: [{ id: "skin", friction: 0.6 }], links,
      joints: rig.joints!.filter(({ id }) => digit(id)).map((joint) => ({
        ...joint, frame: { ...joint.frame, position: scaled(joint.frame.position) },
      })),
      sites: rig.sites!.filter(({ id }) => id === "rightPalm").map((site) => {
        const { on } = site;
        assert.ok(on.type === "link");
        return { ...site, on: { ...on, frame: { ...on.frame, position: scaled(on.frame.position) } } };
      }),
    },
  };
}

/** Degrees at which a joint counts as at the end of its range. */
const RANGE_END = 0.01;

/** Metres within which a digit touches: a finger of a tenth of a metre that turns by so many degrees. */
const TOUCHES = ((RANGE_END * Math.PI) / 180) * 0.1;

/** A regulation baseball and one that is 3 mm larger, metres. */
const RADII = [0.0368, 0.0398] as const;

// Independent of the solver and separation cores. Work in millimetres at
// unit hand scale, undoing the two rotations of the thumb base. B and C
// are the components of the ball centre in the plane of the last hinges.
function thumbGeometry(scale: number, radius: number) {
  const r = radius * 1000 / scale;
  const q = r + 8;
  const sin = (angle: number) => Math3.sin(Math3.radians(angle));
  const cos = (angle: number) => Math3.cos(Math3.radians(angle));
  const square = (x: number) => x * x;
  const b = (m: number) => r * cos(m) + 30 * sin(m);
  const c = (m: number, a: number) => (r * sin(m) - 30 * cos(m)) * cos(a) + 40 * sin(a);
  const squared = (m: number, a: number, p: number, d?: number) => {
    const x = d === undefined ? 14 * sin(p) : 28 * sin(p) + 10 * sin(p + d);
    const z = 45 + (d === undefined ? 14 * cos(p) : 28 * cos(p) + 10 * cos(p + d));
    return square(r) + square(40) + square(30) + square(x) + square(z) - 2 * (b(m) * x + c(m, a) * z);
  };
  return { b, c, squared, sin, cos, square, q, r };
}

test.each(RADII)("thumb pad contact and range endpoints conflict on the large hand at %d m", (radius) => {
  const scale = 1.1;
  const { rig } = hand(scale);
  assert.ok(rig.type === "rig");
  const palm = rig.sites!.find(({ id }) => id === "rightPalm")!.on;
  assert.ok(palm.type === "link" && palm.id === "rightHand");
  // Palm +Y points along hand +X. A ball carried one radius above
  // this site has centre (r, -40, -30) relative to the thumb base.
  assert.deepEqual(palm.frame.position, { x: 0, y: -0.07 * scale, z: 0 });
  assert.deepEqual(palm.frame.rotation, { x: 0.5, y: 0.5, z: -0.5, w: 0.5 });
  const sphere = ball(radius).rig;
  assert.ok(sphere.type === "rig");
  const centre = sphere.sites!.find(({ id }) => id === "middle")!.on;
  assert.ok(centre.type === "link" && centre.id === "ball");
  assert.deepEqual(centre.frame.position, ORIGIN);
  const hull = sphere.links.find(({ id }) => id === centre.id)!.solids[0]!;
  assert.ok(hull.kind === "sphere");
  assert.equal(hull.radius, radius);
  assert.deepEqual(hull.transform.position, centre.frame.position);
  const joints = rig.joints!.filter(({ id }) => id.startsWith("rightThumb"));
  for (const { frame } of joints)
    assert.deepEqual(frame.rotation, rotatedBy("y", 0));
  assert.deepEqual(joints.map(({ id, parent, frame }) => [id, parent, frame.position]), [
    ["rightThumbMetacarpal", "rightHand", { x: 0, y: -0.03 * scale, z: 0.03 * scale }],
    ["rightThumbProximal", "rightThumbMetacarpal", { x: 0, y: 0, z: 0.045 * scale }],
    ["rightThumbDistal", "rightThumbProximal", { x: 0, y: 0, z: 0.028 * scale }],
  ]);
  const turn = { x: 0, y: 1, z: 0 };
  assert.deepEqual(joints.flatMap(({ motion }) => {
    assert.ok(motion.type === "axes");
    return motion.axes.map(({ id, direction, range }) => [id, direction, range?.least, range?.most]);
  }), [["flexion", turn, 0, 60], ["abduction", { x: 1, y: 0, z: 0 }, -30, 30],
    ["flexion", turn, 0, 80], ["flexion", turn, 0, 80]]);
  for (const [name, offset] of [["rightThumbProximal", 0.014], ["rightThumbDistal", 0.01]] as const) {
    const pads: IAutoMovieRigLink["solids"] = rig.links.find(({ id }) => id === name)!.solids;
    assert.equal(pads.length, 1);
    const pad: IAutoMovieRigLink["solids"][number] = pads[0]!;
    assert.ok(pad.kind === "sphere");
    assert.equal(pad.radius, 0.008 * scale);
    assert.deepEqual(pad.transform.position, { x: 0, y: 0, z: offset * scale });
  }
  const { b, c, squared, sin, cos, square, q, r } = thumbGeometry(scale, radius);
  // Proximal distance decreases with each angle throughout these ranges.
  // For M, 45 cos(A) B dominates 14 times the transverse component.
  // For A, 40 cos(A) dominates 30 |sin(A)|. For P, C < 45 and B > 0.
  const contact = square(q + TOUCHES * 1000 / scale);
  const minimum = squared(60, 30, 80);
  // From the proximal pad the distal pad is u = 14 + 10 cos(D)
  // ahead and v = 10 sin(D) across. At the angles below the centre
  // is ahead by at least f and its across component is positive.
  // Thus dDistal² <= dProximal² - u (2f - u) + v².
  const intrudes = (upper: number, minB: number, minC: number, p: number) => {
    const f = minB * sin(p) + (minC - 45) * cos(p) - 14;
    assert.ok(2 * f > 24);
    assert.ok(upper - (14 + 10 * cos(80)) * (2 * f - 24) + 100 < square(q));
  };
  if (minimum <= contact) {
    assert.ok(squared(50, 30, 80) > contact && squared(60, 30, 60) > contact);
    // At contact M > 50 and P > 60. Bound C from the distance
    // at P = 80, with B bounded by the length of its projection.
    const minC = (square(r) + 2500 + 2221 + 1260 * cos(80) -
      28 * Math.sqrt(square(r) + 900) * sin(80) - contact) / (2 * (45 + 14 * cos(80)));
    intrudes(contact, Math.min(b(50), b(60)), minC, 60);
  }
  // The alternative to contact requires all three upper endpoints.
  const m = 60 - RANGE_END;
  const a = 30 - RANGE_END;
  const p = 80 - RANGE_END;
  intrudes(squared(m, a, p), Math.min(b(m), b(60)), c(m, a), p);
});

describe("A hand that closes on a ball in its palm", (): void => {
  test("the end of a moving tangent alone cannot certify a gap", (): void => {
    assert.equal(checkGripGap.needsSample(0, 0, 0, 1), false);
    assert.equal(checkGripGap.needsSample(0.002, 0.002, 0.003, 1), false);
    assert.equal(checkGripGap.needsSample(0, 0, 1, Number.EPSILON), true);
    assert.equal(checkGripGap.needsSample(0.00001, 0, 0.001, 0.5), true);
    assert.equal(checkGripGap.needsSample(0, 0.00001, 0.001, 0.5), true);
  });

  // Binary fractions keep the static tangency exact. A wrist that moves
  // along Z cannot change the gap measured along X.
  test.each([0, 0.25])("a wrist moving at %d m/s carries both spheres", (speed): void => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const gap of [0, 0.00390625, -0.0000152587890625]) {
        const radius = 0.03125;
        const x = 2 * radius + gap;
        const played = playActs({
          seconds: 1, gravity: 0, compiler,
          bodies: [movingSphere("wrist", radius, 0, speed), movingSphere("ball", radius, x, speed)],
          statements: [AutoMovieMotionContact.hold({
            id: "lies", from: STAGE_START, a: onPart("ball", "middle"),
            b: shifted(onPart("wrist", "middle"), { x }), lead: 0, lasts: null, stance: UNSTATED,
          })],
        }, (read) => JSON.stringify({ speed, gap, sides: traceContact(read, [0, 1], { wrist: ["middle"], ball: ["middle"] }) }));
        for (const id of ["wrist", "ball"])
          assert.equal(played.frame(id, "middle", 1, "left").position.z, speed, JSON.stringify({ id, speed, gap }));
        for (const side of ["left", "right"] as const) {
          const wrist = played.frame("wrist", "middle", 0.5, side);
          const sphere = played.frame("ball", "middle", 0.5, side);
          assert.deepEqual(wrist.position, { ...ORIGIN, z: speed / 2 });
          assert.deepEqual(sphere.position, { ...ORIGIN, x, z: speed / 2 });
        }
        const requests: string[] = [];
        const check = () => checkGripGap({ ...played, reader: {
          read(request) {
            requests.push(`${request.second} ${request.side}`);
            return played.reader.read(request);
          },
          batch: (items) => played.reader.batch(items),
        } }, "wrist", ["ball"], "ball");
        if (gap < 0) {
          assert.throws(check, /"distance":-/);
          assert.deepEqual(requests, ["0 right"]);
        } else {
          assert.equal(check().get("ball"), gap);
          assert.deepEqual(requests, ["0 right", "1 left"]);
        }
      }
    } finally {
      compiler.close();
    }
  });

  test("a wrist moving freely releases its passenger without changing its world velocity", (): void => {
    const radius = 0.03125;
    const x = 2 * radius + 0.00390625;
    const speed = 0.25;
    const played = playActs({
      seconds: 1, gravity: 0,
      bodies: [movingSphere("ball", radius, x, speed), movingSphere("wrist", radius, 0, speed)],
      statements: [AutoMovieMotionContact.hold({
        id: "lies", from: STAGE_START, a: onPart("ball", "middle"),
        b: shifted(onPart("wrist", "middle"), { x }), lead: 0, lasts: 0.5, stance: UNSTATED,
      })],
    });
    const ballIndex = played.motion.bodies.findIndex(({ id }) => id === "ball");
    const wristIndex = played.motion.bodies.findIndex(({ id }) => id === "wrist");
    const placements = played.motion.bodies[ballIndex]!.placements;
    const first = placements[0]!;
    assert.ok(first.type === "held" && first.body === wristIndex);
    assert.equal(placements.at(-1)!.type, "free");
    for (const { type, interval } of placements)
      assert.ok(type === "held" ? interval.end <= 0.5 : interval.start >= 0.5);
    for (const second of [0.25, 0.5, 0.75])
      for (const side of ["left", "right"] as const) {
        const state = played.reader.read({ second, side, rates: true }).bodies[ballIndex];
        assert.ok(state?.type === "present" && state.velocities);
        assert.deepEqual([...state.frames.subarray(0, 3)], [x, 0, second * speed]);
        assert.deepEqual([...state.velocities.subarray(0, 3)], [0, 0, speed]);
      }
  });

  test.each(([0.9, 1.1] as const).flatMap((scale) => RADII.map((radius) => [scale, radius] as const)))("every digit of a hand at scale %s touches a ball of %d m or is bent as far as it goes, and none enters it", (scale, radius): void => {
    const counts = { executed: 0, reused: 0, active: 0, peak: 0, solves: 0, repeats: 0, held: 0 };
    const questions: AutoMovieKinematicsPoseSolve.IProps[] = [];
    const bind = AutoMovieKinematicsPoseSolve.bind;
    const bound = vi.spyOn(AutoMovieKinematicsPoseSolve, "bind").mockImplementation((options) => {
      const solve = bind(options);
      return (props) => {
        ++counts.solves;
        if (questions.some((before) => isDeepStrictEqual(before, props))) ++counts.repeats;
        questions.push(props);
        return solve(props);
      };
    });
    // A held target can take its earlier answers before asking the compiler
    // for a pose. Count only the very same nonempty closing answers carried
    // to a later knot with no round, never just matching joint values.
    const play = AutoMovieKinematicsStepPlaying.play;
    const steps = vi.spyOn(AutoMovieKinematicsStepPlaying, "play").mockImplementation((...args) => {
      const result = play(...args);
      const found = new Map<AutoMovieKinematicsPoseSolve.ISolved["answers"], number>();
      for (const target of args[0].replay?.now.targets ?? []) {
        if (!target?.value) continue;
        const { second, parts } = target.value.knot;
        for (const { answers, rounds, stopped } of parts) {
          if (stopped !== "settled" || !answers.some(({ statement }) =>
            target.ground.staging.statements[statement]?.address.path.at(-1)?.startsWith("closes"))) continue;
          const first = found.get(answers);
          if (first === undefined) found.set(answers, second);
          else if (first < second && rounds === 0) ++counts.held;
        }
      }
      return result;
    });
    const compiler = new AutoMovieCompiler({
      observe(event, done) {
        if (event.name !== "stagingCompilation.pose") return;
        if (event.type === "reuse") ++counts.reused;
        if (event.type !== "execute") return;
        ++counts.executed;
        counts.peak = Math.max(counts.peak, ++counts.active);
        done?.(() => { --counts.active; });
      },
    });
    try {
      const person = hand(scale);
      assert.ok(person.rig.type === "rig");
      const grasp = grip.closes({ body: person.id, side: "right", on: "ball", rig: person.rig });
      const [first, ...others] = grasp.members.map((member) => ({ ...member, spread: TOUCHES }));
      const bodies = [person, ball(radius)];
      const statements = [
        AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: onPart("ball", "middle"), b: shifted(onPart("a", "rightPalm"), { y: radius }), lead: 0, lasts: null, stance: UNSTATED }),
        AutoMovieMotionClosing.close({ ...grasp, id: "grips", from: STAGE_START, members: [first!, ...others], depth: 0, arrives: 0.4, closes: 0.6, lasts: null }),
      ];
      const played = playActs({ seconds: 1.5, gravity: 0, compiler, bodies, statements });
      const prepared = { ...counts };
      assert.ok(prepared.executed > 0, JSON.stringify(prepared));
      assert.equal(prepared.active, 0);
      assert.equal(prepared.peak, 1, "a finger pose must not recursively execute another pose");
      const [pair, ...more] = played.report.pairs.filter(({ meeting }) => meeting?.path.join("/") === "grips/way/solid");
      assert.ok(pair !== undefined && more.length === 0, "the digits and the ball were not tested");
      assert.ok(pair.least !== null && pair.least.value >= 0, `a digit entered the ball: ${JSON.stringify(pair)}`);
      let reads = 0;
      const observed: Required<IPlayedActs> = { ...played, reader: {
        read: (request) => {
          ++reads;
          return played.reader.read(request);
        },
        batch: (requests) => {
          reads += requests.length;
          return played.reader.batch(requests);
        },
      } };
      const gap = readClosingGap(observed, "a", grasp.members.map(({ solid }) => solid.part), "ball");
      const open = played.second("grips/open");
      const close = played.second("grips/closed");
      const spans = [gap(0, open, 24), gap(open, close, 36), gap(close, 1.5, 36)];
      assert.equal(reads, 25 + 37 + 37);
      for (const span of spans) {
        if (span.shown.shown.least >= 0) continue;
        assert.fail(JSON.stringify({ prepared, span }));
      }
      const instants = [0, 0.1, 0.4, 0.6, 0.8, 1, 1.25, 1.5];
      const firstRead = played.reader.read({ second: 1.3, side: "right" });
      const requests = Array.from({ length: 64 }, (_, i) => ({
        second: instants[i % instants.length]!, side: i % 16 < 8 ? "right" as const : "left" as const,
      }));
      const samples = played.reader.batch(requests);
      assert.equal(samples.length, requests.length);
      for (const i of requests.keys()) {
        const at = requests.length - 1 - i;
        assert.deepEqual(samples[at], played.reader.read(requests[at]!));
      }
      assert.deepEqual(played.reader.read({ second: 1.3, side: "right" }), firstRead);
      const gaps = checkGripGap(played, "a", grasp.members.map(({ solid }) => solid.part), "ball");
      const { squared, q } = thumbGeometry(scale, radius);
      const joint = (name: string, axis = "flexion") => played.value("a", "rightThumb" + name, 1.5, axis, "left");
      const m = joint("Metacarpal");
      const a = joint("Metacarpal", "abduction");
      const p = joint("Proximal");
      for (const part of ["Proximal", "Distal"]) {
        const centre = squared(m, a, p, part === "Distal" ? joint("Distal") : undefined);
        const expected = (Math.sqrt(centre) - q) * scale / 1000;
        const actual = gaps.get("rightThumb" + part)!;
        assert.ok(Math.abs(expected - actual) <= 64 * Number.EPSILON, JSON.stringify({ part, expected, actual }));
      }
      const fingers = grasp.members.map(({ solid, by }, index) => {
        const { answers } = said(played, `grips/way/closes${index}`);
        const gap = gaps.get(solid.part);
        const joints = by.map((joint) => ({
          name: joint.of, limit: mostOf(played, joint),
          closed: played.value("a", joint.of, 1.5, joint.axis),
          before: played.value("a", joint.of, 1.5, joint.axis, "left"),
        }));
        const met = answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met");
        if (solid.part === "rightThumbProximal" && scale === 1.1) {
          // A reported obstruction must agree with the played sphere gap.
          // At the requested range end it is the next pad that enters the ball.
          for (const { outcome } of answers) {
            if (outcome.type !== "nearest") continue;
            assert.equal(outcome.remains.unit, "m");
            assert.ok(gap !== undefined && Math.abs(outcome.remains.value - gap) <= 64 * Number.EPSILON);
            assert.ok(outcome.against.some((one) => one.type === "statement" &&
              one.statement.path.join("/") === "grips/way/solid"), JSON.stringify(outcome));
            const limit = joints.find(({ name }) => name === solid.part)!.limit;
            const distal = joint("Distal");
            assert.ok(squared(m, a, limit, distal) < q * q,
              JSON.stringify({ scale, radius, m, a, p, limit, distal }));
          }
        }
        return { part: solid.part, gap, met, answers: answers.length, joints, outcomes: answers.map(({ outcome }) => outcome) };
      });
      const misses = fingers.filter(({ gap, met, answers, joints }) => {
        const reaches = gap !== undefined && (!met || gap <= TOUCHES);
        const within = joints.every(({ closed, before, limit }) =>
          closed === before && closed <= limit && (met || closed >= limit - RANGE_END));
        return !(reaches && answers > 0 && within);
      });
      // Check the cost of reading each hand even when geometry blocks a digit.
      assert.deepEqual(counts, prepared, "reading the played hand asks for no further pose");
      assert.ok(prepared.solves > 0);
      assert.equal(prepared.repeats, 0, "each identical pose request is solved at most once " + JSON.stringify(prepared));
      assert.ok(prepared.held > 0, "held closing poses share a recorded answer " + JSON.stringify({ scale, radius, prepared, fingers }));
      assert.deepEqual(misses, [], JSON.stringify({ scale, radius, misses, prepared, fingers }));
      // A one-round cold play has no repeated identical pose request after
      // Kinematics reuses held closing answers upstream; extending the horizon
      // on the same compiler proves compiler-level pose reuse directly.
      const extended = playActs({ seconds: 1.6, gravity: 0, compiler, bodies, statements });
      assert.ok(counts.reused > prepared.reused, "the compiler reuses recorded pose requests on a second compile " + JSON.stringify({ scale, radius, prepared, counts }));
      assert.equal(counts.executed, prepared.executed, "extending the horizon executes no extra pose " + JSON.stringify({ scale, radius, prepared, counts }));
      assert.equal(counts.solves, prepared.solves, "extending the horizon runs no extra pose solve " + JSON.stringify({ scale, radius, prepared, counts }));
      assert.deepEqual(extended.reader.read({ second: 1.5, side: "left" }), played.reader.read({ second: 1.5, side: "left" }));
    } finally {
      steps.mockRestore();
      bound.mockRestore();
      compiler.close();
    }
  });
});

function said({ report }: IPlayedActs, name: string): IPlayedActs["report"]["statements"][number] {
  return report.statements.find(({ statement }) => statement.path.join("/") === name) ?? assert.fail(`${name} is not in the report`);
}

/** The end of the range of an axis whose range is fixed. */
function mostOf({ motion }: IPlayedActs, { body, of, axis }: IAutoMovieCoordinateReference): number {
  const joint = motion.bodies.find(({ id }) => id === body)?.rig.rig.joints?.find(({ id }) => id === of);
  assert.ok(joint?.motion.type === "axes", `${of} has no axes`);
  const range = joint.motion.axes.find(({ id }) => id === axis)?.range;
  assert.ok(range !== undefined && range !== null,`${of} has no range`);
  return range.most;
}

function movingSphere(id: string, radius: number, x: number, speed: number): IAutoMovieStagingBody {
  return {
    ...ball(radius, id),
    start: {
      in: { type: "world" }, place: { position: { ...ORIGIN, x }, rotation: rotatedBy("y", 0) },
      velocity: { linear: { ...ORIGIN, z: speed } },
    },
  };
}

function ball(radius: number, id: string = "ball"): IAutoMovieStagingBody {
  const [origin, still, mass] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 0.145];
  const moment: number = 0.4 * mass * radius * radius;
  return {
    id,
    rig: {
      type: "rig", id, materials: [{ id: "hide", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "ball", mass: { mass, centre: origin, moments: { x: moment, y: moment, z: moment }, products: origin }, solids: [{ kind: "sphere", id: "hull", material: "hide", radius, transform: { position: origin, rotation: still } }] }],
      sites: [{ id: "middle", material: "hide", on: { type: "link", id: "ball", frame: { position: origin, rotation: still } }, surface: { type: "point" } }],
    },
  };
}
