import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadrupedBody as Body,
} from "@automovie/archetypes";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { QuadrupedJoints as Joints } from "../../../../../packages/archetypes/src/internal/quadruped-anatomy/QuadrupedJoints";
import { QuadrupedLimb as Limb } from "../../../../../packages/archetypes/src/internal/quadruped-anatomy/QuadrupedLimb";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Keeps decoded bones and four-bar reach bands at extreme positive scales.
 *
 * Scenarios:
 *
 * 1. A collared Pet dog retains all four actual limb chains, parent bindings, 32
 *    collar cells beside its two barrel cells and its lead when the reader
 *    accepts a positive subnormal tail radius, and a zero bar radius refuses.
 * 2. Four equal straight links yield inner and outer reach of two and four link
 *    lengths at large and subnormal scales.
 */
export function test_archetypes_animals_quadruped_rig_reach(): void {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create(
      {
        mass: 22,
        cohort: "pet",
        collar: {
          width: 0.02,
          thickness: 0.003,
          leadLength: 0.6,
          leadRadius: 0.004,
        },
      },
      43,
    );
  const before: ReturnType<typeof Joints.read> = Joints.read(dog);
  // The barrel's trunk and hindquarters are the body's own two cells; the rest are the collar's.
  TestValidator.equals(
    "real collar cells",
    [...dog.convexCells.keys()].filter(
      (id: string): boolean => id !== "trunk" && id !== "hindquarters",
    ).length,
    32,
  );
  TestValidator.equals(
    "real barrel cells",
    dog.convexCells.has("trunk") && dog.convexCells.has("hindquarters"),
    true,
  );
  TestValidator.equals("stock lead contact", dog.affordances[0]?.id, "lead");

  const parts: IAutoMovieModelPart[] = structuredClone(dog.parts);
  const tail: IAutoMovieModelPart = parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "tail",
  )!;
  if (
    tail.geometry.type !== "primitive" ||
    (tail.geometry.shape.type !== "capsule" &&
      tail.geometry.shape.type !== "cylinder")
  )
    throw new Error("Expected the actual tail bar");
  tail.geometry.shape.radius = 0;
  assert.throws(
    (): unknown =>
      Joints.read({ archetype: dog.archetype, record: dog.record, parts }),
    /Quadruped tail requires positive dimensions/,
  );
  tail.geometry.shape.radius = Number.MIN_VALUE;
  const smallTail: ReturnType<typeof Joints.read> = Joints.read({
    archetype: dog.archetype,
    record: dog.record,
    parts,
  });
  for (const limb of Body.LIMBS) {
    TestValidator.equals(
      `${limb} retains its parent`,
      smallTail.attachments[limb].parent,
      before.attachments[limb].parent,
    );
    TestValidator.predicate(
      `${limb} retains its controls and attachment frames`,
      smallTail.limbs[limb].length === 5 &&
        smallTail.limbs[limb].every(
          (point: IAutoMovieVector3, i: number): boolean =>
            vclose(point, before.limbs[limb][i]!, 0),
        ) &&
        vclose(
          smallTail.attachments[limb].point,
          before.attachments[limb].point,
          0,
        ) &&
        vclose(
          smallTail.attachments[limb].parentLocal,
          before.attachments[limb].parentLocal,
          0,
        ),
    );
  }

  const large: IAutoMovieVector3[] = [
    9e306, 4e306, -1e306, -6e306, -1.1e307,
  ].map((y: number): IAutoMovieVector3 => ({ x: 0, y, z: 0 }));
  const largeBand: Limb.IRange = Limb.prepare(large, true).range(0);
  TestValidator.predicate(
    "four large links retain their reach",
    nclose(largeBand.minimum / 1e307, 1, 1e-15) &&
      nclose(largeBand.maximum / 1e307, 2, 1e-15),
  );
  const small: IAutoMovieVector3[] = [4, 3, 2, 1, 0].map(
    (index: number): IAutoMovieVector3 => ({
      x: 0,
      y: index * Number.MIN_VALUE,
      z: 0,
    }),
  );
  const smallBand: Limb.IRange = Limb.prepare(small, true).range(0);
  TestValidator.predicate(
    "four subnormal links retain representable positive reach",
    nclose(smallBand.minimum, 2 * Number.MIN_VALUE, 0) &&
      nclose(smallBand.maximum, 4 * Number.MIN_VALUE, 0),
  );
}
