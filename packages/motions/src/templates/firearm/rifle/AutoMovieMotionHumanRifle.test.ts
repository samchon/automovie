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
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import {
  heldPose,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanRifle as Rifle } from "./AutoMovieMotionHumanRifle";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts",
  line: 30,
  column: 7,
};
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
const SITE_TOL: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
type Prop = IAutoMovieMotionPerformance.IProp;

/** Trigger grip orientation: gripRight +X (fingers) along bore +Z, +Y (palm) inward +X, +Z (thumb) up +Y. */
const GRIP_FORWARD = { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } as const;

/** Support-hand fore-end orientation: gripLeft -X (fingers) along bore +Z, +Y (palm) up +Y, +Z (thumb) outward +X. */
const FORE_END_LEFT = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } as const;

/** A percussion rifle fixture with butt, grip, foreEnd, custom forward grip and muzzle sites. */
function rifleProp(id: string, holder: string, x: number): Prop {
  const forward = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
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
        frame: { translation: { x: 0, y: 0, z: 0.28 }, rotation: GRIP_FORWARD, scale: ONE },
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
        frame: { translation: { x: 0, y: 0, z: 0.44 }, rotation: FORE_END_LEFT, scale: ONE },
      },
    },
    {
      id: "forwardBand",
      link: "stock",
      affordance: {
        id: "forwardBand",
        kind: "handle",
        symmetry: "round",
        extent: null,
        frame: { translation: { x: 0, y: 0, z: 0.54 }, rotation: FORE_END_LEFT, scale: ONE },
      },
    },
    {
      id: "muzzle",
      link: "stock",
      affordance: {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        extent: null,
        frame: { translation: { x: 0, y: 0.04, z: 1.2 }, rotation: forward, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity(`${id}-model`, [
    movementRig.bone("stock", null, ZERO, { type: "fixed" }),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id,
    location,
    frame: { position: { x: x - 0.18, y: 1.15, z: 0.25 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: false,
    held: { subject: holder, side: "right", site: "grip" },
  });
}

/** Aim orientation whose +Y follows world +Z (bore forward) and +Z follows world +Y (up). */
const BORE_FORWARD = AutoMovieGeometryQuaternion.multiply(
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
);

function buttGoal(y: number, pitchDegrees = 0, x = 0): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x: x - 0.14, y, z: 0.02 },
      rotation: AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitchDegrees),
        BORE_FORWARD,
      ),
    },
  };
}

const READY_GOAL: IAutoMovieMotionFrameTarget = buttGoal(1.22, -25);
const AIM_GOAL: IAutoMovieMotionFrameTarget = buttGoal(1.4, 0);
const RECOIL_GOAL: IAutoMovieMotionFrameTarget = buttGoal(1.42, -8);
const MISFIRE_GOAL: IAutoMovieMotionFrameTarget = buttGoal(1.38, 4);

