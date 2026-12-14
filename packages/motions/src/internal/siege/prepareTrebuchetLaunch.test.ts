import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieArchetypeSiegeEngine,
  AutoMovieArchetypeStageStoneProp,
} from "@automovie/archetypes";
import { AutoMovieEngineEntity, AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionSiege } from "../../siege/AutoMovieMotionSiege";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

function buildTrebuchetAndStone() {
  const trebuchetModel = requireArchetypeFixture(
    AutoMovieArchetypeSiegeEngine.create({ id: "siege-treb", kind: "trebuchet" }, 5),
  );
  const stoneModel = requireArchetypeFixture(
    AutoMovieArchetypeStageStoneProp.create({ id: "siege-stone" }, 5),
  );
  const trebuchet = AutoMovieEngineEntity.fromModel(trebuchetModel);
  const stone = AutoMovieEngineEntity.fromModel(stoneModel);
  const d = trebuchetModel.dimensions;
  const mechanics: AutoMovieMotionSiege.ITrebuchetMechanics = {
    armLength: d.armLength!,
    shortArm: d.shortArm!,
    armMass: d.armMass!,
    counterweight: d.counterweight!,
    projectile: d.projectile!,
    cocked: d.cocked!,
    release: d.release!,
  };
  return { trebuchet, stone, mechanics };
}

function buildStaticWall(
  position: IAutoMovieVector3,
  width: number,
  height: number,
  depth: number,
) {
  const entity: IAutoMovieEntity<"wall"> = {
    id: "siege-wall",
    profile: null,
    rig: {
      id: "siege-wall",
      bones: [
        {
          bone: "wall",
          parent: null,
          rest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: IDENTITY_ROTATION,
            scale: { x: 1, y: 1, z: 1 },
          },
          joint: { type: "fixed" },
        },
      ],
    },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
  const placement: IAutoMovieRigidTransform = {
    position,
    rotation: IDENTITY_ROTATION,
  };
  const plan: IAutoMovieMotionEntityPlan<"wall"> = {
    entity,
    start: 0,
    end: 12,
    cycles: [],
    instants: [],
    root: () => placement,
    pose: () => ({ root: placement, links: {}, travels: {} }),
    rate: () => null,
  };
  const corners: IAutoMovieVector3[] = [-width / 2, width / 2].flatMap((x) =>
    [0, height].flatMap((y) => [-depth / 2, depth / 2].map((z) => ({ x, y, z }))),
  );
  const sites: IAutoMovieVector3[] = [
    { x: -width / 4, y: height * 0.25, z: 0 },
    { x: width / 4, y: height * 0.25, z: 0 },
    { x: -width / 4, y: height * 0.75, z: 0 },
    { x: width / 4, y: height * 0.75, z: 0 },
  ];
  return { plan, geometry: { corners, sites } };
}

