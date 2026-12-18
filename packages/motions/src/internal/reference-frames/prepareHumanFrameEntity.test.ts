import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import { prepareHumanFrameReader } from "./prepareHumanFrameReader";

const average = humanFixtureBody("m-average");
const { distance, dot, subtract } = AutoMovieCoreVector3;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const turned = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

describe("prepareHumanFrameEntity", () => {
  test("a kept frame stands beside its new neighbour as beside the old one", async () => {
    const context = motionActionContext(await average, {}, {
      at: { x: 1, y: 0, z: -2 },
      yaw: 25,
    });
    const from: IAutoMovieRigidTransform = {
      position: { x: 0.4, y: 0, z: 0.3 },
      rotation: turned(10),
    };
    const to: IAutoMovieRigidTransform = {
      position: { x: 5, y: 0.2, z: 1 },
      rotation: turned(130),
    };
    const own: IAutoMovieRigidTransform = read(context, { type: "root" });
    const kept = (axes: "frame" | "world"): IAutoMovieRigidTransform =>
      read(context, {
        type: "kept",
        of: { type: "root" },
        from: { type: "world", transform: from },
        to: { type: "world", transform: to },
        axes,
      });
    same(
      AutoMovieCoreRigidTransform.prepareRelative(to)(kept("frame")),
      AutoMovieCoreRigidTransform.prepareRelative(from)(own),
    );
    const level: IAutoMovieRigidTransform = kept("world");
    near(
      subtract(level.position, to.position),
      subtract(own.position, from.position),
    );
    turn(level, own);
  });

  test("an extended limb ends on its line at the stated share of its length", async () => {
    const body = await average;
    const context = motionActionContext(body, {});
    const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
      context.entry.pose,
    )[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition;
    const line: IAutoMovieRigidTransform = {
      position: { x: shoulder.x + 0.1, y: shoulder.y - 1, z: shoulder.z + 0.2 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
    };
    const target = (share: number): IAutoMovieMotionFrameTarget => ({
      type: "extended",
      of: { type: "world", transform: line },
      limb: "arm",
      side: "left",
      share,
    });
    const length: number = body.measure.upperArm + body.measure.forearm;
    const { position }: IAutoMovieRigidTransform = read(context, target(0.9));
    equal(distance(position, shoulder), 0.9 * length);
    equal(position.x, line.position.x);
    equal(position.z, line.position.z);
    // Coming from below, the line enters the sphere on its lower side.
    assert.ok(position.y < shoulder.y);
    assert.equal(refusal(context, target(0.1)).kind, "reach");
    assert.equal(refusal(context, target(0)).axis, "target.share");
  });

  test("a proportional place grows with the body that measures it", async () => {
    const origin: IAutoMovieRigidTransform = {
      position: { x: 1, y: 1, z: 1 },
      rotation: turned(90),
    };
    for (const name of ["m-average", "f-average"] as const) {
      const body = await humanFixtureBody(name);
      const place: IAutoMovieRigidTransform = read(
        motionActionContext(body, {}),
        {
          type: "proportional",
          of: { type: "world", transform: origin },
          x: { shares: { forearm: 0.5 }, metres: 0.1 },
        },
      );
      near(
        AutoMovieCoreRigidTransform.prepareRelative(origin)(place).position,
        { x: 0.5 * body.measure.forearm + 0.1, y: 0, z: 0 },
      );
    }
  });

  test("the lower face of a link is none of the faces above it", async () => {
    const context = motionActionContext(await average, {});
    const segment = {
      type: "segment",
      link: "leftFoot",
      share: 0.5,
    } satisfies IAutoMovieMotionFrameTarget;
    const rise = (
      face: NonNullable<IAutoMovieMotionFrameTargetSegment["face"]>,
    ): number =>
      AutoMovieCoreQuaternion.rotateVector(
        read(context, { ...segment, face }).rotation,
        { x: 0, y: 1, z: 0 },
      ).y;
    const down: number = rise("down");
    assert.ok(
      (["front", "back", "left", "right"] as const).some(
        (face) => rise(face) === down,
      ),
    );
    assert.ok(down <= 0.5);
  });

  test("a share of a depth runs from the near edge to the far one", async () => {
    const table = prop("table", [
      { ...site("top", "surface", { x: 0, y: 0.7, z: 0 }), depth: 0.8 },
    ]);
    for (const [z, near] of [[-3, -0.4], [3, 0.4]] as const) {
      const context = motionActionContext(await average, {}, {
        at: { x: 0, y: 0, z },
        props: [table],
      });
      for (const [share, expected] of [[0, near], [0.5, 0], [1, -near]] as const)
        equal(
          read(context, {
            type: "surfacePatch",
            of: { type: "site", entity: "table", site: "top" },
            placement: { type: "depth", from: { type: "root" }, share },
          }).position.z,
          expected,
        );
    }
  });

  test("a place along a site stays on its length", async () => {
    const context = motionActionContext(await average, {}, {
      props: [prop("rail", [{ ...site("bar", "bar", { x: 2, y: 1, z: 0 }), length: 3 }])],
    });
    const along = (share: number): IAutoMovieMotionFrameTarget => ({
      type: "site",
      entity: "rail",
      site: "bar",
      along: share,
    });
    near(read(context, along(0.5)).position, { x: 3.5, y: 1, z: 0 });
    near(read(context, along(-0.25)).position, { x: 1.25, y: 1, z: 0 });
    assert.equal(refusal(context, along(0.6)).axis, "target.along");
  });

  test("a string is stopped at its fret bar, or in equal temperament without one", async () => {
    const context = motionActionContext(await average, {}, {
      props: [
        prop("lute", [
          { ...site("string1", "bar", { x: 0, y: 1, z: 0 }), length: 0.6 },
          site("fret5", "bar", { x: 0.123, y: 1.01, z: 0 }),
        ]),
      ],
    });
    const stopped = (fret: number): IAutoMovieRigidTransform =>
      read(context, { type: "string", entity: "lute", site: "string1", fret });
    equal(stopped(0).position.x, 0.3);
    equal(stopped(12).position.x, 0);
    equal(stopped(5).position.x, 0.123);
    near(
      AutoMovieCoreQuaternion.rotateVector(stopped(0).rotation, { x: 1, y: 0, z: 0 }),
      { x: -1, y: 0, z: 0 },
    );
  });

  test("a station faces its site, and two handles lie on their own sides", async () => {
    const context = motionActionContext(await average, {}, {
      props: [
        prop("cart", [
          site("panel", "surface", { x: 0, y: 1, z: 0 }, AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)),
          site("left", "handle", { x: 0.3, y: 1, z: 2 }),
          site("right", "handle", { x: -0.3, y: 1, z: 2 }),
        ]),
      ],
    });
    const station = (name: string, other?: string): IAutoMovieRigidTransform =>
      read(context, {
        type: "station",
        entity: "cart",
        site: name,
        posture: "stand",
        ...(other === undefined ? {} : { other }),
      });
    for (const [place, at] of [
      [station("panel"), { x: 0, y: 1, z: 0 }],
      [station("left", "right"), { x: 0, y: 1, z: 2 }],
    ] as const) {
      const ahead: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        place.rotation,
        { x: 0, y: 0, z: 1 },
      );
      const toward: IAutoMovieVector3 = {
        ...subtract(at, place.position),
        y: 0,
      };
      assert.ok(AutoMovieCoreVector3.length(toward) > 0);
      equal(dot(ahead, toward), AutoMovieCoreVector3.length(toward));
    }
    const left: IAutoMovieVector3 = AutoMovieCoreRigidTransform.prepareRelative(
      station("left", "right"),
    )({ position: { x: 0.3, y: 1, z: 2 }, rotation: IDENTITY }).position;
    assert.ok(left.x > 0);
  });

  test("a scattered place stays within its bound and replays", async () => {
    const context = motionActionContext(await average, {});
    const target: IAutoMovieMotionFrameTarget = {
      type: "scattered",
      of: { type: "world", transform: { position: { x: 0, y: 1, z: 1 }, rotation: IDENTITY } },
      scatter: { type: "deviation", key: "jab", deviation: 0.2, bound: 0.05, dimensions: 2 },
    };
    const first: IAutoMovieVector3 = read(context, target).position;
    assert.ok(distance(first, { x: 0, y: 1, z: 1 }) <= 0.05);
    equal(first.y, 1);
    near(read(context, target).position, first);
  });
});

function read(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieRigidTransform {
  return requireMotionValue(prepareHumanFrameReader(context, target)().at(0));
}

function refusal(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): { kind: string; axis?: string } {
  const result: ReturnType<HumanFrameAtResult> =
    prepareHumanFrameReader(context, target)().at(0);
  assert.equal(result.success, false);
  return result.errors![0]!;
}

function site(
  id: string,
  kind: IAutoMovieAffordance["kind"],
  translation: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"] = IDENTITY,
): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
    extent: null,
  };
}

function prop(
  subject: string,
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    subject,
    { affordances },
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
}

function equal(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    distance(actual, expected) < 1e-9,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function turn(
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  assert.ok(AutoMovieCoreQuaternion.angle(actual.rotation, expected.rotation) < 1e-7);
}

function same(
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  near(actual.position, expected.position);
  turn(actual, expected);
}
