import {
  AutoMovieArchetypeBuilder,
  AutoMovieArchetypeDrawSession,
} from "@automovie/archetypes";
import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A model's hulled colliders share the faces built for the record their points
 * come from, read after read, and those faces are the ones a fresh build of the
 * collider's own points gives.
 *
 * Fixture: a 0.2 m cube declared as a convex cell, and a rod 0.1 m in radius
 * and 0.2 m long, under four radii, so its collider is the hull of two
 * twelve-point rims.
 *
 * Scenarios:
 *
 * 1. Two readings of the colliders give the same hull object for the cell and for
 *    the rod, while each reading owns its own point lists.
 * 2. Each hull equals, field for field, a fresh build of its collider's points
 *    (the independent oracle of the shared one).
 * 3. The cube's hull has six faces and eight vertices, the rod's two rims and
 *    twelve sides.
 */
export function test_archetype_collider_hull_shared(): void {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-0.1, 0.1])
    for (const y of [-0.1, 0.1])
      for (const z of [-0.1, 0.1]) corners.push({ x, y, z });
  const model = new AutoMovieArchetypeBuilder<"hinge", never>({
    name: "shared hull fixture",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>(
      "shared-hull-fixture",
      {},
      undefined,
    ),
  })
    .convex("cell", corners, { x: 0, y: 0.1, z: 0 })
    .rod("stub", 0.1, { x: 0.5, y: 0, z: 0 }, { x: 0.5, y: 0.2, z: 0 })
    .build(1);

  // 1.
  const first: IAutoMoviePhysicalShape[] = model.shapes();
  const second: IAutoMoviePhysicalShape[] = model.shapes();
  TestValidator.equals(
    "both parts give hulled colliders",
    first.map((s: IAutoMoviePhysicalShape): string => `${s.id}:${s.kind}`),
    ["cell:hull", "stub:hull"],
  );
  for (let i: number = 0; i < first.length; i++) {
    const a: IAutoMoviePhysicalShape = first[i]!;
    const b: IAutoMoviePhysicalShape = second[i]!;
    if (a.kind !== "hull" || b.kind !== "hull") continue;
    TestValidator.predicate(
      `${a.id} shares its hull across readings`,
      a.hull !== undefined && a.hull === b.hull,
    );
    TestValidator.predicate(
      `${a.id} readings own their points`,
      a.points !== b.points,
    );

    // 2.
    TestValidator.equals(
      `${a.id} hull is a fresh build of its points`,
      JSON.parse(JSON.stringify(a.hull)),
      JSON.parse(
        JSON.stringify(AutoMovieEnginePhysicalHullFaces.build(a.points)),
      ),
    );
  }

  // 3.
  const [cell, stub] = first as [
    IAutoMoviePhysicalShapeHull,
    IAutoMoviePhysicalShapeHull,
  ];
  TestValidator.predicate(
    "the cube's hull is a hexahedron",
    cell.hull!.faces.length === 6 && cell.hull!.vertices.length === 8,
  );
  TestValidator.predicate(
    "the rod's hull is a twelve-sided prism",
    stub.hull!.faces.length === 14 && stub.hull!.vertices.length === 24,
  );
}