function prepareSolo(
  id: string,
  plays: readonly IAutoMovieMotionHumanPlay[],
  props: readonly Prop[],
  frames: readonly IAutoMoviePerformanceReader.IFrameRequest[] = [],
): IAutoMoviePerformanceReader {
  const result = motionSession().motion.author.prepare({
    type: "performance",
    id,
    location,
    props,
    performers: [humanPerformer(location, "a", plays)],
  }, { frames });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(
  reader: IAutoMoviePerformanceReader,
  performer: string,
  actionName: string,
  eventName: string,
): number {
  const action = reader.actions.find((row) => row.performer === performer && row.action === actionName);
  assert.ok(action, `missing action ${performer}.${actionName}`);
  const found = action.events.find((event) => event.name === eventName);
  assert.ok(found, `missing event ${performer}.${actionName}.${eventName}`);
  return found.filmSecond;
}

function performerOf(track: AutoMovieMotionHumanChainCore, x: number): IAutoMovieMotionPerformance.IPerformer {
  return {
    id: track.subject,
    location,
    source: {
      type: "spawn",
      subject: analyticHuman({ id: `${track.subject}-body`, location }),
      frame: { position: { x, y: 0, z: 0 }, rotation: IDENTITY },
    },
    actions: track.actions,
  };
}

describe("AutoMovieMotionHumanRifle", () => {
  test("makeReady and presentRifle grip the explicit fore-end site without nearest", () => {
    const ready = Rifle.makeReady({ rifle: "rifle", goal: READY_GOAL, yaw: -20, raise: 0.5, hold: 0.5 });
    const present = Rifle.presentRifle({ rifle: "rifle", goal: AIM_GOAL, yaw: -25, raise: 0.6, hold: 0.5 });
    const custom = Rifle.presentRifle({
      rifle: "rifle",
      foreEnd: "forwardBand",
      goal: AIM_GOAL,
      yaw: -25,
      raise: 0.6,
      hold: 0.5,
    });
    for (const [play, expectedSite] of [[ready, "foreEnd"], [present, "foreEnd"], [custom, "forwardBand"]] as const) {
      const support = play.binding?.sided?.right.groups?.action?.[3];
      assert.ok(support?.type === "holdsProp");
      assert.ok(support.otherwise?.type === "gripOn");
      assert.equal(support.otherwise.props.along, undefined);
      assert.deepEqual(support.otherwise.props.target, { type: "site", entity: "rifle", site: expectedSite });
    }
    const reader = prepareSolo(
      "rifle-present",
      [present],
      [rifleProp("rifle", "a", 0)],
      [{ type: "site", performer: "a", path: ["gripLeft"] }],
    );
    const presented = cue(reader, "a", "presentRifle", "presented");
    assert.ok(
      reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "leftHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "rifle" &&
        contact.start <= presented && contact.end >= presented,
      ),
    );
    const grip = readPerformance(reader, presented).performers[0]!.frames[0]!.world.translation;
    const foreEnd = reader.prop("rifle", { filmSecond: presented }, "foreEnd");
    if (!foreEnd.success) assert.fail(JSON.stringify(foreEnd.errors));
    assert.ok(AutoMovieGeometryVector3.distance(grip, foreEnd.value.position) <= SITE_TOL);
  });

  test("fireRifle and misfireRifle keep both hands on the shouldered rifle", () => {
    const present = Rifle.presentRifle({ rifle: "rifle", goal: AIM_GOAL, yaw: 25, raise: 0.6, hold: 0.4 });
    const fire = Rifle.fireRifle({
      rifle: "rifle",
      goal: AIM_GOAL,
      recoil: RECOIL_GOAL,
      yaw: 25,
      press: 0.12,
      rise: 0.08,
      recover: 0.25,
      hold: 0.4,
    });
    const fired = prepareSolo("rifle-fire", [present, fire], [rifleProp("rifle", "a", 0)]);
    const presented = cue(fired, "a", "presentRifle", "presented");
    const brk = cue(fired, "a", "fireRifle", "break");
    const risen = cue(fired, "a", "fireRifle", "risen");
    assert.ok(presented < brk && brk < risen);
    assert.ok(
      fired.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "leftHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "rifle" &&
        contact.start <= risen && contact.end >= risen,
      ),
    );

    const misfire = Rifle.misfireRifle({
      rifle: "rifle",
      goal: AIM_GOAL,
      yaw: 25,
      press: 0.12,
      hold: 0.4,
      misfire: { goal: MISFIRE_GOAL, recover: 0.36 },
    });
    const failed = prepareSolo("rifle-misfire", [present, misfire], [rifleProp("rifle", "a", 0)]);
    const failPresent = cue(failed, "a", "presentRifle", "presented");
    const failCue = cue(failed, "a", "misfireRifle", "misfire");
    assert.ok(failPresent < failCue);
    assert.ok(
      failed.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "leftHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "rifle" &&
        contact.start <= failCue && contact.end >= failCue,
      ),
    );
  });

  test("prepareVolleyTrack synchronizes line orders and draws only the named misfire", () => {
    const PRESENT = 4;
    const FIRE = 6;
    const track = Rifle.prepareVolleyTrack({
      bpm: 120,
      beats: 8,
      orders: [
        { word: "present", time: PRESENT },
        { word: "fire", time: FIRE, caution: 1 },
      ],
      soldiers: ["a"],
      misfireCount: 1,
    });
    function soldier(subject: string, rifle: string, x: number): AutoMovieMotionHumanChainCore {
      const aim = buttGoal(1.4, 0, x);
      const recoil = buttGoal(1.42, -8, x);
      const misfire = buttGoal(1.38, 4, x);
      return AutoMovieMotionHumanChain.subject(subject)
        .play({ id: "stand", location, ...heldPose("stand", 0.3) })
        .play({
          id: "presentRifle",
          location,
          ...Rifle.presentRifle({ rifle, goal: aim, yaw: 25, raise: 0.6, hold: 0.4 }),
        })
        .sync({ type: "cue", track: "commands", event: "present", index: 0 })
        .play({
          id: "fireRifle",
          location,
          ...Rifle.fireRifle({
            rifle,
            goal: aim,
            recoil,
            yaw: 25,
            press: 0.12,
            rise: 0.08,
            recover: 0.25,
            hold: 0.4,
            outcome: track.misfires,
            misfire: { goal: misfire, recover: 0.36 },
          }),
        })
        .sync({ type: "cue", track: "commands", event: "fire", index: 0 });
    }
    const result = motionSession().motion.author.prepare({
      type: "performance",
      id: "rifle-volley",
      location,
      props: [rifleProp("rifle", "a", 0), rifleProp("rifleB", "b", 1)],
      cues: { drum: track.drum, commands: track.commands },
      performers: [
        performerOf(soldier("a", "rifle", 0), 0),
        performerOf(soldier("b", "rifleB", 1), 1),
      ],
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const reader = result.value;
    const aPresented = cue(reader, "a", "presentRifle", "presented");
    const aMisfire = cue(reader, "a", "fireRifle", "misfire");
    const bPresented = cue(reader, "b", "presentRifle", "presented");
    const bBreak = cue(reader, "b", "fireRifle", "break");
    assert.ok(aPresented >= PRESENT && aPresented < aMisfire && aMisfire >= FIRE);
    assert.ok(bPresented >= PRESENT && bPresented < bBreak && bBreak >= FIRE);
    const aFireAction = reader.actions.find((row) => row.performer === "a" && row.action === "fireRifle")!;
    assert.ok(!aFireAction.events.some((event) => event.name === "break"));
  });
});
