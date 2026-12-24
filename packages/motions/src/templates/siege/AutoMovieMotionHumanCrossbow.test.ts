import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../internal/test/here";
import { movementModel } from "../../internal/test/motions/entity/playMovement";
import {
  heldPose,
  humanPerformer,
  motionSession,
} from "../../internal/test/motions/humanPerformance";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanRifle as Rifle } from "../firearm/rifle/AutoMovieMotionHumanRifle";
import { AutoMovieMotionHumanCrossbow as Crossbow } from "./AutoMovieMotionHumanCrossbow";

const location = here();
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
const SITE_TOL: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const REFINEMENT: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
type Prop = IAutoMovieMotionPerformance.IProp;

/** Metres the trigger of the crossbow fixture is drawn. */
const TRIGGER = 0.012;

/** A stock-mounted crossbow fixture with grip, trigger, foreEnd, butt, rail, stirrup, crank and sliding string. */
function crossbowProp(frame: IAutoMovieRigidTransform, held: boolean): Prop {
  const crank: IAutoMovieAffordance = {
    id: "crank",
    kind: "crank",
    extent: null,
    radius: 0.14,
    travel: 10800,
    frame: { translation: { x: -0.08, y: 0.04, z: 0.36 }, rotation: IDENTITY, scale: ONE },
  };
  const string: IAutoMovieAffordance = {
    id: "string",
    kind: "slider",
    extent: null,
    travel: 0.14,
    frame: { translation: { x: 0, y: 0.05, z: 0.7 }, rotation: IDENTITY, scale: ONE },
  };
  const sites: readonly { id: string; link: string; affordance: IAutoMovieAffordance }[] = [
    {
      id: "butt",
      link: "stock",
      affordance: {
        id: "butt",
        kind: "surface",
        direction: "normal",
        extent: null,
        frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "grip",
      link: "stock",
      affordance: {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        extent: null,
        frame: { translation: { x: 0, y: 0, z: 0.25 }, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "foreEnd",
      link: "stock",
      affordance: {
        id: "foreEnd",
        kind: "handle",
        symmetry: "round",
        extent: null,
        frame: { translation: { x: 0, y: 0, z: 0.55 }, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "rail",
      link: "stock",
      affordance: {
        id: "rail",
        kind: "surface",
        direction: "along",
        extent: null,
        frame: { translation: { x: 0, y: 0.05, z: 0.85 }, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "stirrup",
      link: "stock",
      affordance: {
        id: "stirrup",
        kind: "stirrup",
        width: 0.05,
        depth: 0.06,
        extent: null,
        frame: { translation: { x: 0, y: 0.04, z: 0.92 }, rotation: IDENTITY, scale: ONE },
      },
    },
    { id: "crank", link: "crank", affordance: crank },
    { id: "string", link: "string", affordance: string },
    {
      id: "trigger",
      link: "trigger",
      affordance: {
        id: "trigger",
        kind: "trigger",
        travel: TRIGGER,
        extent: null,
        frame: { translation: ZERO, rotation: { x: 1, y: 0, z: 0, w: 0 }, scale: ONE },
      },
    },
    {
      id: "nock",
      link: "string",
      affordance: {
        id: "nock",
        kind: "socket",
        rides: "string",
        extent: null,
        frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity("crossbow-model", [
    movementRig.bone("stock", null, ZERO, { type: "fixed" }),
    movementRig.bone("crank", "stock", { x: -0.08, y: 0.04, z: 0.36 }, movementRig.revolute({ x: 1, y: 0, z: 0 }, 0, 10800)),
    movementRig.bone("string", "stock", { x: 0, y: 0.05, z: 0.7 }, movementRig.prismatic({ x: 0, y: 0, z: -1 }, 0, 0.14)),
    movementRig.bone("trigger", "stock", { x: 0, y: -0.02, z: 0.33 }, movementRig.prismatic({ x: 0, y: 1, z: 0 }, 0, TRIGGER)),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location,
    frame,
    subject: model.declaration,
    fixed: false,
    ...(held ? { held: { subject: "a", side: "right", site: "grip" } } : {}),
  });
}

/** A crossbow bolt fixture held in the right hand by its nockGrip. */
function boltProp(): Prop {
  const sites: readonly { id: string; link: string; affordance: IAutoMovieAffordance }[] = [
    {
      id: "nock",
      link: "shaft",
      affordance: {
        id: "nock",
        kind: "socket",
        extent: null,
        frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "nockGrip",
      link: "shaft",
      affordance: {
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        extent: null,
        frame: {
          translation: { x: 0, y: 0.03, z: 0 },
          rotation: { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 },
          scale: ONE,
        },
      },
    },
    {
      id: "tip",
      link: "shaft",
      affordance: {
        id: "tip",
        kind: "surface",
        direction: "along",
        extent: null,
        frame: { translation: { x: 0, y: 0.42, z: 0 }, rotation: IDENTITY, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity("bolt-model", [
    movementRig.bone("shaft", null, ZERO, { type: "fixed" }),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "bolt",
    location,
    frame: { position: { x: -0.2, y: 0.9, z: 0.3 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: false,
    held: { subject: "a", side: "right", site: "nockGrip" },
  });
}

const REST_FRAME: IAutoMovieRigidTransform = {
  position: { x: -0.2, y: 0.9, z: 0.1 },
  rotation: IDENTITY,
};

/** Crossbow resting ahead of the loader so its nock at local z = 0.7 m lies within arm reach. */
const LOAD_FRAME: IAutoMovieRigidTransform = {
  position: { x: -0.2, y: 0.95, z: -0.35 },
  rotation: IDENTITY,
};

const UPRIGHT_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0.1, y: 0.92, z: 0.35 },
  rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
};

/** A place of the grip with the stock ahead and its top up, the rail raised by these degrees. */
function aimGoal(rise: number): IAutoMovieMotionFrameTarget {
  const about = (axis: IAutoMovieVector3, degrees: number) => AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(degrees);
  return {
    type: "world",
    transform: {
      position: { x: -0.14, y: 1.38, z: 0.25 },
      rotation: AutoMovieGeometryQuaternion.multiply(
        about({ x: 1, y: 0, z: 0 }, -rise),
        AutoMovieGeometryQuaternion.multiply(about({ x: 0, y: 1, z: 0 }, 180), about({ x: 1, y: 0, z: 0 }, -90)),
      ),
    },
  };
}

/** The place of a part of the crossbow. */
function part(reader: IAutoMoviePerformanceReader, filmSecond: number, site: string): IAutoMovieRigidTransform {
  const found = reader.prop("crossbow", { filmSecond }, site);
  if (!found.success) assert.fail(JSON.stringify(found.errors));
  return found.value;
}

/** Degrees the stock looks away from straight ahead, raised by `rise`. */
function off(reader: IAutoMoviePerformanceReader, filmSecond: number, rise: number): number {
  const butt = part(reader, filmSecond, "butt").position, rail = part(reader, filmSecond, "rail").position;
  // The line of aim is the one from the butt to the rail.
  const line = Math.atan2(rail.y - butt.y, rail.z - butt.z) * (180 / Math.PI);
  return Math.abs(line - rise);
}

function prepare(id: string, plays: readonly IAutoMovieMotionHumanPlay[], props: readonly Prop[]): IAutoMoviePerformanceReader {
  const result = motionSession().motion.author.prepare({
    type: "performance",
    id,
    location,
    props,
    performers: [humanPerformer(location, "a", [heldPose("stand", 0.3), ...plays])],
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(reader: IAutoMoviePerformanceReader, actionName: string, eventName: string): number {
  const action = reader.actions.find((row) => row.action === actionName);
  assert.ok(action, `missing action ${actionName}`);
  const found = action.events.find((event) => event.name === eventName);
  assert.ok(found, `missing event ${actionName}.${eventName}`);
  return found.filmSecond;
}

describe("AutoMovieMotionHumanCrossbow", () => {
  test("spanStirrup plants the foot in the stirrup while drawing the string", () => {
    const reader = prepare(
      "crossbow-span-stirrup",
      [Crossbow.spanStirrup({
        crossbow: "crossbow",
        travel: 0.1397,
        lean: 18,
        approach: 0.5,
        draw: 0.9,
        release: 0.5,
      })],
      [crossbowProp(UPRIGHT_FRAME, false)],
    );
    const draw = cue(reader, "spanStirrup", "draw");
    const spanned = cue(reader, "spanStirrup", "spanned");
    assert.ok(draw < spanned);
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "leftFoot" &&
        contact.support.kind === "prop" && contact.support.subject === "crossbow" &&
        contact.start <= draw && contact.end >= spanned,
      ),
    );
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" &&
        contact.support.kind === "prop" && contact.support.subject === "crossbow" &&
        contact.start <= spanned && contact.end >= spanned,
      ),
    );
    const startNock = reader.prop("crossbow", { filmSecond: reader.interval.start }, "nock");
    const endNock = reader.prop("crossbow", { filmSecond: spanned }, "nock");
    if (!startNock.success) assert.fail(JSON.stringify(startNock.errors));
    if (!endNock.success) assert.fail(JSON.stringify(endNock.errors));
    assert.ok(AutoMovieGeometryVector3.distance(startNock.value.position, endNock.value.position) >= 0.1397 - SITE_TOL);
  });

  test("spanStirrup bends the knees and draws with both hands only when it is told to", () => {
    const span = { crossbow: "crossbow", hand: "right", travel: 0.1397, lean: 45, approach: 0.5, draw: 0.9, release: 0.5 } as const;
    const parts = (play: IAutoMovieMotionHumanPlay) => (play.binding?.groups?.action ?? []).map(({ type }) => type);
    const alone = parts(Crossbow.spanStirrup(span));
    assert.ok(!alone.includes("trunkCrouch") && !alone.includes("reachArm"));
    const low = Crossbow.spanStirrup({ ...span, knees: 60, both: true });
    assert.ok(parts(low).includes("trunkCrouch"));
    for (const [hand, beside] of [["right", 1], ["left", -1]] as const) {
      const second = (Crossbow.spanStirrup({ ...span, hand, both: true }).binding?.groups?.action ?? [])
        .find((part) => part.type === "reachArm");
      assert.ok(second?.type === "reachArm");
      assert.equal(second.props.side, hand === "right" ? "left" : "right");
      const stage = second.props.stages[0]!;
      assert.ok(stage.type === "goal" && stage.goal.target.type === "proportional");
      assert.deepEqual(stage.goal.target.z, { shares: { handBreadth: beside } });
    }
  });

  test("spanCranequin winds the crank and optionally braces the explicit foreEnd site", () => {
    const reader = prepare(
      "crossbow-span-cranequin",
      [Crossbow.spanCranequin({
        crossbow: "crossbow",
        angle: 360,
        approach: 0.5,
        wind: 0.7,
        release: 0.4,
        steady: true,
      })],
      [crossbowProp(REST_FRAME, false)],
    );
    const wind = cue(reader, "spanCranequin", "wind");
    const spanned = cue(reader, "spanCranequin", "spanned");
    assert.ok(wind < spanned);
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" &&
        contact.support.kind === "prop" && contact.support.subject === "crossbow" &&
        contact.start <= wind && contact.end >= spanned,
      ),
    );
    const pose = reader.propPose("crossbow", { filmSecond: spanned });
    if (!pose.success) assert.fail(JSON.stringify(pose.errors));
    assert.ok((pose.value.travels.crank ?? 0) >= 360 - REFINEMENT);
  });

  test("loadBolt seats the bolt nock on the crossbow nock and releases the hand", () => {
    const reader = prepare(
      "crossbow-load-bolt",
      [Crossbow.loadBolt({
        crossbow: "crossbow",
        bolt: "bolt",
        hand: "right",
        carry: 0.45,
        releaseSeconds: 0.16,
        release: 0.35,
        setback: 0.04,
        retreat: 0.04,
      })],
      [{ ...crossbowProp(LOAD_FRAME, false), fixed: true }, boltProp()],
    );
    const placed = cue(reader, "loadBolt", "placed");
    const release = cue(reader, "loadBolt", "release");
    assert.ok(placed < release);
    const boltNock = reader.prop("bolt", { filmSecond: reader.interval.end }, "nock");
    const bowNock = reader.prop("crossbow", { filmSecond: reader.interval.end }, "nock");
    if (!boltNock.success) assert.fail(JSON.stringify(boltNock.errors));
    if (!bowNock.success) assert.fail(JSON.stringify(bowNock.errors));
    assert.ok(AutoMovieGeometryVector3.distance(boltNock.value.position, bowNock.value.position) <= SITE_TOL);
    assert.ok(
      !reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "bolt" &&
        contact.end >= reader.interval.end,
      ),
    );
  });

  test("loadBolt refuses through IAutoMovieResult when the carry and withdrawal have no timing evidence", () => {
    const result = motionSession().motion.author.prepare({
      type: "performance",
      id: "crossbow-load-bolt-no-timing",
      location,
      props: [crossbowProp(REST_FRAME, false), boltProp()],
      performers: [humanPerformer(location, "a", [
        heldPose("stand", 0.3),
        Crossbow.loadBolt({
          crossbow: "crossbow", bolt: "bolt", hand: "right", releaseSeconds: 0.16, setback: 0.04, retreat: 0.04,
        }),
      ])],
    });
    assert.equal(result.success, false);
    assert.ok(
      result.errors.some((finding) => "producer" in finding && finding.producer === "motion.phase"),
      JSON.stringify(result.errors),
    );
  });

  test("aim with a support sets the butt in the shoulder and both hands under the stock", () => {
    const mark = { type: "world", transform: { position: { x: -0.17, y: 1.4, z: 100 }, rotation: IDENTITY } } as const;
    const reader = prepare("crossbow-shouldered", [Crossbow.aim({
      crossbow: "crossbow", goal: Rifle.shouldered("right", mark, Rifle.SHOULDERS.aim), at: "butt", support: "foreEnd",
      raise: 0.6, hold: 0.4,
    })], [crossbowProp(REST_FRAME, true)]);
    const aimed = cue(reader, "aim", "aimed");
    for (const hand of ["leftHand", "rightHand"])
      assert.ok(reader.contacts.some((contact) =>
        contact.part === hand && contact.support.kind === "prop" && contact.support.subject === "crossbow" &&
        contact.start <= aimed && contact.end >= aimed), hand);
    // The goal is for the butt: in the shoulder it lies closer to the body than the grip would.
    assert.ok(part(reader, aimed, "grip").position.z - part(reader, aimed, "butt").position.z > 0.2);
  });

  test("shoot moves the string home and the trigger only when the crossbow has them", () => {
    const goal = aimGoal(0);
    const shot = { crossbow: "crossbow", hand: "right", goal, recoil: goal, press: 0.12, rise: 0.08, recover: 0.25 } as const;
    const parts = (play: IAutoMovieMotionHumanPlay) => (play.binding?.groups?.action ?? []).map(({ type }) => type);
    assert.ok(parts(Crossbow.shoot(shot)).includes("drive"));
    assert.ok(parts(Crossbow.shoot(shot)).includes("handDriveHeld"));
    const bare = parts(Crossbow.shoot({ ...shot, string: null, trigger: null }));
    assert.ok(!bare.includes("drive") && !bare.includes("handDriveHeld"));
  });

  test("aim and shoot keep the trigger hand on the stock through recoil", () => {
    const goal = aimGoal(0);
    const recoil = aimGoal(6);
    const reader = prepare(
      "crossbow-shoot",
      [
        Crossbow.aim({ crossbow: "crossbow", goal, raise: 0.6, hold: 0.4 }),
        Crossbow.shoot({ crossbow: "crossbow", goal, recoil, press: 0.12, rise: 0.08, recover: 0.25 }),
      ],
      [{ ...crossbowProp(REST_FRAME, true), travels: { string: 0.1397 } }],
    );
    const aimed = cue(reader, "aim", "aimed");
    const brk = cue(reader, "shoot", "break");
    const risen = cue(reader, "shoot", "risen");
    assert.ok(aimed < brk && brk < risen);
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "crossbow" &&
        contact.start <= risen && contact.end >= risen,
      ),
    );
    // The stock keeps to the mark until the trigger is drawn, kicks up and comes back.
    const level = off(reader, brk, 0);
    assert.ok(off(reader, aimed, 0) <= 1 && level <= 1);
    assert.ok(off(reader, risen, 6) <= 1);
    const drawn = (filmSecond: number, link: string): number => {
      const pose = reader.propPose("crossbow", { filmSecond });
      if (!pose.success) assert.fail(JSON.stringify(pose.errors));
      return pose.value.travels[link] ?? 0;
    };
    assert.ok(Math.abs(drawn(brk, "trigger") - TRIGGER) <= REFINEMENT);
    assert.ok(Math.abs(drawn(brk, "string") - 0.1397) <= REFINEMENT);
    assert.ok(Math.abs(drawn(risen, "string")) <= REFINEMENT);
  });
});
