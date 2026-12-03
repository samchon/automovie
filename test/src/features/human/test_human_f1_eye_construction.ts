import {
  AutoMovieEngineConstruction,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import { AutoMovieHumanF1 } from "@automovie/human";
import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Both F1 fissures open into their own orbital pockets. Each admitted pocket
 * has a separate, closed globe. A missing pocket excludes its own globe.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bilateral cut sequence and the scope of globe admission.
 * @evidence contracts/development/testing.md#behavioral-verification The test reads the actual F1 cut nodes and host, realizes their trims, and tessellates the globes through the public eye-pieces entry point.
 * @evidence contracts/development/testing.md#independent-expectations One cut gives each eye a continuous fissure and pocket. A globe bounds one genus-zero solid and belongs to that eye independently of its reflected twin.
 * @evidence contracts/development/testing.md#distinguishing-cases Verifies the bilateral construction, then supplies only one of its pocket joins and verifies the corresponding piece.
 * @evidence contracts/development/testing.md#execution-ownership Owns one scoped realization and its globe meshes in memory. Uses the stored anatomical fields and no external assets or renderer.
 */
export function test_human_f1_eye_construction(): void {
  const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
  const declared: IAutoMovieHumanF1.IConstruction =
    AutoMovieHumanF1.constructionFrom(placed);
  const cuts: IAutoMovieConstructionJoin[] = [];
  for (
    let node: IAutoMovieConstructionNode = declared.root;
    node.type === "join" && node.name.startsWith("cut.eye.");
    node = node.host
  )
    cuts.push(node);

  const trunk: string = placed.body.trunk.name;
  let root: IAutoMovieConstructionNode = {
    type: "source",
    name: trunk,
    source: trunk,
  };
  for (const cut of cuts.reverse()) root = { ...cut, host: root };
  const orbit: IAutoMovieConstructionRealization.IWithoutSkin =
    AutoMovieEngineConstruction.realize(
      { name: "f1.orbits", root },
      { chord: 0.001, skin: false, sources: declared.sources },
    );
  TestValidator.equals("orbital trim diagnostics", orbit.diagnostics, []);
  TestValidator.equals(
    "fissures and pockets",
    orbit.joins.map(({ name }) => name),
    ["cut.eye.pocket", "cut.eye.pocket.mirror"],
  );

  const eyes: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.eyePieces(
    placed,
    orbit.joins,
  );
  TestValidator.equals(
    "two eye pieces",
    eyes.map(({ name }) => name),
    ["eye.globe", "eye.globe.mirror"],
  );
  for (const eye of eyes) {
    TestValidator.equals(eye.name + " diagnostics", eye.diagnostics, []);
    const solids = AutoMovieEngineGeometry.measureMeshPieces({
      positions: eye.positions,
      indices: eye.indices,
      normals: null,
      uvs: null,
      skin: null,
    });
    TestValidator.equals(
      eye.name + " topology",
      solids.map(({ genus, boundaryLoops }) => [genus, boundaryLoops]),
      [[0, 0]],
    );
  }
  const single: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.eyePieces(
    placed,
    orbit.joins.filter(({ name }) => name !== "cut.eye.pocket"),
  );
  TestValidator.equals(
    "globe on the admitted side",
    single.map(({ name }) => name),
    ["eye.globe.mirror"],
  );
}
