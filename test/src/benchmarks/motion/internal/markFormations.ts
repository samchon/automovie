import assert from "node:assert/strict";

import { markSites } from "./markSites.ts";

/** Mark the writes and short-circuit comparisons only in counted bundles. */
export function markFormations() {
  const root = "packages/render/src/internal/formation-instancing/";
  const files = new Set<string>();
  const sites = new Map<string, readonly [string, string]>([
    ["buildPopulationBatch.ts", ["initial", "mesh.setMatrixAt(index, props.matrix(slot));"]],
    ["writePopulationArrangement.ts", ["arrangement", "mesh?.setMatrixAt(index, matrix(slot, designed, point, mirrored));"]],
    ["placeSlotExceptions.ts", ["slot", "mesh.setMatrixAt(index, placed);"]],
    ["showPopulationChunks.ts", ["show", "const drawn: number = batch.count - batch.removed;"]],
  ] as const);
  function instrument(file: string, source: string): string {
    if (!file.startsWith(root)) return source;
    const name = file.slice(root.length);
    const site = sites.get(name);
    if (!site) return source;
    const code = markSites(source);
    assert(!files.has(file) && !code.has("frameProbe"), "Duplicate formation source " + file);
    const [kind, write] = site;
    const tick = (key: string) =>
      'frameProbe.publish({ name: "formation.' + key + '" })';
    function mark(text: string, replacement: string): void {
      code.replace(text, replacement, "Missing or repeated formation site " + text);
    }
    if (kind === "show") {
      mark(write, tick("batchVisits") + ";\n" + write);
      // The reference leaves the spheres to three, so it has no such call.
      const bound = "boundPopulationMesh(mesh, chunk, spread, batch.mirrored);";
      if (code.has(bound))
        mark(bound, "{\n" + tick("boundChecks") + ";\nif (mesh.boundingSphere === null) " +
          tick("boundSpheres") + ";\n" + bound + "\n}");
    } else if (kind === "arrangement") {
      const fast = "if (translateOnly && array !== undefined) {";
      const variants = ["standing.turn", "designed"].map((turn) =>
        "else mesh.setMatrixAt(index, matrix(slot, " + turn + ", point, mirrored));").filter(code.has);
      assert(!code.has(write) || (!code.has(fast) && !variants.length), "Mixed arrangement writes");
      if (code.has(write))
        mark(write, "if (mesh !== undefined) " + tick("arrangementMatrixWrites") + ";\n" + write);
      else {
        assert.equal(variants.length, 1, "Missing or repeated formation site for a full transform");
        const full = variants[0]!;
        mark(fast, fast + "\n" + tick("arrangementMatrixWrites") + ";");
        mark(
          full,
          "else {\n" +
            tick("arrangementMatrixWrites") +
            ";\n" + full.slice("else ".length) + "\n}",
        );
      }
    } else mark(write, tick(kind + "MatrixWrites") + ";\n" + write);
    if (kind === "arrangement")
      mark("instanceMatrix.needsUpdate = true;",
        tick("arrangementVersions") + ";\ninstanceMatrix.needsUpdate = true;");
    if (kind === "slot") {
      mark("exception.sample(t)", "(" + tick("slotSamples") + ", exception.sample(t))");
      const fields = ["x", "y", "z", "facingOffsetDeg"];
      const values = ["offset.x", "offset.y", "offset.z", "facingOffsetDeg"];
      const snapshot = code.has("placement.tiltX");
      const comparisons = [
        "placement.present !== state.present",
        ...fields.map((key, index) => snapshot
          ? "!Object.is(placement." + key + ", state." + values[index] + ")"
          : "placement." + key + " !== state." + values[index]),
        ...(snapshot ? ["x", "y", "z", "w"].map((axis) =>
          "!Object.is(placement.tilt" + axis.toUpperCase() + ", state.tilt?." + axis + ")")
          : ["placement.tilt !== state.tilt"]),
      ];
      for (const part of comparisons)
        mark(part, "(" + tick("slotComparisons") + ", " + part + ")");
      mark("placement = {", tick("placementSnapshots") + ";\nplacement = {");
      mark("mesh.instanceMatrix.needsUpdate = true;",
        tick("slotVersions") + ";\nmesh.instanceMatrix.needsUpdate = true;");
      mark("mesh.instanceMatrix.addUpdateRange(index * 16, 16);",
        tick("slotRanges") + ";\nmesh.instanceMatrix.addUpdateRange(index * 16, 16);");
      if (snapshot) mark("tier.boundingSphere = null;",
        tick("tierBoundsInvalidations") + ";\ntier.boundingSphere = null;");
    }
    files.add(file);
    return code.finish() + '\nimport * as frameChannel from "node:diagnostics_channel";\n' +
      'const frameProbe = frameChannel.channel("automovie.benchmark.owner");\n';
  }
  return {
    instrument,
    finish() {
      for (const name of sites.keys())
        assert(files.has(root + name), "Missing formation source " + name);
      return { formations: true };
    },
  };
}
