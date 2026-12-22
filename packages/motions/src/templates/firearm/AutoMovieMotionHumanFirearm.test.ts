import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { movementModel } from "../../internal/test/motions/entity/playMovement";
import {
  humanPerformer,
  motionSession,
} from "../../internal/test/motions/humanPerformance";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFirearm as Firearm } from "./AutoMovieMotionHumanFirearm";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts",
  line: 25,
  column: 7,
};
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
const SITE_TOL: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
type Prop = IAutoMovieMotionPerformance.IProp;

/** Pistol grip orientation: gripRight +X (fingers) along barrel +Z, +Y (palm) inward +X, +Z (thumb) up +Y. */
const GRIP_FORWARD = { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } as const;

/** A stage pistol with grip, rear sight, front sight and muzzle sites. */
function pistolProp(held: boolean): Prop {
  const forward = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  const sites: readonly { id: string; link: string; affordance: IAutoMovieAffordance }[] = [
    {
      id: "grip",
      link: "frame",
      affordance: {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        extent: null,
        frame: { translation: ZERO, rotation: GRIP_FORWARD, scale: ONE },
      },
    },
    {
      id: "sight",
      link: "frame",
      affordance: {
        id: "sight",
        kind: "surface",
        direction: "normal",
        extent: null,
        frame: { translation: { x: 0, y: 0.13, z: 0.02 }, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "frontSight",
      link: "frame",
      affordance: {
        id: "frontSight",
        kind: "surface",
        direction: "normal",
        extent: null,
        frame: { translation: { x: 0, y: 0.13, z: 0.18 }, rotation: IDENTITY, scale: ONE },
      },
    },
    {
      id: "muzzle",
      link: "frame",
      affordance: {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        extent: null,
        frame: { translation: { x: 0, y: 0.11, z: 0.2 }, rotation: forward, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity("pistol-model", [
    movementRig.bone("frame", null, ZERO, { type: "fixed" }),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "gun",
    location,
    frame: { position: { x: -0.2, y: 0.95, z: 0.2 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: false,
    ...(held ? { held: { subject: "a", side: "right", site: "grip" } } : {}),
  });
}

/** A projectile prop staged at the pistol's muzzle. */
function roundProp(): Prop {
  const model = movementModel(movementRig.entity("round-model", [
    movementRig.bone("round", null, ZERO, { type: "fixed" }),
  ]));
  return AutoMovieMotionHumanObject.prop({
    id: "round",
    location,
    frame: { position: { x: -0.2, y: 1.06, z: 0.4 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: false,
  });
}

/** Aim orientation whose +Y follows world +Z (forward) and +Z follows world +Y (up). */
const AIM_FORWARD = AutoMovieGeometryQuaternion.multiply(
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
);

function sightTarget(y: number, pitchDegrees = 0): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x: -0.16, y, z: 0.45 },
      rotation: AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitchDegrees),
        AIM_FORWARD,
      ),
    },
  };
}

function prepare(id: string, plays: readonly IAutoMovieMotionHumanPlay[], props: readonly Prop[] = []): IAutoMoviePerformanceReader {
  const result = motionSession().motion.author.prepare({
    type: "performance",
    id,
    location,
    props,
    performers: [humanPerformer(location, "a", plays)],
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

describe("AutoMovieMotionHumanFirearm", () => {
  const DRAW_CARRY: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: -0.2, y: 1.12, z: 0.32 }, rotation: GRIP_FORWARD },
  };

  test("draw takes the pistol grip and lifts it 15 cm clear", () => {
    const reader = prepare(
      "firearm-draw",
      [Firearm.draw({
        prop: "gun",
        hand: "right",
        lift: 0.15,
        reach: 0.35,
        gripClosed: 0.12,
        liftOff: 0.25,
        lifted: 0.25,
        carry: DRAW_CARRY,
      })],
      [pistolProp(false)],
    );
    const start = reader.prop("gun", { filmSecond: reader.interval.start }, "grip");
    const end = reader.prop("gun", { filmSecond: reader.interval.end }, "grip");
    if (!start.success) assert.fail(JSON.stringify(start.errors));
    if (!end.success) assert.fail(JSON.stringify(end.errors));
    assert.ok(end.value.position.y - start.value.position.y >= 0.15 - SITE_TOL);
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.end >= reader.interval.end,
      ),
    );
  });

  test("holster seats the pistol on the hip and releases the grip", () => {
    const reader = prepare(
      "firearm-holster",
      [Firearm.holster({
        prop: "gun",
        hand: "right",
        carry: 0.4,
        releaseSeconds: 0.16,
        release: 0.35,
        setback: 0.05,
        retreat: 0.05,
        on: {
          bone: "hips",
          offset: { position: { x: -0.2, y: 0, z: 0 }, rotation: IDENTITY },
        },
      })],
      [pistolProp(true)],
    );
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.start <= reader.interval.start && contact.end < reader.interval.end,
      ),
    );
    assert.ok(reader.custody.some((entry) => entry.prop === "gun" && entry.bone === "hips"));
  });

  test("draw refuses through IAutoMovieResult when its travel has no timing evidence", () => {
    const result = motionSession().motion.author.prepare({
      type: "performance",
      id: "firearm-draw-no-timing",
      location,
      props: [pistolProp(false)],
      performers: [humanPerformer(location, "a", [Firearm.draw({ prop: "gun", hand: "right", lift: 0.15 })])],
    });
    assert.equal(result.success, false);
    assert.ok(
      result.errors.some((finding) => "producer" in finding && finding.producer === "motion.phase"),
      JSON.stringify(result.errors),
    );
  });

  test("holster takes its carry from the measured way to the hip when it states none", () => {
    const reader = prepare(
      "firearm-holster-measured",
      [Firearm.holster({
        prop: "gun",
        hand: "right",
        releaseSeconds: 0.16,
        setback: 0.05,
        retreat: 0.05,
        on: { bone: "hips", offset: { position: { x: -0.2, y: 0, z: 0 }, rotation: IDENTITY } },
      })],
      [pistolProp(true)],
    );
    assert.ok(reader.custody.some((entry) => entry.prop === "gun" && entry.bone === "hips"));
  });

  test("present holds the front sight on authored aim and ready frames", () => {
    for (const [label, goal] of [
      ["aim", sightTarget(1.48, 0)],
      ["highReady", sightTarget(1.36, -15)],
      ["lowReady", sightTarget(1.22, 25)],
    ] as const) {
      const reader = prepare(
        `firearm-present-${label}`,
        [Firearm.present({ gun: "gun", goal, raise: 0.6, hold: 0.6 })],
        [pistolProp(true)],
      );
      const presented = cue(reader, "present", "presented");
      assert.equal(reader.actions[0]!.decisive, presented);
      assert.ok(presented < reader.interval.end);
      assert.ok(
        reader.contacts.some((contact) =>
          contact.part === "rightHand" && contact.kind === "grip" &&
          contact.support.kind === "prop" && contact.support.subject === "gun" &&
          contact.start <= presented && contact.end >= reader.interval.end,
        ),
      );
    }
  });

  test("fire breaks before launch and recoil and retains the shooting grip", () => {
    const goal = sightTarget(1.48, 0);
    const recoil = sightTarget(1.52, -10);
    const reader = prepare(
      "firearm-fire",
      [Firearm.fire({
        gun: "gun",
        goal,
        recoil,
        press: 0.1,
        rise: 0.07,
        recover: 0.25,
        shot: { prop: "round", speed: 365.2, lock: 0.01 },
      })],
      [pistolProp(true), roundProp()],
    );
    const brk = cue(reader, "fire", "break");
    const launch = cue(reader, "fire", "launch");
    const risen = cue(reader, "fire", "risen");
    assert.equal(reader.actions[0]!.decisive, brk);
    assert.ok(brk < launch && launch < risen && risen < reader.interval.end);
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.start <= risen && contact.end >= reader.interval.end,
      ),
    );
  });

  test("surrender keeps both palms behind the head through the hold", () => {
    const reader = prepare("firearm-surrender", [Firearm.surrender({ raise: 0.6, hold: 1.2 })]);
    const surrendered = cue(reader, "surrender", "surrendered");
    assert.equal(reader.actions[0]!.decisive, surrendered);
    assert.ok(surrendered < reader.interval.end);
    for (const part of ["leftHand", "rightHand"] as const)
      assert.ok(
        reader.contacts.some((contact) =>
          contact.part === part && contact.start <= surrendered && contact.end >= reader.interval.end,
        ),
      );
  });
});
