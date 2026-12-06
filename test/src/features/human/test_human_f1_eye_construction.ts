import {
  AutoMovieEngineConstruction,
  AutoMovieEngineConstructionPortCurve,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import { AutoMovieHumanF1 } from "@automovie/human";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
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
  const cuts: IAutoMovieConstructionPort[] = [];
  for (
    let node: IAutoMovieConstructionNode = declared.root;
    node.type === "port" &&
      node.recess === true &&
      node.name.startsWith("cut.eye.");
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
    orbit.chains
      .map(({ name }) => name)
      .filter((name) => name.startsWith("eyelid.")),
    ["eyelid.eye.pocket", "eyelid.eye.pocket.mirror"],
  );
  const wall = orbit.surfaces.find(({ name }) => name === trunk)!;
  for (const cut of cuts) {
    const band = orbit.surfaces.find(({ name }) => name === cut.band)!;
    const made = AutoMovieEngineConstructionPortCurve.curve(
      cut.loop,
      cut.count,
      wall.period,
    );
    if (!made.success) throw new Error(made.reason);
    let gap = 0;
    for (let i = 0; i < cut.count; ++i) {
      const clock = (2 * Math.PI * (i + 0.5)) / cut.count;
      const a = wall.jet(...made.value.at(clock).point).p;
      const b = band.jet(0, clock).p;
      gap = Math.max(gap, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
    TestValidator.predicate(cut.band + " shares the skin between columns", gap < 1e-8);
  }

  const eyes: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.eyePieces(
    placed,
    orbit.chains,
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
    orbit.chains.filter(({ name }) => name !== "eyelid.eye.pocket"),
  );
  TestValidator.equals(
    "globe on the admitted side",
    single.map(({ name }) => name),
    ["eye.globe.mirror"],
  );
}
