import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetAimed,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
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
  readPerformance,
} from "../../internal/test/motions/humanPerformance";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanArchery as Archery } from "./AutoMovieMotionHumanArchery";

const location = here();
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
const SITE_TOL: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
type Prop = IAutoMovieMotionPerformance.IProp;

/** Turkish horn war bow arrow speed with a 100.3 g arrow, m/s (Karpowicz 2005). */
const ARROW_SPEED: number = 40.0;

/** Authored carry target beside the archer's drawing side. */
const CARRY: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: -0.26, y: 1.08, z: 0.2 }, rotation: IDENTITY },
};

/** Authored phase seconds for the archery test fixtures. */
const QUIVER_DRAW_TIMING = { reach: 0.35, gripClosed: 0.12, liftOff: 0.3 } as const;
const NOCK_TIMING = { duration: 0.4, hold: 0.15, release: 0.16 } as const;

/** A quiver fixture with a vertical socket for arrow extraction. */
function quiverProp(): Prop {
  const sites: readonly { id: string; link: string; affordance: IAutoMovieAffordance }[] = [
    {
      id: "socket",
      link: "body",
      affordance: {
        id: "socket",
        kind: "socket",
        extent: null,
        frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity("quiver-model", [
    movementRig.bone("body", null, ZERO, { type: "fixed" }),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "quiver",
    location,
    frame: { position: { x: -0.24, y: 0.92, z: 0.12 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: true,
  });
}

/** Sight line from eye height toward +Z with +Z rotated to world +Y (up). */
const LINE: IAutoMovieMotionFrameTargetAimed = {
  type: "aimed",
  at: { type: "world", transform: { position: { x: 0, y: 1.55, z: 0 }, rotation: IDENTITY } },
  toward: { type: "world", transform: { position: { x: 0, y: 1.55, z: 10 }, rotation: IDENTITY } },
  roll: {
    type: "world",
    transform: {
      position: { x: 0, y: 1.55, z: 0 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
    },
  },
};

/** A hand-held bow fixture with grip, sliding string and nocking point. */
function bowProp(): Prop {
  // Match declareHandBow. The upright grip and nock face the string (+Z),
  // and the slider travels along +Z. Both sites on the moving link are
  // local to its origin, which already accounts for the brace height.
  const upright = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
  const slide = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-90);
  const string: IAutoMovieAffordance = {
    id: "string",
    kind: "slider",
    extent: null,
    travel: 0.55,
    frame: { translation: ZERO, rotation: slide, scale: ONE },
  };
  const sites: readonly { id: string; link: string; affordance: IAutoMovieAffordance }[] = [
    {
      id: "grip",
      link: "riser",
      affordance: {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        extent: null,
        frame: { translation: ZERO, rotation: upright, scale: ONE },
      },
    },
    { id: "string", link: "string", affordance: string },
    {
      id: "nock",
      link: "string",
      affordance: {
        id: "nock",
        kind: "socket",
        rides: "string",
        extent: null,
        frame: { translation: ZERO, rotation: upright, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity("bow-model", [
    movementRig.bone("riser", null, ZERO, { type: "fixed" }),
    movementRig.bone("string", "riser", { x: 0, y: 0, z: 0.18 }, movementRig.prismatic({ x: 0, y: 0, z: 1 }, 0, 0.55)),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "bow",
    location,
    frame: { position: { x: 0.25, y: 1.0, z: 0.3 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: false,
    held: { subject: "a", side: "left", site: "grip" },
  });
}

/** An arrow fixture with nock socket, nockGrip handle and point tip. */
function arrowProp(held: boolean): Prop {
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
        grip: "precision",
        symmetry: "round",
        extent: null,
        frame: { translation: { x: 0, y: 0.04, z: 0 }, rotation: IDENTITY, scale: ONE },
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
        frame: { translation: { x: 0, y: 0.78, z: 0 }, rotation: IDENTITY, scale: ONE },
      },
    },
  ];
  const model = movementModel(movementRig.entity("arrow-model", [
    movementRig.bone("shaft", null, ZERO, { type: "fixed" }),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "arrow",
    location,
    frame: { position: { x: -0.24, y: 0.92, z: 0.12 }, rotation: IDENTITY },
    subject: model.declaration,
    fixed: false,
    ...(held ? { held: { subject: "a", side: "right", site: "nockGrip" } } : {}),
  });
}

function prepare(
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
    performers: [humanPerformer(location, "a", [heldPose("stand", 0.3), ...plays])],
  }, { frames });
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

describe("AutoMovieMotionHumanArchery", () => {
  test("quiverDraw takes the arrow in the free hand while keeping the bow", () => {
    const reader = prepare(
      "archery-quiver-draw",
      [Archery.quiverDraw({ arrow: "arrow", bow: "bow", lift: 0.2, carry: CARRY, ...QUIVER_DRAW_TIMING })],
      [bowProp(), arrowProp(false)],
    );
    const drawn = cue(reader, "quiverDraw", "drawn");
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "arrow" &&
        contact.start <= drawn && contact.end >= drawn,
      ),
    );
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "leftHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "bow" &&
        contact.start <= drawn && contact.end >= drawn,
      ),
    );
  });

  test("quiverDraw lifts the arrow clear along an authored quiver socket", () => {
    const reader = prepare(
      "archery-quiver-draw-socket",
      [Archery.quiverDraw({ arrow: "arrow", bow: "bow", quiver: "quiver", lift: 0.2, ...QUIVER_DRAW_TIMING })],
      [bowProp(), arrowProp(false), quiverProp()],
    );
    const drawn = cue(reader, "quiverDraw", "drawn");
    const gripClosed = cue(reader, "quiverDraw", "gripClosed");
    assert.ok(gripClosed < drawn);
    const startGrip = reader.prop("arrow", { filmSecond: gripClosed }, "nockGrip");
    const endGrip = reader.prop("arrow", { filmSecond: drawn }, "nockGrip");
    if (!startGrip.success) assert.fail(JSON.stringify(startGrip.errors));
    if (!endGrip.success) assert.fail(JSON.stringify(endGrip.errors));
    assert.ok(endGrip.value.position.y - startGrip.value.position.y >= 0.15);
    const again = reader.prop("arrow", { filmSecond: gripClosed }, "nockGrip");
    if (!again.success) assert.fail(JSON.stringify(again.errors));
    assert.deepEqual(again.value, startGrip.value);
    assert.ok(reader.contacts.some((item) => item.kind === "grip" && item.part === "rightHand" &&
      item.counterpart === "arrow" && item.start <= gripClosed && item.end >= drawn));
  });

  test("quiverDraw and nock refuse through IAutoMovieResult when their travel has no timing evidence", () => {
    for (const [id, play, props] of [
      ["quiver-no-timing", Archery.quiverDraw({ arrow: "arrow", bow: "bow", lift: 0.2 }), [bowProp(), arrowProp(false)]],
      ["nock-no-timing", Archery.nock({ bow: "bow", arrow: "arrow", hold: 0.15, release: 0.16 }), [bowProp(), arrowProp(true)]],
    ] as const) {
      const result = motionSession().motion.author.prepare({
        type: "performance",
        id,
        location,
        props,
        performers: [humanPerformer(location, "a", [heldPose("stand", 0.3), play])],
      });
      assert.equal(result.success, false, id);
      assert.ok(
        result.errors.some((finding) => "producer" in finding && finding.producer === "motion.phase"),
        JSON.stringify(result.errors),
      );
    }
  });

  test("nock seats the arrow nock on the bow nock and transfers custody", () => {
    const reader = prepare(
      "archery-nock",
      [Archery.nock({ bow: "bow", arrow: "arrow", ...NOCK_TIMING })],
      [bowProp(), arrowProp(true)],
    );
    const nocked = cue(reader, "nock", "nocked");
    const release = cue(reader, "nock", "release");
    assert.ok(nocked < release);
    const arrowNock = reader.prop("arrow", { filmSecond: release }, "nock");
    const bowNock = reader.prop("bow", { filmSecond: release }, "nock");
    if (!arrowNock.success) assert.fail(JSON.stringify(arrowNock.errors));
    if (!bowNock.success) assert.fail(JSON.stringify(bowNock.errors));
    assert.ok(AutoMovieGeometryVector3.distance(arrowNock.value.position, bowNock.value.position) <= SITE_TOL);
  });

  test("drawBow brings the drawing hand onto the string at full draw", () => {
    const reader = prepare(
      "archery-draw",
      [
        Archery.nock({ bow: "bow", arrow: "arrow", ...NOCK_TIMING }),
        Archery.drawBow({ bow: "bow", line: LINE, raise: 0.5, draw: 0.8, hold: 0.4 }),
      ],
      [bowProp(), arrowProp(true)],
      [{ type: "site", performer: "a", path: ["gripRight"] }],
    );
    const draw = cue(reader, "drawBow", "draw");
    const drawn = cue(reader, "drawBow", "drawn");
    assert.ok(draw < drawn);
    const grip = readPerformance(reader, drawn).performers[0]!.frames[0]!.world.translation;
    const string = reader.prop("bow", { filmSecond: drawn }, "string");
    if (!string.success) assert.fail(JSON.stringify(string.errors));
    assert.ok(AutoMovieGeometryVector3.distance(grip, string.value.position) <= SITE_TOL);
    // The length of the draw follows from the arms and the face, not from a number of the caller.
    const bow = reader.prop("bow", { filmSecond: drawn }, "grip");
    if (!bow.success) assert.fail(JSON.stringify(bow.errors));
    assert.ok(AutoMovieGeometryVector3.distance(bow.value.position, string.value.position) >= 0.5);
  });

  test("loose releases the arrow while the bow hand keeps the bow", () => {
    const reader = prepare(
      "archery-loose",
      [
        Archery.nock({ bow: "bow", arrow: "arrow", ...NOCK_TIMING }),
        Archery.drawBow({ bow: "bow", line: LINE, raise: 0.5, draw: 0.8, hold: 0.4 }),
        Archery.loose({
          bow: "bow",
          arrow: "arrow",
          speed: ARROW_SPEED,
          line: LINE,
          delay: 0.1,
          release: 0.04,
          followThrough: 0.35,
        }),
      ],
      [bowProp(), arrowProp(true)],
    );
    const drawn = cue(reader, "drawBow", "drawn");
    const release = cue(reader, "loose", "release");
    const followThrough = cue(reader, "loose", "followThrough");
    assert.ok(drawn <= release && release < followThrough);
    assert.ok(
      !reader.contacts.some((contact) =>
        contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "arrow" &&
        contact.start <= followThrough && contact.end >= followThrough,
      ),
    );
    assert.ok(
      reader.contacts.some((contact) =>
        contact.part === "leftHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "bow" &&
        contact.start <= followThrough && contact.end >= followThrough,
      ),
    );
  });
});
