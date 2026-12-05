import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { prepareMotionHumanAuditDepths } from "../../../../../packages/motions/src/internal/collider-audit/prepareMotionHumanAuditDepths";
import { nclose } from "../../internal/nclose";
import { prepareWithin as autoMovieMotionHumanAuditTangleMarginPrepareWithin } from "../../../../../packages/motions/src/internal/collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { prepareExcess as autoMovieMotionHumanAuditTangleModelPrepareExcess } from "../../../../../packages/motions/src/internal/body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareExcess";

/**
 * The tangle reading counts a segment's face passing between another's corners
 * by the two segments' exact convex depth, which its corner probes read short.
 *
 * Two segments of one body: a cube of 0.1 m (the chest) at the origin, and a
 * bar of 0.6 x 0.1 x 0.1 m (the right forearm) turned 45 degrees about its
 * length, its lower edge along X at 8 mm below the cube's top face. The bar's
 * corners lie 0.3 m out along X and the cube's top corners 50 mm out along Z,
 * where the bar's section is 8 mm wide, so no corner of either is inside the
 * other; the edge is inside the cube by 8 mm.
 *
 * 1. The corner probes read no depth either way, and the pair reads 8 mm.
 * 2. With the bar 1 m higher, nothing is read.
 * 3. With the same overlap in both reference postures, the pair's 8 mm is its
 *    reference and nothing beyond it is read.
 */
export function test_motions_audit_auto_movie_motion_human_audit_tangle_exact(): void {
  const half: number = 0.05;
  const depth: number = 0.008;
  const turn: number = Math.PI / 8;
  const tilt = { x: Math.sin(turn), y: 0, z: 0, w: Math.cos(turn) };
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  function box(
    id: string,
    halfExtents: IAutoMovieVector3,
  ): IAutoMoviePhysicalShape {
    return {
      id,
      material: "skin",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      kind: "box",
      halfExtents,
    };
  }
  function corners(h: IAutoMovieVector3): IAutoMovieVector3[] {
    const out: IAutoMovieVector3[] = [];
    for (const x of [-h.x, h.x])
      for (const y of [-h.y, h.y])
        for (const z of [-h.z, h.z]) out.push({ x, y, z });
    return out;
  }
  const cubeHalf: IAutoMovieVector3 = { x: half, y: half, z: half };
  const barHalf: IAutoMovieVector3 = { x: 0.3, y: half, z: half };
  const shapes: IAutoMoviePhysicalShape[] = [
    box("chest", cubeHalf),
    box("bar", barHalf),
  ];
  const bones: AutoMovieHumanoidBone[] = ["chest", "rightLowerArm"];
  const parts: IAutoMovieMotionHumanAuditTangleModel.IPart[] = [
    cubeHalf,
    barHalf,
  ].map(
    (
      h: IAutoMovieVector3,
      i: number,
    ): IAutoMovieMotionHumanAuditTangleModel.IPart => {
      const radius: number = Math.hypot(h.x, h.y, h.z);
      return {
        bone: bones[i]!,
        shapes: [shapes[i]!],
        probes: corners(h),
        surface: 8,
        centre: { x: 0, y: 0, z: 0 },
        radius,
        extent: radius,
        offset: 0,
      };
    },
  );
  // The bar's lower edge, its diamond section's apex half * sqrt(2) below its
  // axis, lies `depth` below the cube's top face.
  const crossing: number = half - depth + half * Math.SQRT2;
  function place(barY: number): IAutoMovieMotionHumanColliders.IPlaced[] {
    return [
      {
        bone: "chest",
        pose: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
        shapes: [shapes[0]!],
      },
      {
        bone: "rightLowerArm",
        pose: { position: { x: 0, y: barY, z: 0 }, rotation: tilt },
        shapes: [shapes[1]!],
      },
    ];
  }
  function model(
    reference: IAutoMovieMotionHumanColliders.IPlaced[],
  ): IAutoMovieMotionHumanAuditTangleModel.IModel {
    return {
      parts,
      related: [
        [true, false],
        [false, true],
      ],
      arms: { left: [false, false], right: [false, true] },
      rest: reference,
      stance: reference,
      baseline: [0, 1, 2, 3].map((): Float64Array => new Float64Array(8)),
    };
  }
  const crossed: IAutoMovieMotionHumanColliders.IPlaced[] = place(crossing);
  const free: IAutoMovieMotionHumanAuditTangleModel.IModel = model(
    place(crossing + 1),
  );

  const within = autoMovieMotionHumanAuditTangleMarginPrepareWithin(free, []);
  const depths = parts.map((part) =>
    prepareMotionHumanAuditDepths(part.shapes),
  );
  TestValidator.predicate(
    "no corner of either lies in the other",
    [
      [0, 1],
      [1, 0],
    ].every(
      ([i, j]) =>
        autoMovieMotionHumanAuditTangleModelPrepareExcess(
          free,
          i!,
          j!,
        )(crossed[i!]!, depths[j!]!(crossed[j!]!)) === 0,
    ),
  );
  const pairs = within(crossed, []).flatMap((row) => row.pair ?? []);
  TestValidator.predicate(
    "the two faces cross by 8 mm",
    pairs.length === 1 && nclose(pairs[0]!.depth, depth, 1e-9),
  );
  TestValidator.equals(
    "a metre apart, nothing is read",
    within(place(crossing + 1), []).flatMap((row) => row.pair ?? []),
    [],
  );
  TestValidator.equals(
    "the same overlap at rest is the pair's reference",
    autoMovieMotionHumanAuditTangleMarginPrepareWithin(model(crossed), [])(
      crossed,
      [],
    ).flatMap((row) => row.pair ?? []),
    [],
  );
}