describe("AutoMovieMotionSiege trebuchet launch and wallBreak", (): void => {
  test("prepares trebuchet cock-release-launch and natural ballistic stone flight in < 100 ms with order-independent O(1) sampling", (): void => {
    const { trebuchet, stone, mechanics } = buildTrebuchetAndStone();
    const placement: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY_ROTATION,
    };

    const t0: number = performance.now();
    const result = AutoMovieMotionSiege.trebuchet({
      trebuchet,
      placement,
      stone,
      mechanics,
      cock: { start: 0, end: 1.0 },
      pin: { link: "pin", start: 0.9, end: 1.2, travel: 0.3 },
      releaseTime: 1.2,
      end: 8.0,
      floor: 0,
    });
    const elapsedMs: number = performance.now() - t0;

    assert.ok(result.success, result.success ? "" : result.errors[0]?.reason);
    assert.ok(elapsedMs < 100, `prepare took ${elapsedMs.toFixed(1)} ms (target < 100 ms)`);

    const plan = result.value;
    assert.ok(plan.launch.time > 1.2 && plan.launch.time < 3.0);
    assert.ok(plan.launch.angularRate > 0);
    assert.ok(plan.launch.velocity.y > 0 && plan.launch.velocity.z < 0);
    assert.ok(plan.floorContact !== null && plan.floorContact.time > plan.launch.time);

    const midFlight: number = (plan.launch.time + plan.floorContact.time) / 2;
    const dt: number = midFlight - plan.launch.time;
    const expectedPos: IAutoMovieVector3 = {
      x: plan.launch.position.x + plan.launch.velocity.x * dt,
      y:
        plan.launch.position.y +
        plan.launch.velocity.y * dt -
        0.5 * AutoMovieEngineGravity.STANDARD * dt * dt,
      z: plan.launch.position.z + plan.launch.velocity.z * dt,
    };
    const actualMid = plan.stone.pose(midFlight).root.position;
    assert.ok(vclose(actualMid, expectedPos, 1e-6), "ballistic stone matches closed-form parabola");

    const times: readonly number[] = [
      0.2,
      1.0,
      plan.launch.time,
      midFlight,
      plan.floorContact.time,
      7.5,
    ];
    const forward = times.map((t) =>
      JSON.stringify({ treb: plan.trebuchet.pose(t), stone: plan.stone.pose(t) }),
    );
    const reverse = [...times]
      .reverse()
      .map((t) =>
        JSON.stringify({ treb: plan.trebuchet.pose(t), stone: plan.stone.pose(t) }),
      );
    assert.deepEqual(reverse.reverse(), forward);
  });

  test("connects targeted trebuchet stone impact cleanly to AutoMovieMotionProp.fracture wallBreak", (): void => {
    const { trebuchet, stone, mechanics } = buildTrebuchetAndStone();
    const wallZ: number = -24;
    const wallDepth: number = 0.75;
    const wallFrontZ: number = wallZ + wallDepth / 2;
    const impactTarget: IAutoMovieVector3 = { x: 0, y: 2.25, z: wallFrontZ };

    const shot = AutoMovieMotionSiege.trebuchet({
      trebuchet,
      placement: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROTATION },
      stone,
      mechanics,
      releaseTime: 1.0,
      end: 8.0,
      aim: { type: "target", point: impactTarget, elevation: 28 },
      impactPlane: { point: impactTarget, normal: { x: 0, y: 0, z: 1 } },
      floor: 0,
    });
    assert.ok(shot.success, shot.success ? "" : shot.errors[0]?.reason);
    assert.ok(shot.value.impact !== null, "stone must strike the wall plane");
    assert.ok(
      vclose(shot.value.impact.position, impactTarget, 1e-4),
      "stone strikes target point on wall plane",
    );

    const { plan: wallPlan, geometry } = buildStaticWall(
      { x: 0, y: 0, z: wallZ },
      4.0,
      3.5,
      wallDepth,
    );
    const broken = AutoMovieMotionSiege.wallBreak({
      wall: wallPlan,
      geometry,
      impact: shot.value.impact,
      floor: 0,
      end: 8.0,
      friction: 0.55,
    });
    assert.ok(broken.success, broken.success ? "" : broken.errors[0]?.reason);

    const wallBreak = broken.value;
    const impactTime: number = shot.value.impact.time;
    assert.ok(nclose(wallBreak.instant.time, impactTime, 1e-9));
    assert.equal(wallBreak.at(impactTime - 0.01), null, "wall remains intact before impact");

    const atImpact = wallBreak.at(impactTime)!;
    const atEnd = wallBreak.at(8.0)!;
    assert.equal(atImpact.length, 4);
    assert.equal(atEnd.length, 4);
    assert.equal(wallBreak.contacts.length, 4);

    let movedCount: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const startPos = atImpact[i]!.frame.position;
      const endPos = atEnd[i]!.frame.position;
      if (Math.hypot(endPos.x - startPos.x, endPos.y - startPos.y, endPos.z - startPos.z) > 0.05) {
        movedCount += 1;
      }
      assert.ok(endPos.z <= startPos.z + 0.5, "shards disperse forward in stone direction");
    }
    assert.equal(movedCount, 4, "all four wall shards separate after impact");
  });

  test("refuses invalid timing spans, negative mechanics, unreachable aim and bad wallBreak velocity counts", (): void => {
    const { trebuchet, stone, mechanics } = buildTrebuchetAndStone();
    const placement: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY_ROTATION,
    };

    const badSpan = AutoMovieMotionSiege.trebuchet({
      trebuchet,
      placement,
      stone,
      mechanics,
      releaseTime: 3.0,
      end: 2.0,
    });
    assert.equal(badSpan.success, false);
    assert.equal(badSpan.errors[0]?.cause, "span");

    const badMechanics = AutoMovieMotionSiege.trebuchet({
      trebuchet,
      placement,
      stone,
      mechanics: { ...mechanics, counterweight: -10 },
      releaseTime: 1.0,
      end: 5.0,
    });
    assert.equal(badMechanics.success, false);
    assert.equal(badMechanics.errors[0]?.cause, "mechanics");

    const badAim = AutoMovieMotionSiege.trebuchet({
      trebuchet,
      placement,
      stone,
      mechanics,
      releaseTime: 1.0,
      end: 5.0,
      aim: { type: "target", point: { x: 0, y: 100, z: -1 }, elevation: 10 },
    });
    assert.equal(badAim.success, false);
    assert.equal(badAim.errors[0]?.cause, "aim");

    const { plan: wallPlan, geometry } = buildStaticWall({ x: 0, y: 0, z: -20 }, 4.0, 3.5, 0.75);
    const badVel = AutoMovieMotionSiege.wallBreak({
      wall: wallPlan,
      geometry,
      impact: {
        time: 2.0,
        position: { x: 0, y: 2.0, z: -19.6 },
        velocity: { x: 0, y: -3, z: -20 },
      },
      floor: 0,
      end: 6.0,
      velocities: [{ x: 0, y: 0, z: -2 }],
    });
    assert.equal(badVel.success, false);
    assert.equal(badVel.errors[0]?.cause, "velocity-count");
  });
});
