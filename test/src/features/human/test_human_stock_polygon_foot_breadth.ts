import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import {
  AutoMovieHumanCanonicalBody,
  AutoMovieHumanFootPrior,
} from "@automovie/human";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { HumanPopulation } from "../../../../packages/motions/src/executable/population/HumanPopulation";
import type { HumanPopulationEnds } from "../../../../packages/motions/src/executable/population/HumanPopulationEnds";
import type { HumanPopulationSurvey } from "../../../../packages/motions/src/executable/population/HumanPopulationSurvey";

/**
 * The stock foot's drawn and physical breadth across the metatarsal heads is
 * its input breadth, square to the foot's own toed-out axis, and the body
 * measure reads that breadth rather than the body's lateral extent.
 *
 * Scenarios:
 *
 * 1. The average man and woman: each foot's drawn forefoot and its foot and toe
 *    hulls span the input breadth across the foot's own axis, and
 *    `IAutoMovieBodyMeasure.footBreadth` reads the same breadth; the measured
 *    ankle height is the ankle's height above the rest soles' plane.
 * 2. A woman whose left foot is 8 percent broader: the left foot alone widens, so
 *    the breadth follows each side's own input.
 *
 * Guards the forefoot rings that were centred on the midfoot joint and twice
 * the farther toe root's reach wide (m-average 8 mm over its input, overhanging
 * the hallux), the measure that read heights above Y = 0 while a forefoot that
 * keeps its girth's area lies below it, and the measure that read the toed-out
 * foot's lateral box (about 40 mm over its input).
 *
 * @evidence contracts/development/testing.md#behavioral-verification Builds real population bodies, reads the drawn polygon's position buffers and the profile's foot and toe hulls, and the engine's measure of that rig and profile.
 * @evidence contracts/development/testing.md#independent-expectations Compares with the typed input breadths, projected on the declared foot prior's own lateral axis, and the ankle height with the foot segment's rest height less the lowest foot and toe hull point, averaged over the sides. The breadth tolerance is the polygon method's: toe roots at joint centres inside the skin with round-girth radii, about 2 percent of the breadth.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the two scenarios and the defects each reading guards.
 */
export function test_human_stock_polygon_foot_breadth(): void {
  for (const name of ["m-average", "f-average", "asymmetric"]) {
    const end: HumanPopulationEnds.IEnd = HumanPopulation.ENDS.find(
      (entry: HumanPopulationEnds.IEnd): boolean =>
        entry.name === (name === "asymmetric" ? "f-average" : name),
    )!;
    const params: IAutoMovieHumanParameters = HumanPopulation.params(end);
    const measures: Record<HumanPopulationSurvey.Variable, number> =
      HumanPopulation.measures(end);
    const feet: NonNullable<
      NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"]
    > = params.extremities!.feet!;
    if (name === "asymmetric") feet.left.footBreadth *= 1.08;
    const body: IAutoMovieHumanCanonicalBody.IBody =
      AutoMovieHumanCanonicalBody.prepare(params, {
        id: name,
        mass: measures.mass,
      });
    const input: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> =
      AutoMovieHumanCanonicalBody.display(body);
    const drawing: AutoMovieRenderHumanPolygon.IDrawing =
      AutoMovieRenderHumanPolygon.build(input);
    try {
      drawing.object.updateMatrixWorld(true);
      const breadths: number[] = [];
      const soles: number[] = [];
      const ankles: number[] = [];
      for (const side of ["left", "right"] as const) {
        const expected: number = feet[side].footBreadth / 1000;
        const yaw: number =
          AutoMovieHumanFootPrior.PRIOR.yaw * (side === "left" ? 1 : -1);
        // The foot's own lateral axis: canonical (x left, z forward) and the
        // drawing's Human frame (x forward, z left).
        const across: IAutoMovieVector3 = {
          x: Math.cos(yaw),
          y: 0,
          z: -Math.sin(yaw),
        };
        const drawn: number[] = [];
        for (const [id, mesh] of drawing.parts) {
          if (
            !id.startsWith(side) ||
            !/Subtalar|Midfoot|Hallux|Toe[2-5]/u.test(id)
          )
            continue;
          const position:
            | THREE.BufferAttribute
            | THREE.InterleavedBufferAttribute =
            mesh.geometry.getAttribute("position");
          const point: THREE.Vector3 = new THREE.Vector3();
          for (let i: number = 0; i < position.count; ++i) {
            point
              .fromBufferAttribute(position, i)
              .applyMatrix4(mesh.matrixWorld);
            drawn.push(across.z * point.x + across.x * point.z);
          }
        }
        const hull: number[] = [];
        let lowest: number = Infinity;
        for (const segment of body.profile.segments) {
          if (segment.bone !== `${side}Foot` && segment.bone !== `${side}Toes`)
            continue;
          for (const shape of segment.shapes)
            if (shape.kind === "hull")
              for (const p of shape.points) {
                const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
                  segment.neutral.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    segment.neutral.rotation,
                    AutoMovieEngineVector3.add(
                      shape.transform.position,
                      AutoMovieEngineQuaternion.rotateVector(
                        shape.transform.rotation,
                        p,
                      ),
                    ),
                  ),
                );
                hull.push(AutoMovieEngineVector3.dot(world, across));
                lowest = Math.min(lowest, world.y);
              }
        }
        soles.push(lowest);
        ankles.push(
          body.profile.segments.find(
            (segment): boolean => segment.bone === `${side}Foot`,
          )!.neutral.position.y,
        );
        const draw: number = Math.max(...drawn) - Math.min(...drawn);
        const solid: number = Math.max(...hull) - Math.min(...hull);
        breadths.push(solid);
        TestValidator.predicate(
          `${name} ${side} drawn ${draw} m and hull ${solid} m span the input ${expected} m across the foot's own axis`,
          Math.abs(draw - expected) <= METHOD * expected &&
            Math.abs(solid - expected) <= METHOD * expected,
        );
      }
      const measure: IAutoMovieBodyMeasure =
        AutoMovieEngineKinematics.measureAutoMovieHumanoidBodyWithSurfaces(
          body.skeleton,
          body.profile,
        ).measure;
      const measured: number = measure.footBreadth;
      // A narrowed forefoot keeps its girth's area and so deepens: the
      // measure reads every height above the rest soles' plane, wherever it
      // lies, so a standing body rests that plane on the floor.
      const ankle: number =
        (ankles[0]! - soles[0]! + ankles[1]! - soles[1]!) / 2;
      TestValidator.predicate(
        `${name} measured ankle height ${measure.ankleHeight} m reads above the rest soles (${ankle} m)`,
        Math.abs(measure.ankleHeight - ankle) <= 1e-9,
      );
      const mean: number =
        (feet.left.footBreadth + feet.right.footBreadth) / 2000;
      TestValidator.predicate(
        `${name} measure ${measured} m reads the input breadth ${mean} m`,
        Math.abs(measured - mean) <= METHOD * mean,
      );
      if (name === "asymmetric")
        TestValidator.predicate(
          `${name} broader left foot widens alone (${breadths[0]} m, ${breadths[1]} m)`,
          breadths[0]! - breadths[1]! >= 0.06 * (feet.right.footBreadth / 1000),
        );
    } finally {
      drawing.dispose();
    }
  }
}

/*
 * The polygon forefoot's share of breadth error: its toe roots are joint
 * centres inside the skin and carry round-girth radii, where the input breadth
 * is read across the skin.
 */
const METHOD: number = 0.025;
