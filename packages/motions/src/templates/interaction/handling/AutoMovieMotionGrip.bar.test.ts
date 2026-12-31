import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieStagingBody } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { grip } from "../../../internal/handling/grip";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { leaning } from "../../../internal/statement/leaning";
import { onPart } from "../../../internal/statement/onPart";
import { closurePath } from "../../../internal/test/closurePath";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { TOUCHES, gripHand } from "../../../internal/test/staging/gripHand";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { stageWork } from "../../../internal/test/staging/stageWork";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { barShape } from "../../../executable/cases/staged/barShape";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import { AutoMovieMotionGrip } from "./AutoMovieMotionGrip";

/** Bar radii from 5 to 30 mm. */
const RADII = [0.005, 0.01, 0.015, 0.02, 0.025, 0.03] as const;

const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
const HAND = { body: "a", side: "right" } as const;

/** Each joint coordinate that a shape of this hand states. */
const JOINTS = grip.bends(HAND, FINGERS.gripped).map(({ coordinate }) => coordinate);

/** A rod of 0.2 m whose length runs along the `+X` of its only site. */
function barOf(radius: number): IAutoMovieStagingBody {
  const origin = { x: 0, y: 0, z: 0 };
  const [mass, half] = [0.1, 0.1];
  const across = (mass * (3 * radius * radius + 4 * half * half)) / 12;
  return {
    id: "bar",
    rig: {
      type: "rig", id: "bar", materials: [{ id: "steel", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "bar",
        mass: { mass, centre: origin, moments: { x: (mass * radius * radius) / 2, y: across, z: across }, products: origin },
        solids: [{ kind: "cylinder", id: "rod", material: "steel", radius, halfLength: half, transform: { position: origin, rotation: rotatedBy("z", 90) } }],
      }],
      sites: [{ id: "middle", material: "steel", on: { type: "link", id: "bar", frame: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, surface: { type: "point" } }],
    },
  };
}

/** The axis of a bar that lies on the palm, so far toward the fingers from its site, oblique as `grip.bar` lays it. */
const axisAt = (radius: number, ahead: number): IAutoMovieFrameReference =>
  AutoMovieMotionFrame.facing(AutoMovieMotionFrame.beside(onPart("a", "rightPalm"), { y: radius, z: ahead }, leaning({ yaw: 20 })));

interface IGripped {
  readonly scale: number;
  readonly radius: number;
  readonly compiler: AutoMovieCompiler;
  /** Where the hand has the bar. Absent, where `grip.bar` lays it. */
  readonly axis?: IAutoMovieFrameReference;
  readonly spread?: number;
  /** A stated shape instead of a closing on the bar. */
  readonly closed?: grip.Shape;
  readonly digits?: AutoMovieMotionGrip.ICloses["digits"];
  readonly seconds?: number;
}

/** A fixed wrist with five digits that has a rod in its palm and closes on it. */
function compileBar({ scale, radius, compiler, axis, spread = TOUCHES, closed, digits = DIGITS, seconds = 1.5 }: IGripped) {
  const person = gripHand(scale, true);
  const bar = barOf(radius);
  const join = grip.bar({ ...HAND, on: onPart("bar", "middle"), radius });
  const grasp = AutoMovieMotionGrip.closes({
    ...AutoMovieMotionGrip.CUPPED, ...HAND, on: "bar", digits, opposes: true, depth: 0, spread, parts: null,
    ...(closed === undefined ? {} : { closed }),
  });
  const drawn = drawActs({
    seconds, gravity: 0, compiler, bodies: [person, bar],
    statements: [
      AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: join.a, b: axis ?? join.b, lead: 0, lasts: null, stance: UNSTATED }),
      AutoMovieMotionClosing.close({ ...grasp, id: "grips", from: STAGE_START, arrives: 0.4, closes: 0.6, lasts: null }),
    ],
  });
  return { person, bar, grasp, ...drawn };
}

