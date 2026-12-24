import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanParameters } from "@automovie/human";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { readPolygonFigure } from "../export/readPolygonFigure";
import type { IRegeneration } from "./IRegeneration";

/** Regenerate the polygon figure directly from the saved measurements. A size that no photo told is the likeliest one. */
export function regenerateHuman(
  { parameters }: AutoMovieHumanParameters.IAdmission,
): IRegeneration {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const { body, parts } = readPolygonFigure(compiler, {
      type: "human",
      id: "subject",
      parameters,
    });
    const { joints, skeleton } = body;
    const spine = joints.find(({ bone }) => bone === "spine");
    const chest = joints.find(({ bone }) => bone === "chest");
    assert.ok(spine && chest);
    assert.equal(new Set(parts.map(({ id }) => id)).size, parts.length);
    return {
      parameters,
      joints: joints.flatMap((joint) => joint.position),
      spineHeight: spine.position[1],
      chestHeight: chest.position[1],
      parts: Object.fromEntries(
        parts.map(({ id, positions }) => [id, [...positions]]),
      ),
      rig: {
        skeleton,
        parts: Object.fromEntries(
          parts.map(({ id, carrier, indices }) => [id, { carrier, indices: [...indices] }]),
        ),
      },
    };
  } finally {
    compiler.close();
  }
}

if (require.main === module) {
  const identities: string[] = JSON.parse(readFileSync(0, "utf8"));
  const restored = identities.map((identity: string): IRegeneration => {
    const admitted = AutoMovieHumanParameters.restore(identity);
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
    assert.equal(admitted.value.identity, identity);
    return regenerateHuman(admitted.value);
  });
  process.stdout.write(JSON.stringify(restored));
}
