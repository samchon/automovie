import assert from "node:assert/strict";

import { markSites } from "./markSites.ts";
import { GARMENT_CHANNEL } from "./GARMENT_CHANNEL.ts";
import type { traceGarment } from "./traceGarment.ts";

/** Place the counters only in the separate bundle the runner builds for owner counts. */
export function markGarment() {
  const files = new Set<string>();
  const root = "packages/physics/src/internal/";
  function instrument(file: string, source: string): string {
    if (!file.startsWith(root)) return source;
    const code = markSites(source);
    const insert = (site: string, before: string, after = ""): void => {
      code.replace(site, before + site + after, "Expected one " + site + " in " + file);
    };
    const mark = (fields: string): string => `garmentMarks.publish({ ${fields} });\n`;
    const begin = (phase: traceGarment.Phase): string => mark(
      `kind: "begin", phase: "${phase}"`,
    );
    const end = (phase: traceGarment.Phase, fields = ""): string => mark(
      `kind: "end", phase: "${phase}"${fields}`,
    );
    switch (file) {
      case root + "garment-wear/wearGarment.ts": {
        const chart = code.has(
          "const panels: ReturnType<typeof prepareGarmentPanels>",
        )
          ? "panels"
          : "pattern";
        insert(
          "const drawing: IAutoMovieStagingResult<Float64Array, Float64Array> = settleGarment(",
          begin("sewing"),
        );
        insert(
          "const widest = measureGarmentOpening(open.topology, open.stitches, drawn, thicknessAt,);",
          "let observedExtension: number | undefined;\n",
        );
        insert(
          `const { place, yarns, extension } = measureGarmentExtension(open.topology, ${chart}, drawn,);`,
          "", "observedExtension = extension;\n",
        );
        insert("return drawing;", end("sewing", ", gap: widest?.gap ?? 0, extension: observedExtension"));
        insert(
          "const settled: ReturnType<typeof settleGarment> = settleGarment(",
          begin("weight"),
        );
        insert(
          `const { extension, place, yarns } = measureGarmentExtension(topology, ${chart}, positions,);`,
          "",
          end("weight", ", extension"),
        );
        break;
      }
      case root + "garment-carry/prepareGarmentCarrying.ts": {
        code.replace("else carry(posed, places, unturned && ((face) => { (turns ??= []).push(face); }));",
          "else { " + begin("carry") + "carry(posed, places, unturned && ((face) => { (turns ??= []).push(face); }));" +
          end("carry") + " }", "Expected one non-neutral carry");
        const settledWithBearer =
          "const movement = settle(places, pierced && ((face, other) => { (pairs ??= []).push(face, other); }), bearer);";
        const settledWithoutBearer =
          "const movement = settle(places, pierced && ((face, other) => { (pairs ??= []).push(face, other); }));";
        const settleSite = code.has(settledWithBearer) ? settledWithBearer : settledWithoutBearer;
        code.replace(settleSite, begin("settle") + settleSite + end("settle"), "Expected one carrying settlement");
        break;
      }
      case root + "dressing/createDressingFit.ts":
        insert("const limit = limits[index]!;", begin("check") + "try {\n");
        insert("boxes.push(drawBox);", "", "} finally { " + end("check") + " }");
        break;
      case root + "garment-carry/prepareGarmentSettle.ts":
        for (const declaration of ["let round: number", "let round"])
          insert("for (" + declaration + " = 0; round < FINISH; ++round) {", "", mark('kind: "round"'));
        break;
      case root + "loose-simulation/solveSheetRest.ts":
        insert("for (let look: number = 0; look < LOOKS && budget.left >= 0; ++look) {",
          "let observedMovement: number | null = null;\n", mark('kind: "look", movement: observedMovement'));
        code.replace("fastest = goneFrom(looked) / took;",
          "observedMovement = goneFrom(looked); fastest = observedMovement / took;",
          "Expected one accepted displacement");
        break;
      case root + "loose-simulation/sweepMeshes.ts":
        insert(
          "const own: ILooseMeshSpan = span.meshes!;",
          mark('kind: "sweep"'),
        );
        break;
      case root + "loose-simulation/stepFrame.ts":
        insert("known.watch = watch;", "", `
          let moved = 0;
          for (let i = 0; i < state.places.length; i += 3) {
            const x = state.places[i] - from.places[i];
            const y = state.places[i + 1] - from.places[i + 1];
            const z = state.places[i + 2] - from.places[i + 2];
            moved = Math.max(moved, x * x + y * y + z * z);
          }
          ${mark('kind: "frame", movement: Math.sqrt(moved), steps: steps.length')}`);
        break;
      default:
        return source;
    }
    assert(
      !files.has(file) && !source.includes("garmentMarks"),
      `Already marked ${file}`,
    );
    files.add(file);
    return `import * as garmentChannel from "node:diagnostics_channel";
const garmentMarks = garmentChannel.channel("${GARMENT_CHANNEL}");\n${code.finish()}`;
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 7, "Missing a garment counting source");
      return { garment: true as const };
    },
  };
}