/** A compiler session that counts what each pass of the compilation is asked to do. */
function counted() {
  const counts = new Map<string, number>();
  const compiler = new AutoMovieCompiler({
    observe(event, done) {
      if (!event.name.startsWith("stagingCompilation.")) return;
      const key = `${event.type} ${event.name}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      done?.(() => {});
    },
  });
  return {
    compiler,
    totals: () => Object.fromEntries(counts),
    /** Poses solved, in a record or as a service. */
    poses: () => (counts.get("execute stagingCompilation.pose") ?? 0) + (counts.get("service stagingCompilation.pose") ?? 0),
  };
}

const framesOf = ({ position: p, rotation: q }: ReturnType<IPlayedActs["frame"]>): Float64Array =>
  Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w);

function solidsOf(body: IAutoMovieStagingBody, link: string) {
  assert.ok(body.rig.type === "rig");
  return (body.rig.links.find(({ id }) => id === link) ?? assert.fail(`no link ${link}`)).solids;
}

const coreOf = (solid: ReturnType<typeof solidsOf>[number]) => {
  assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain");
  return AutoMovieGeometrySeparationOperations.prepareSeparationCore(solid);
};

/** Metres between the rod and the nearest solid of a link, whose frame stands at `at` among `frames`. */
function gapOf(person: IAutoMovieStagingBody, link: string, frames: Float64Array, at: number, rod: ReturnType<typeof coreOf>, rodFrames: Float64Array): number {
  const out = AutoMovieGeometrySeparationOperations.createSeparation();
  return Math.min(...solidsOf(person, link).map((solid) => {
    const core = coreOf(solid);
    const work = AutoMovieGeometrySeparationOperations.createSeparationWorkspace([core, rod]);
    assert.ok(AutoMovieGeometrySeparationOperations.separateCores(core, frames, at, rod, rodFrames, 0, Infinity, work, out));
    return out.distance;
  }));
}

/**
 * The clearance of the rod from the palm, read once from the two solids and once from the plane of the palm site, which
 * is their common face. Every candidate axis lies one radius above it, and none may put the rod into the palm.
 */
function palmClearance({ person, bar, played }: ReturnType<typeof compileBar>, scale: number, radius: number) {
  const rod = coreOf(solidsOf(bar, "bar")[0]!);
  const barFrame = played.frame("bar", "bar", 1.5);
  const palm = played.frame("a", "rightPalm", 1.5);
  const axisOfPalm = (axis: { x: number; y: number; z: number }) => AutoMovieGeometryQuaternion.rotateVector(palm.rotation, axis);
  const from = AutoMovieGeometryVector3.subtract(barFrame.position, palm.position);
  // Metres of the rod's surface above the face, and of its middle toward the fingers from the palm site.
  const height = AutoMovieGeometryVector3.dot(from, axisOfPalm({ x: 0, y: 1, z: 0 })) - radius;
  const ahead = AutoMovieGeometryVector3.dot(from, axisOfPalm({ x: 0, y: 0, z: 1 }));
  const gap = gapOf(person, "rightHand", framesOf(played.frame("a", "rightHand", 1.5)), 0, rod, framesOf(barFrame));
  // The face reaches from the wrist, 0.07 m behind the palm site, to the knuckles, 0.03 m ahead of it.
  const over = ahead >= -0.07 * scale && ahead <= 0.03 * scale;
  assertNear(height, 0, "the rod lies on the palm face", 0.001);
  assert.ok(gap >= -0.001, `the rod is ${gap} inside the palm`);
  if (over) assert.ok(gap <= 0.001, `the rod is ${gap} off the palm that it lies on`);
  return { height, ahead, gap, over };
}

/**
 * Read a solved grip against geometry alone, and tell what was measured. Nothing here asks which
 * axis holds better or whether one share a digit would do.
 */
function measure({ person, bar, grasp, played, errors, warnings }: ReturnType<typeof compileBar>, radius: number) {
  assert.ok(person.rig.type === "rig");
  const rod = coreOf(solidsOf(bar, "bar")[0]!);
  const barFrame = played.frame("bar", "bar", 1.5);
  const rodFrames = framesOf(barFrame);

  // What the solve says it met, geometry has to find met. A digit inside the rod is told.
  const members = grasp.members.map(({ solid }, index) => {
    const said = played.report.statements.find(({ statement }) => statement.path.join("/") === `grips/way/closes${index}`)
      ?? assert.fail(`closes${index} is not in the report`);
    const met = said.answers.length > 0 && said.answers.every(({ outcome }) => outcome.type === "met");
    const gap = gapOf(person, solid.part, framesOf(played.frame("a", solid.part, 1.5)), 0, rod, rodFrames);
    if (met) assert.ok(Math.abs(gap) <= TOUCHES + 1e-9, `${solid.part} is said to touch and is ${gap} off`);
    else if (gap < -TOUCHES) assert.ok(errors.length + warnings.length > 0, `${solid.part} is ${gap} inside without a finding`);
    return { part: solid.part, met, gap };
  });
  for (const { of, axis } of JOINTS) {
    const motion = person.rig.joints?.find(({ id }) => id === of)?.motion;
    assert.ok(motion?.type === "axes", `${of} has no axes`);
    const range = motion.axes.find(({ id }) => id === axis)?.range;
    assert.ok(range !== undefined && range !== null, `${of} ${axis} has no range`);
    const value = played.value("a", of, 1.5, axis);
    assert.ok(value >= range.least - 0.5 && value <= range.most + 0.5, `${of} ${axis} is ${value}`);
  }

  // Thumb opposition: the cosine between the directions from the axis of the rod to the thumb pad and to each finger pad.
  const along = AutoMovieGeometryQuaternion.rotateVector(barFrame.rotation, { x: 1, y: 0, z: 0 });
  const radial = (link: string) => {
    const solid = solidsOf(person, link)[0]!;
    assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain");
    const pad = AutoMovieGeometryRigidTransform.prepareCompose(played.frame("a", link, 1.5))(solid.transform).position;
    const from = AutoMovieGeometryVector3.subtract(pad, barFrame.position);
    const run = AutoMovieGeometryVector3.dot(from, along);
    const across = AutoMovieGeometryVector3.subtract(from, { x: along.x * run, y: along.y * run, z: along.z * run });
    const length = Math.sqrt(AutoMovieGeometryVector3.dot(across, across));
    return { x: across.x / length, y: across.y / length, z: across.z / length };
  };
  const thumb = radial("rightThumbDistal");
  const opposition = DIGITS.slice(1).map((digit) => AutoMovieGeometryVector3.dot(thumb, radial(`right${digit}Distal`)));

  // One share a digit, with the rod where the full solve has it.
  const { value: rig } = AutoMovieKinematicsRigAdmission.admit({ rig: person.rig });
  assert.ok(rig !== null);
  const root = played.frame("a", null, 1.5);
  const swept = new Map<number, Float64Array>();
  const posed = (share: number): Float64Array => {
    let frames = swept.get(share);
    if (frames !== undefined) return frames;
    const bends = new Map(grip.bends(HAND, closurePath.at(share, barShape(radius))).map(({ coordinate: { of, axis }, value }) => [`${of} ${axis}`, value as number]));
    const result = AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {},
      pose: { body: 0, root, values: Float64Array.from(rig.coordinates, ({ of, axis, rest }) => bends.get(`${of} ${axis}`) ?? rest), velocity: null, rates: null },
    });
    assert.ok(result.success);
    swept.set(share, frames = result.value.frames);
    return frames;
  };
  const shares = DIGITS.map((digit) => {
    const links = (digit === "Thumb" ? ["Proximal", "Distal"] : ["Intermediate", "Distal"]).map((part) => `right${digit}${part}`);
    const gap = (share: number): number => Math.min(...links.map((link) =>
      gapOf(person, link, posed(share), 7 * rig.links.findIndex(({ id }) => id === link), rod, rodFrames)));
    const first = closurePath.firstContact(gap);
    const stated = grip.bends(HAND, closurePath.at(first.root ?? 1, barShape(radius))).filter(({ coordinate }) => coordinate.of.startsWith(`right${digit}`));
    // Degrees by which the joints at the first contact of one share differ from those of the full solve.
    const apart = stated.map(({ coordinate: { of, axis }, value }) => (value as number) - played.value("a", of, 1.5, axis!));
    return { digit, ...first, apart };
  });
  return { members, opposition, shares, findings: [errors.length, warnings.length] };
}

describe("A hand that closes on a bar in its palm", (): void => {
  test.each(([0.9, 1.1] as const).flatMap((scale) => RADII.map((radius) => [scale, radius] as const)))(
    "of scale %s on a bar of %d m solves every candidate axis, and what it says it met is met",
    (scale, radius): void => {
      const session = counted();
      try {
        const declared = compileBar({ scale, radius, compiler: session.compiler });
        const palm = declared.played.frame("a", "rightPalm", 0);
        const knuckle = AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.subtract(declared.played.frame("a", "rightMiddleProximal", 0).position, palm.position),
          AutoMovieGeometryQuaternion.rotateVector(palm.rotation, { x: 0, y: 0, z: 1 }),
        );
        stageWork.current()?.mark("measured", { scale, radius, axis: "declared", palm: palmClearance(declared, scale, radius), ...measure(declared, radius), work: session.totals() });
        for (const [axis, ahead] of [["centred", 0], ["behind5", knuckle - 0.005], ["behind10", knuckle - 0.01]] as const) {
          const solved = compileBar({ scale, radius, compiler: session.compiler, axis: axisAt(radius, ahead) });
          stageWork.current()?.mark("measured", { scale, radius, axis, palm: palmClearance(solved, scale, radius), ...measure(solved, radius), work: session.totals() });
        }
      } finally {
        session.compiler.close();
      }
    },
  );

  test("keeps a solved grip only while its tolerance, its bearing link and its rod stay, and solves less for a stated shape", (): void => {
    // The little finger stays open, so that it can bear the rod while the others close.
    const base = { scale: 1, radius: 0.01, digits: ["Thumb", "Index", "Middle", "Ring"] } as const;
    const session = counted();
    const alone = <Result>(run: (own: ReturnType<typeof counted>) => Result): Result => {
      const own = counted();
      try {
        return run(own);
      } finally {
        own.compiler.close();
      }
    };
    try {
      compileBar({ ...base, compiler: session.compiler });
      const first = session.poses();
      assert.ok(first > 0);
      compileBar({ ...base, compiler: session.compiler, seconds: 1.6 });
      assert.equal(session.poses(), first, "a longer hold solves no pose again");

      const onFinger = AutoMovieMotionFrame.facing(AutoMovieMotionFrame.beside(onPart("a", "rightLittleProximal"), { y: 0.02, z: -0.02 }, leaning({ yaw: 20 })));
      for (const [name, change, solves] of [
        ["tolerance", { spread: 10 * TOUCHES }, true],
        ["bearing link", { axis: onFinger }, false],
        ["rod", { radius: 0.015 }, true],
      ] as const) {
        const before = session.poses();
        const kept = compileBar({ ...base, ...change, compiler: session.compiler });
        if (solves) assert.ok(session.poses() > before, `another ${name} kept every solve`);
        // Whatever was kept, the session has to give what a session that keeps nothing gives.
        const fresh = alone(({ compiler }) => compileBar({ ...base, ...change, compiler }));
        for (const { of, axis } of JOINTS)
          assertNear(kept.played.value("a", of, 1.5, axis!), fresh.played.value("a", of, 1.5, axis!), `${name} ${of} ${axis}`, 0.5);
        const [held, solved] = [kept, fresh].map(({ played }) => played.frame("bar", "bar", 1.5).position);
        assertNear(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(held!, solved!)), 0, `${name} rod`, 0.001);
      }

      // A stated shape assigns its angles and prepares no contact target. The closing is its control.
      const stated = alone((own) => {
        compileBar({ ...base, closed: "gripped", compiler: own.compiler });
        return own.poses();
      });
      assert.ok(stated < first, `${stated} poses for a stated shape, ${first} for a closing`);
      stageWork.current()?.mark("measured", { closing: first, stated, work: session.totals() });
    } finally {
      session.compiler.close();
    }
  });
});
