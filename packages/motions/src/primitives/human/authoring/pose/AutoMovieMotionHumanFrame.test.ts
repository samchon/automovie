import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

const origin = { x: 0, y: 0, z: 0 };
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance = 1e-9): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) < tolerance,
    `${JSON.stringify(actual)} vs ${JSON.stringify(expected)}`,
  );
}

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = identity,
): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation } };
}

function surface(
  id: string,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = identity,
  size: { width?: number; depth?: number } = {},
): IAutoMovieAffordance {
  return {
    id,
    kind: "surface",
    frame: { translation, rotation, scale: unit },
    extent: null,
    ...(size.width === undefined ? {} : { width: size.width }),
    ...(size.depth === undefined ? {} : { depth: size.depth }),
  };
}

function fixedProp(
  subject: string,
  frame: IAutoMovieMotionHumanProp["frame"],
  affordances: readonly IAutoMovieAffordance[] = [],
  shapes?: IAutoMovieMotionHumanProp["shapes"],
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    subject,
    { affordances, ...(shapes === undefined ? {} : { shapes: () => [...shapes] }) },
    { type: "rigid", ...frame },
  );
}

describe("AutoMovieMotionHumanFrame", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;

  const setup = async (): Promise<void> => {
    body ??= await humanFixtureBody("m-average");
    context ??= motionActionContext(body, {});
  };

  test("floor converts world and local points and heading projects the forward axis", (): void => {
    const floor = AutoMovieMotionHumanFrame.floor({ x: 1, y: 2, z: 3 }, 0);
    assert.deepEqual(floor.origin, { x: 1, y: 2, z: 3 });
    assert.equal(floor.yaw, 0);
    close(floor.forward, { x: 0, y: 0, z: 1 });
    close(floor.point({ x: 1, y: 2, z: 3 }), { x: 2, y: 4, z: 6 });
    close(floor.local({ x: 2, y: 4, z: 6 }), { x: 1, y: 2, z: 3 });
    close(floor.direction({ x: 1, y: 2, z: 3 }), { x: 1, y: 2, z: 3 });
    close(floor.point({ x: 0, y: 0, z: 1 }, { x: 10, y: 0, z: 0 }), { x: 10, y: 0, z: 1 });
    const turned = AutoMovieMotionHumanFrame.floor(origin, 90);
    close(turned.forward, { x: 1, y: 0, z: 0 }, 1e-9);
    close(turned.point({ x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 }, 1e-9);
    close(
      AutoMovieGeometryQuaternion.rotateVector(turned.turn, { x: 0, y: 0, z: 1 }),
      turned.forward,
      1e-9,
    );

    assert.equal(AutoMovieMotionHumanFrame.heading(identity), 0);
    const yaw = (degrees: number): IAutoMovieQuaternion =>
      AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);
    assert.ok(Math.abs(AutoMovieMotionHumanFrame.heading(yaw(90)) - 90) < 1e-9);
    assert.ok(Math.abs(AutoMovieMotionHumanFrame.heading(yaw(-45)) + 45) < 1e-9);
    assert.equal(
      AutoMovieMotionHumanFrame.heading(
        AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
      ),
      0,
    );
  });

  test("relativePoint maps screenplay targets to root-relative frame targets", async (): Promise<void> => {
    await setup();
    const actor = motionActionContext(body, {}, { subject: "ana" });
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "person", subject: "ana", region: "chin" }),
      { type: "site", site: "chin" },
    );
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "person", subject: "ben", region: "chin" }),
      { type: "site", entity: "ben", site: "chin" },
    );
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "prop", subject: "cup", point: "rim" }),
      { type: "site", entity: "cup", site: "rim" },
    );
    const at = { x: 0.5, y: 1, z: -0.25 };
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "point", at, frame: "world" }),
      world(at),
    );
    const performer = AutoMovieMotionHumanFrame.relativePoint(actor, {
      kind: "point",
      at,
      frame: "performer",
    });
    assert.equal(performer.type, "offset");
    if (performer.type === "offset") {
      assert.deepEqual(performer.of, { type: "root" });
      assert.deepEqual(performer.transform.position, at);
    }
    const proportional = AutoMovieMotionHumanFrame.relativePoint(actor, {
      kind: "point",
      at,
      frame: "stature",
    });
    assert.equal(proportional.type, "proportional");
    if (proportional.type === "proportional") {
      assert.deepEqual(proportional.of, { type: "root" });
      assert.equal(proportional.x?.shares?.stature, at.x);
      assert.equal(proportional.y?.shares?.stature, at.y);
      assert.equal(proportional.z?.shares?.stature, at.z);
    }
    assert.deepEqual(
      AutoMovieMotionHumanFrame.relativePoint(actor, { kind: "none" }),
      { type: "place", name: "ahead" },
    );
  });

  test("surfacePatch carries the caller's surface placement and of frame", (): void => {
    const of: IAutoMovieMotionFrameTarget = { type: "site", site: "top" };
    const placement = { type: "offset" as const, up: 0.02, out: 0.01 };
    const patch = AutoMovieMotionHumanFrame.surfacePatch({ of, placement });
    assert.equal(patch.type, "surfacePatch");
    assert.deepEqual(patch.of, of);
    assert.deepEqual(patch.placement, placement);
    assert.notEqual(AutoMovieMotionHumanFrame.surfacePatch({ of, placement }), patch);
  });

  test("distance and armOffset scale body lengths and mirror the lateral offset by side", async (): Promise<void> => {
    await setup();
    const stature = AutoMovieMotionHumanFrame.distance(context, "stature", 1);
    assert.ok(Math.abs(stature - body.measure.stature) < 1e-12);
    assert.ok(
      Math.abs(AutoMovieMotionHumanFrame.distance(context, "stature", 0.5) - stature / 2) < 1e-12,
    );
    const arm = AutoMovieMotionHumanFrame.distance(context, "arm", 1);
    const hand = AutoMovieMotionHumanFrame.distance(context, "hand", 1);
    assert.ok(arm > 0 && hand > 0);
    assert.ok(Math.abs(AutoMovieMotionHumanFrame.distance(context, "arm", 2) - 2 * arm) < 1e-12);
    assert.ok(Math.abs(AutoMovieMotionHumanFrame.distance(context, "hand", 2) - 2 * hand) < 1e-12);

    const share = { x: 0.5, y: 0.25, z: -0.1 };
    const left = AutoMovieMotionHumanFrame.armOffset(context, "left", share);
    const right = AutoMovieMotionHumanFrame.armOffset(context, "right", share);
    assert.ok(left.x > 0 && right.x < 0);
    assert.ok(Math.abs(left.x + right.x) < 1e-12);
    assert.ok(Math.abs(left.y - share.y * arm) < 1e-12 && Math.abs(left.z - share.z * arm) < 1e-12);
    assert.ok(Math.abs(right.y - left.y) < 1e-12 && Math.abs(right.z - left.z) < 1e-12);
    const clear = AutoMovieMotionHumanFrame.armOffset(context, "left", share, 0.05);
    assert.ok(Math.abs(clear.x - left.x - 0.05) < 1e-12);
  });

  test("affords checks a prop's presence, sites and articulation travel", async (): Promise<void> => {
    await setup();
    const valve: IAutoMovieAffordance = {
      id: "valve",
      kind: "hinge",
      frame: { translation: origin, rotation: identity, scale: unit },
      extent: null,
      travel: 90,
      parts: [],
    };
    const prop = fixedProp("valve", { position: origin, rotation: identity }, [valve]);
    const withProp = motionActionContext(body, {}, { props: [prop] });
    assert.equal(AutoMovieMotionHumanFrame.affords(withProp, { prop: "valve", time: 0 }), true);
    assert.equal(AutoMovieMotionHumanFrame.affords(withProp, { prop: "absent", time: 0 }), false);
    assert.equal(
      AutoMovieMotionHumanFrame.affords(withProp, { prop: "valve", time: 0, sites: ["valve"] }),
      true,
    );
    assert.equal(
      AutoMovieMotionHumanFrame.affords(withProp, { prop: "valve", time: 0, sites: ["missing"] }),
      false,
    );
    assert.equal(
      AutoMovieMotionHumanFrame.affords(withProp, {
        prop: "valve",
        time: 0,
        articulations: [{ id: "valve", minimum: -1, maximum: 1 }],
      }),
      true,
    );
    assert.equal(
      AutoMovieMotionHumanFrame.affords(withProp, {
        prop: "valve",
        time: 0,
        articulations: [{ id: "valve", minimum: 5, maximum: 10 }],
      }),
      false,
    );
  });

  test("prepareDistance, prepareLevel, prepareFace and prepareRelative read frames at seconds", async (): Promise<void> => {
    await setup();
    const distance = AutoMovieMotionHumanFrame.prepareDistance(context, {
      from: world({ x: 0, y: 0, z: 0 }),
      to: world({ x: 3, y: 4, z: 0 }),
    });
    assert.ok(Math.abs(requireMotionValue(distance(0.25)) - 5) < 1e-12);
    const missing = AutoMovieMotionHumanFrame.prepareDistance(context, {
      from: world(origin),
      to: { type: "site", entity: "absent", site: "x" },
    });
    assert.equal(readMotionFinding(missing(0)).kind, "affordance");

    const level = AutoMovieMotionHumanFrame.prepareLevel(context, {
      target: world(origin, AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(0.4)),
    });
    assert.equal(requireMotionValue(level(0)), true);
    const tilted = AutoMovieMotionHumanFrame.prepareLevel(context, {
      target: world(
        origin,
        AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
          AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * 2,
        ),
      ),
    });
    assert.equal(requireMotionValue(tilted(0)), false);

    const faceProp = fixedProp(
      "board",
      { position: { x: 1, y: 2, z: 3 }, rotation: identity },
      [surface("top", { x: 0, y: 0.1, z: 0 }, identity, { width: 2, depth: 1 })],
    );
    const withFace = motionActionContext(body, {}, { props: [faceProp] });
    const face = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareFace(withFace, { prop: "board", site: "top" })(0),
    );
    assert.ok(face !== null);
    close(face.frame.position, { x: 1, y: 2.1, z: 3 });
    assert.ok(face.outline.length >= 3);
    assert.equal(
      requireMotionValue(
        AutoMovieMotionHumanFrame.prepareFace(withFace, { prop: "board", site: "missing" })(0),
      ),
      null,
    );
    assert.equal(
      readMotionFinding(
        AutoMovieMotionHumanFrame.prepareFace(withFace, { prop: "absent", site: "top" })(0),
      ).kind,
      "affordance",
    );

    const relative = AutoMovieMotionHumanFrame.prepareRelative(context, {
      target: world({ x: 1, y: 0, z: 2 }),
      in: world({ x: 1, y: 0, z: 0 }),
    });
    const relativeFrame = requireMotionValue(relative(0));
    close(relativeFrame.position, { x: 0, y: 0, z: 2 });
    const turned = AutoMovieMotionHumanFrame.prepareRelative(context, {
      target: world({ x: 1, y: 0, z: 2 }),
      in: world(origin, AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90)),
    });
    const turnedFrame = requireMotionValue(turned(0));
    close(
      turnedFrame.position,
      AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
        ),
        { x: 1, y: 0, z: 2 },
      ),
      1e-9,
    );
  });

  test("prepareHit reads the first chest skin frame along a ray and refuses bad rays", async (): Promise<void> => {
    await setup();
    const bones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(context.entry.posture),
    );
    const chest = bones[AutoMovieGeometryBoneIndex.chest]!.worldPosition;
    const from = { x: chest.x, y: chest.y, z: chest.z + 0.5 };
    const hit = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareHit(context, { links: ["chest"], distance: 1 })({
        from,
        direction: { x: 0, y: 0, z: -1 },
        time: 0,
      }),
    );
    assert.ok(hit.position.z < from.z);
    assert.ok(hit.position.z > chest.z - 0.4);
    assert.ok(AutoMovieGeometryVector3.dot(
      AutoMovieGeometryQuaternion.rotateVector(hit.rotation, { x: 0, y: 1, z: 0 }),
      { x: 0, y: 0, z: 1 },
    ) > 0.2);
    const again = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareHit(context, { links: ["chest"], distance: 1 })({
        from,
        direction: { x: 0, y: 0, z: -1 },
        time: 0,
      }),
    );
    close(again.position, hit.position);
    const zero = readMotionFinding(
      AutoMovieMotionHumanFrame.prepareHit(context, {})({
        from,
        direction: origin,
        time: 0,
      }),
    );
    assert.deepEqual([zero.kind, zero.axis], ["parameter", "direction"]);
    const missing = readMotionFinding(
      AutoMovieMotionHumanFrame.prepareHit(context, { entity: "absent", distance: 1 })({
        from,
        direction: { x: 0, y: 0, z: -1 },
        time: 0,
      }),
    );
    assert.equal(missing.kind, "participant");
  });

  test("prepareOnTop tests points on a prop's named top surface and rejects points off it", async (): Promise<void> => {
    await setup();
    const top = surface("top", origin, identity, { width: 1.3, depth: 2 });
    const deck = fixedProp("deck", { position: { x: 0, y: 0.5, z: 0 }, rotation: identity }, [top]);
    const withDeck = motionActionContext(body, {}, { props: [deck] });
    const contains = AutoMovieMotionHumanFrame.prepareOnTop(withDeck, { prop: "deck", site: "top" });
    assert.equal(requireMotionValue(contains({ time: 0, point: { x: 0, y: 0.5, z: 0 } })), true);
    assert.equal(requireMotionValue(contains({ time: 0, point: { x: 0.6, y: 0.5, z: 0.9 } })), true);
    assert.equal(requireMotionValue(contains({ time: 0, point: { x: 0.7, y: 0.5, z: 0 } })), false);
    assert.equal(requireMotionValue(contains({ time: 0, point: { x: 0, y: 0.4, z: 0 } })), false);
    const missing = AutoMovieMotionHumanFrame.prepareOnTop(withDeck, { prop: "absent" });
    assert.equal(requireMotionValue(missing({ time: 0, point: origin })), false);
  });

  test("binding and prepareBinding place staggered ankles on the carried board's front and rear pads", async (): Promise<void> => {
    await setup();
    const front = { x: 0, y: 0.027, z: -0.265 };
    const rear = { x: 0, y: 0.027, z: 0.265 };
    const rotation = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(30);
    const frame = { position: { x: 0, y: 0.0625, z: 0 }, rotation };
    const board = fixedProp("board", frame, [
      surface("frontBinding", front),
      surface("rearBinding", rear),
      {
        id: "leftEdge",
        kind: "socket",
        frame: { translation: { x: 0.125, y: 0, z: 0 }, rotation: identity, scale: unit },
        extent: null,
      },
      {
        id: "rightEdge",
        kind: "socket",
        frame: { translation: { x: -0.125, y: 0, z: 0 }, rotation: identity, scale: unit },
        extent: null,
      },
    ]);
    const bare = fixedProp("bare", frame, []);
    const withBoard = motionActionContext(body, {}, { props: [board, bare] });
    withBoard.entry.feet.left.ankle = { x: 0, y: 0, z: 0.2 };
    withBoard.entry.feet.right.ankle = { x: 0, y: 0, z: -0.2 };
    const binding = requireMotionValue(
      AutoMovieMotionHumanFrame.binding(withBoard, { board: "board", time: 0.5 }),
    );
    const prepared = AutoMovieMotionHumanFrame.prepareBinding(withBoard, { board: "board" });
    const repeated = requireMotionValue(prepared(0.5));
    const expected = (local: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieGeometryRigidTransform.preparePoint({
        position: frame.position,
        rotation,
      })(local);
    for (const result of [binding, repeated]) {
      close(result.left.position, expected(rear), 1e-10);
      close(result.right.position, expected(front), 1e-10);
    }
    const missing = AutoMovieMotionHumanFrame.prepareBinding(withBoard, { board: "absent" });
    assert.equal(readMotionFinding(missing(0)).kind, "participant");
    const noSites = AutoMovieMotionHumanFrame.prepareBinding(withBoard, { board: "bare" });
    const failure = noSites(0);
    assert.equal(failure.success, false);
    assert.equal(failure.errors.length, 2);
  });

  test("prepareBoardEdge bites only through the lower edge near the snow", async (): Promise<void> => {
    await setup();
    const rotation = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(30);
    const board = fixedProp("board", { position: { x: 0, y: 0.0625, z: 0 }, rotation }, [
      {
        id: "leftEdge",
        kind: "socket",
        frame: { translation: { x: 0.125, y: 0, z: 0 }, rotation: identity, scale: unit },
        extent: null,
      },
      {
        id: "rightEdge",
        kind: "socket",
        frame: { translation: { x: -0.125, y: 0, z: 0 }, rotation: identity, scale: unit },
        extent: null,
      },
    ]);
    const bare = fixedProp("bare", { position: origin, rotation: identity }, []);
    const withBoard = motionActionContext(body, {}, { props: [board, bare] });
    const low = AutoMovieMotionHumanFrame.prepareBoardEdge(withBoard, {
      board: "board",
      edge: "rightEdge",
    });
    const high = AutoMovieMotionHumanFrame.prepareBoardEdge(withBoard, {
      board: "board",
      edge: "leftEdge",
    });
    assert.equal(requireMotionValue(low({ time: 0, snow: 0 })), true);
    assert.equal(requireMotionValue(low({ time: 0, snow: 0.019 })), true);
    assert.equal(requireMotionValue(low({ time: 0, snow: 0.021 })), false);
    assert.equal(requireMotionValue(high({ time: 0, snow: 0.125 })), false);
    const bareEdge = AutoMovieMotionHumanFrame.prepareBoardEdge(withBoard, {
      board: "bare",
      edge: "leftEdge",
    });
    assert.equal(requireMotionValue(bareEdge({ time: 0, snow: 0 })), false);
  });

  test("bar intersects its height span at the midpoint or authored height and wall reads the face in front of a toe", async (): Promise<void> => {
    await setup();
    const ropeProp = fixedProp("rope", { position: { x: 0, y: 0.5, z: 2 }, rotation: identity }, [
      {
        id: "line",
        kind: "bar",
        length: 4,
        frame: {
          translation: { x: 0, y: 4, z: 0 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
          scale: unit,
        },
        extent: null,
      },
    ]);
    const withRope = motionActionContext(body, {}, { props: [ropeProp] });
    const target = { type: "site" as const, entity: "rope", site: "line" };
    const midpoint = requireMotionValue(
      AutoMovieMotionHumanFrame.bar(withRope, { target, time: 0 }),
    );
    close(midpoint.position, { x: 0, y: 4.5, z: 2 });
    const height = requireMotionValue(
      AutoMovieMotionHumanFrame.bar(withRope, { target, time: 0, height: 5.5 }),
    );
    close(height.position, { x: 0, y: 5.5, z: 2 });
    const tooHigh = AutoMovieMotionHumanFrame.bar(withRope, { target, time: 0, height: 7 });
    assert.deepEqual(
      [readMotionFinding(tooHigh).kind, readMotionFinding(tooHigh).axis],
      ["reach", "height"],
    );
    const missing = AutoMovieMotionHumanFrame.bar(withRope, {
      target: { ...target, site: "missing" },
      time: 0,
    });
    assert.equal(readMotionFinding(missing).kind, "affordance");

    const wall = fixedProp("wall", { position: { x: 0, y: 0.4, z: 1.85 }, rotation: identity }, [
      surface("face", { x: 0, y: 0.4, z: 0 }, AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90), {
        width: 2,
        depth: 0.8,
      }),
    ]);
    const withWall = motionActionContext(body, {}, {
      at: { x: 0, y: 0.4, z: 0 },
      props: [wall],
    });
    const request = {
      wall: "wall",
      side: "left" as const,
      time: 0,
      height: 0.5,
      along: 0.2,
    };
    const placed = requireMotionValue(AutoMovieMotionHumanFrame.wall(withWall, request));
    const bones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(withWall.entry.posture),
    );
    close(placed.position, {
      x: bones[AutoMovieGeometryBoneIndex.leftToes]!.worldPosition.x - 0.2,
      y: 0.9,
      z: 1.85,
    }, 1e-9);
    close(
      AutoMovieGeometryQuaternion.rotateVector(placed.rotation, { x: 0, y: 1, z: 0 }),
      { x: 0, y: 0, z: -1 },
      1e-9,
    );
    for (const [props, kind, axis] of [
      [{ ...request, height: 0.81 }, "reach", "height"],
      [{ ...request, wall: "missing" }, "participant", "wall"],
    ] as const) {
      const failure = AutoMovieMotionHumanFrame.wall(withWall, props);
      const finding = readMotionFinding(failure);
      assert.deepEqual([finding.kind, finding.axis], [kind, axis]);
    }
  });

  test("beyond reads the far solid boundary and refuses bad clearance or a missing landing", async (): Promise<void> => {
    await setup();
    const wall = fixedProp(
      "wall",
      { position: { x: 2, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
      [],
      [{
        kind: "box",
        id: "wall",
        material: "concrete",
        halfExtents: { x: 1, y: 0.4, z: 0.15 },
        transform: { position: { x: 0, y: 0.4, z: 0 }, rotation: identity },
      }],
    );
    const contextWithWall = motionActionContext(body, {}, {
      at: { x: 0, y: 0.25, z: 0 },
      yaw: 90,
      props: [wall],
    });
    const accepted = requireMotionValue(
      AutoMovieMotionHumanFrame.beyond(contextWithWall, { obstacle: "wall" }),
    );
    close(accepted.position, { x: 2.25, y: 0, z: 0 }, 1e-9);
    const refused = AutoMovieMotionHumanFrame.beyond(contextWithWall, {
      obstacle: "wall",
      clearance: -0.01,
    });
    assert.deepEqual(
      [readMotionFinding(refused).kind, readMotionFinding(refused).axis],
      ["reach", "clearance"],
    );
    const missing = AutoMovieMotionHumanFrame.beyond(contextWithWall, {
      obstacle: "absent",
      landing: "absentLanding",
      clearance: -0.1,
    });
    if (missing.success) assert.fail("absent obstacle, landing and negative clearance must refuse");
    assert.deepEqual(missing.errors.map(({ path }) => path), [
      "obstacle",
      "landing",
      "clearance",
    ]);
  });

  test("doorway reads near and far sill frames and refuses missing or ambiguous apertures", async (): Promise<void> => {
    await setup();
    const main = {
      id: "sill",
      at: { x: 0, y: 0.15, z: 2 },
      across: { x: 1, y: 0, z: 0 },
      width: 0.9,
      height: 2.05,
    };
    const side = { ...main, id: "side", at: { ...main.at, x: 0.45 }, width: 0.6 };
    const entry: IAutoMovieMotionHumanObstacle = {
      subject: "entry",
      footprint: [
        { x: -2, y: 0, z: 1.8 },
        { x: 2, y: 0, z: 1.8 },
        { x: 2, y: 0, z: 2.2 },
        { x: -2, y: 0, z: 2.2 },
      ],
      bottom: 0,
      top: 3,
      apertures: [main, side],
    };
    const withObstacle = (z: number, apertures = [main, side]): IAutoMovieMotionHumanActionContext => ({
      ...motionActionContext(body, {}),
      entry: {
        ...motionActionContext(body, {}).entry,
        posture: {
          ...motionActionContext(body, {}).entry.posture,
          root: { x: 0, y: 0, z },
        },
      },
      obstacles: () => [{ ...entry, apertures }],
    });
    const direct = requireMotionValue(
      AutoMovieMotionHumanFrame.doorway(withObstacle(0), { obstacle: "entry", aperture: "side" }),
    );
    const opposite = requireMotionValue(
      AutoMovieMotionHumanFrame.doorway(withObstacle(4), { obstacle: "entry", aperture: "side" }),
    );
    assert.equal(direct.width, 0.6);
    close(direct.near.position, { x: 0.45, y: 0.15, z: 1.8 });
    close(opposite.near.position, direct.far.position);
    close(opposite.far.position, direct.near.position);
    for (const [props, kind, axis] of [
      [{ obstacle: "missing" }, "participant", "obstacle"],
      [{ obstacle: "entry", aperture: "missing" }, "affordance", "aperture"],
    ] as const) {
      const failure = AutoMovieMotionHumanFrame.doorway(withObstacle(0), props);
      const finding = readMotionFinding(failure);
      assert.deepEqual([finding.kind, finding.axis], [kind, axis]);
    }
  });
});
