import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionHydrodynamics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanWater,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * Pin the buoyant trim and travel of an immersed body at yaw 90.
 *
 * Scenarios:
 * 1. Keep a still supine body in place. Its displayed segments displace its
 *    mass in water under the equivalent-sphere model.
 * 2. Glide head first along -X under the constant immersed resistance.
 * 3. Move the displayed hips on +X from rest. Retain the trim and phase
 *    displacement at twice the stroke's duration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the support, heading and retiming checks.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the Water base, public Evaluator and displayed bone positions.
 * @evidence contracts/development/testing.md#independent-expectations The spherical-cap formula and Archimedes' principle determine displacement and trim. Constant quadratic drag sets the glide; time rescaling leaves the stroke equation's distances unchanged.
 */
describe("perform human water immersed", () => {
  test("Pin the buoyant trim and travel of an immersed body at yaw 90", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const volumes: readonly number[] = body.profile.segments.map(
      AutoMovieEngineMotionHydrodynamics.volume,
    );
    const volume: number = volumes.reduce(
      (sum: number, v: number): number => sum + v,
      0,
    );
    const density: number = (2 * body.profile.mass) / volume;
    const water: IAutoMovieMotionHumanWater = { surface: 0.6, density };
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const duration: number = 1.35;
    const speed: number = 1.2;
    const still = prepareRead({ water, duration });
    const origin: IAutoMovieVector3 = still(0, []).root;
    assert(
      vclose(still(duration, []).root, origin, 1e-9),
      "a still float holds its root",
    );

    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      display(still(0, [])),
    );
    let displaced: number = 0;
    let area: number = 0;
    for (const [index, segment] of body.massModel.segments.entries()) {
      const volume: number = volumes[index]!;
      if (volume === 0) continue;
      const bone = bones[AutoMovieEngineBoneIndex[segment.bone]]!;
      const centre: number = bone.worldPosition.y +
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, segment.point).y;
      const radius: number = Math.cbrt((3 * volume) / (4 * Math.PI));
      const cap: number = Math.min(
        2 * radius,
        Math.max(0, water.surface - centre + radius),
      );
      const submerged: number = (Math.PI * cap ** 2 * (3 * radius - cap)) / 3;
      displaced += submerged;
      area += (Math.PI * radius ** 2 * submerged) / volume;
    }
    assert(
      nclose(density * displaced, body.profile.mass, 0.02 * body.profile.mass),
    );
    const drag: number = (0.5 * density * 0.47 * area) / body.profile.mass;
    const glide = prepareRead({ water, duration, speed });
    for (const time of [duration, 0, duration / 4, duration / 2, duration / 4]) {
      const travel: number = Math.log1p(drag * speed * time) / drag;
      assert(
        vclose(glide(time, []).root, { ...origin, x: origin.x - travel }, 1e-5),
        `head-first glide at ${time} s`,
      );
    }

    const hips = body.poseResolution.prepareBones([
      "leftUpperLeg",
      "rightUpperLeg",
    ]);
    const fast = prepareRead({ water, duration, stroke: "breaststroke" });
    const slow = prepareRead({
      water,
      duration: 2 * duration,
      stroke: "breaststroke",
    });
    const first: IAutoMovieVector3 = hipAt(fast, 0);
    assert(
      vclose(hipAt(fast, duration / 120), first, 1e-5),
      "the stroke starts from rest",
    );
    const travel: number[] = [0.75, 0.5, 0.25, 0.75].map(
      (phase: number): number => {
        const observed: IAutoMovieVector3 = hipAt(fast, phase * duration);
        assert(
          nclose(observed.y, first.y, 1e-5) && nclose(observed.z, first.z, 1e-5),
          `stroke phase ${phase} holds trim and heading`,
        );
        assert(
          vclose(observed, hipAt(slow, phase * 2 * duration), 1e-5),
          `stroke phase ${phase} retains its displacement when retimed`,
        );
        return observed.x - first.x;
      },
    );
    assert(
      travel.some((distance: number): boolean => Math.abs(distance) > 1e-3),
      "the stroke drives a nonzero displacement",
    );

    function prepareRead(
      params: IAutoMovieMotionHumanSwimImmersed,
    ): ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> {
      const posture: IAutoMovieMotionHumanPosture = {
        root: { x: 1, y: 0.4, z: 3 },
        yaw: 90,
        pitch: params.stroke === undefined ? -90 : 90,
        roll: 0,
        joints: body.relaxed,
        limbs: {},
      };
      const context = motionActionContext(body, params, {
        posture,
        base: { kind: "immersed" },
        supports: [],
      });
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "water", length: params.duration, fixed: true, event: false },
        ],
      });
      return AutoMovieMotionHumanEvaluator.prepareRead(
        body,
        AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanWater.prepareImmersed(context),
          parts: [],
        }),
      );
    }

    function hipAt(read: ReturnType<typeof prepareRead>, t: number): IAutoMovieVector3 {
      const bones: IAutoMovieResolvedBones = hips.map(display(read(t, [])));
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition,
          bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition,
        ),
        0.5,
      );
    }
  });
});
