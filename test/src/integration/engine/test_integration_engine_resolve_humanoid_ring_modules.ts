import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { resolveHumanoidRingModules } from "../../../../packages/engine/src/internal/humanoid-ring-modules/resolveHumanoidRingModules";
import type { IMotionHumanPerson } from "../../internal/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../internal/people/MOTION_HUMAN_PEOPLE";

type Triple = readonly [number, number, number];

// A shift of the whole body, metres.
const OFFSET: Triple = [0.5, 0.25, -0.3];

function moved(t: Triple): Triple {
  return [t[0] + OFFSET[0], t[1] + OFFSET[1], t[2] + OFFSET[2]];
}

function close(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  shift: Triple,
  label: string,
): void {
  assert.ok(Math.abs(actual.x - expected.x - shift[0]) <= 1e-9, `${label}.x`);
  assert.ok(Math.abs(actual.y - expected.y - shift[1]) <= 1e-9, `${label}.y`);
  assert.ok(Math.abs(actual.z - expected.z - shift[2]) <= 1e-9, `${label}.z`);
}

const NONE: Triple = [0, 0, 0];

/**
 * Verify humanoid ring module resolution builds orthogonal rings, translates
 * cleanly under rigid bone shifts, and refuses incomplete skeletons.
 */
export function test_integration_engine_resolve_humanoid_ring_modules(): void {
  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const bones: readonly IAutoMovieResolveHumanoidRingModules.IBone[] =
    AutoMovieHumanCanonicalBody.display(
      AutoMovieHumanCanonicalBody.prepare(person.params, {
        mass: person.mass,
        id: "m-average",
      }),
    ).bones;
  const modules = resolveHumanoidRingModules(bones);

  // Builds modules of stacked rings about nonzero axes.
  {
    assert.ok(modules.length > 0);
    for (const module of modules) {
      const axisLength: number = Math.hypot(
        module.axis.x,
        module.axis.y,
        module.axis.z,
      );
      assert.ok(axisLength > 0, module.bone);
      for (const [ringIndex, ring] of module.rings.entries()) {
        assert.ok(
          ring.depth > 0 && ring.breadth > 0 && ring.points.length > 0,
          module.bone,
        );
        if (module.bone === "head" && ringIndex === 0) continue;
        for (const point of ring.points) {
          const alongAxis: number =
            ((point.x - ring.centre.x) * module.axis.x +
              (point.y - ring.centre.y) * module.axis.y +
              (point.z - ring.centre.z) * module.axis.z) /
            axisLength;
          assert.ok(
            Math.abs(alongAxis) <= 1e-9,
            `${module.bone}.rings[${ringIndex}]`,
          );
        }
      }
    }
  }

  // Carries every ring and pole with a rigid shift of the bones and keeps the directions.
  {
    const shifted = resolveHumanoidRingModules(
      bones.map(
        (
          bone: IAutoMovieResolveHumanoidRingModules.IBone,
        ): IAutoMovieResolveHumanoidRingModules.IBone => ({
          ...bone,
          position: moved(bone.position),
          tip: bone.tip === null ? null : moved(bone.tip),
          ...(bone.heel === undefined ? {} : { heel: moved(bone.heel) }),
        }),
      ),
    );
    assert.deepEqual(
      shifted.map((module) => module.bone),
      modules.map((module) => module.bone),
    );
    for (const [i, module] of modules.entries()) {
      const again = shifted[i]!;
      close(again.axis, module.axis, NONE, `${module.bone}.axis`);
      if (module.breadth !== null)
        close(again.breadth!, module.breadth, NONE, `${module.bone}.breadth`);
      if (module.pole !== null)
        close(again.pole!, module.pole, OFFSET, `${module.bone}.pole`);
      for (const [r, ring] of module.rings.entries()) {
        close(
          again.rings[r]!.centre,
          ring.centre,
          OFFSET,
          `${module.bone}.rings[${r}]`,
        );
        for (const [p, point] of ring.points.entries())
          close(
            again.rings[r]!.points[p]!,
            point,
            OFFSET,
            `${module.bone}.rings[${r}].points[${p}]`,
          );
      }
    }
  }

  // Refuses a body missing a bone it needs.
  assert.throws(
    () => resolveHumanoidRingModules([]),
    /Missing ring module skeleton bone/,
  );
}
