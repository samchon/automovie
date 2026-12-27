import assert from "node:assert/strict";

import { GARMENT_CHANNEL } from "./GARMENT_CHANNEL.ts";
import type { traceGarment } from "./traceGarment.ts";

/** Place the counters only in the separate bundle the runner builds for owner counts. */
export function markGarment() {
  const files = new Set<string>();
  const root = "packages/physics/src/internal/";
  function instrument(file: string, source: string): string {
    let text = source;
    const insert = (site: string, before: string, after = ""): void => {
      assert.equal(
        text.split(site).length,
        2,
        `Expected one ${site} in ${file}`,
      );
      text = text.replace(site, () => before + site + after);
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
        const chart = source.includes(
          "const panels: ReturnType<typeof prepareGarmentPanels>",
        )
          ? "panels"
          : "pattern";
        insert(
          "const drawing: IAutoMovieStagingResult<Float64Array, Float64Array> = settleGarment(",
          begin("sewing"),
        );
        insert(
          "const widest = measureGarmentOpening(open.topology, open.stitches, drawn, thicknessAt);",
          "",
          end(
            "sewing",
            `, gap: widest?.gap ?? 0, extension: measureGarmentExtension(open.topology, ${chart}, drawn).extension`,
          ),
        );
        insert(
          "const settled: ReturnType<typeof settleGarment> = settleGarment(",
          begin("weight"),
        );
        insert(
          `const { extension, place, yarns } = measureGarmentExtension(topology, ${chart}, positions);`,
          "",
          end("weight", ", extension"),
        );
        break;
      }
      case root + "garment-carry/prepareGarmentCarrying.ts":
        insert("carry(posed, places, unturned);", begin("carry"), end("carry"));
        insert("settle(places, pierced);", begin("settle"), end("settle"));
        break;
      case "packages/human/src/internal/model/bindDressingFit.ts":
        insert("const limit = limits[index]!;", begin("check") + "try {\n");
        insert("boxes.push(box);", "", "} finally { " + end("check") + " }");
        break;
      case root + "garment-carry/prepareGarmentSettle.ts":
        insert("const since: number = round % EVERY;", mark('kind: "round"'));
        break;
      case root + "loose-simulation/solveSheetRest.ts":
        insert(
          "const way: number = look > 0 ? goneFrom(looked) : Infinity;",
          "",
          mark('kind: "look", movement: look === 0 ? null : way'),
        );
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
    return `import { channel as garmentChannel } from "node:diagnostics_channel";
const garmentMarks = garmentChannel("${GARMENT_CHANNEL}");\n${text}`;
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 7, "Missing a garment counting source");
      return { garment: true as const };
    },
  };
}
