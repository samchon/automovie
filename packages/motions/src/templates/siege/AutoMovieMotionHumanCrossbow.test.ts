import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { movementModel } from "../../internal/test/motions/entity/playMovement";
import {
  heldPose,
  humanPerformer,
  motionSession,
} from "../../internal/test/motions/humanPerformance";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCrossbow as Crossbow } from "./AutoMovieMotionHumanCrossbow";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts",
  line: 30,
  column: 7,
};
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
const SITE_TOL: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const REFINEMENT: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
type Prop = IAutoMovieMotionPerformance.IProp;

/** A stock-mounted crossbow fixture with grip, foreEnd, butt, rail, stirrup, crank and sliding string. */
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

function aimGoal(pitchDegrees: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x: -0.14, y: 1.38, z: 0.25 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitchDegrees),
    },
  };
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
    assert.ok(AutoMovieGeometryVector3.distance(startNock.value.position, endNock.value.position) >= REFINEMENT);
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

  test("aim and shoot keep the trigger hand on the stock through recoil", () => {
    const goal = aimGoal(0);
    const recoil = aimGoal(-6);
    const reader = prepare(
      "crossbow-shoot",
      [
        Crossbow.aim({ crossbow: "crossbow", goal, raise: 0.6, hold: 0.4 }),
        Crossbow.shoot({ crossbow: "crossbow", goal, recoil, press: 0.12, rise: 0.08, recover: 0.25 }),
      ],
      [crossbowProp(REST_FRAME, true)],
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
  });
});
