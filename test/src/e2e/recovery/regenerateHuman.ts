import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import type { IRegeneration } from "./IRegeneration";

/** Regenerate registered polygon coordinates directly from the saved measurements. */
export function regenerateHuman(
  { parameters }: AutoMovieHumanParameters.IAdmission, exportRig: boolean = false,
): IRegeneration {
  // Unscaled photo identities omit stature in the saved record; supply a fixed
  // trial stature only for compiler rig regeneration while returning parameters unchanged.
  // @todo Waits for `recovery` to return an estimated height, marked as an estimate,
  //   for a photo without a scale. Then the record compiles as it is and this goes.
  const compiled = parameters.body.anatomy.stature === undefined
    ? {
        ...parameters,
        body: {
          ...parameters.body,
          anatomy: { ...parameters.body.anatomy, stature: 1629 },
        },
      }
    : parameters;
  const input: IAutoMovieHumanInput = {
    type: "human",
    id: "subject",
    parameters: compiled,
    location: { file: "regenerateHuman.ts", line: 16, column: 3 },
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const body = compiler.model.product(input, { type: "humanoid" });
    if (!body.success) assert.fail(JSON.stringify(body.errors));
    const rest = compiler.model.product(input, { type: "polygonModules" });
    if (!rest.success) assert.fail(JSON.stringify(rest.errors));
    const parts: Record<string, number[]> = {};
    const rig: IRegeneration["rig"] = exportRig
      ? { skeleton: body.value.skeleton, modules: {}, bent: {} }
      : undefined;
    for (const { bone, carrier, positions, indices } of rest.value) {
      assert.ok(!Object.hasOwn(parts, bone), bone);
      parts[bone] = [...positions];
      if (rig) rig.modules[bone] = { carrier, indices: [...indices] };
    }
    if (rig) {
      const bent = compiler.model.product(input, {
        type: "polygonModules",
        pose: {
          skeleton: rig.skeleton.id,
          root: null,
          joints: [
            { bone: "leftLowerArm", flexion: 90, abduction: null, twist: null },
          ],
        },
      });
      if (!bent.success) assert.fail(JSON.stringify(bent.errors));
      assert.equal(bent.value.length, rest.value.length);
      for (const [index, posed] of bent.value.entries()) {
        const bind: IAutoMovieModelProducts.IPolygonModule = rest.value[index]!;
        assert.equal(posed.bone, bind.bone);
        assert.equal(posed.carrier, bind.carrier);
        assert.deepEqual(posed.indices, bind.indices);
        assert.equal(posed.positions.length, bind.positions.length);
        rig.bent[posed.bone] = [...posed.positions];
      }
    }
    const { joints } = body.value;
    const spine = joints.find(({ bone }) => bone === "spine");
    const chest = joints.find(({ bone }) => bone === "chest");
    assert.ok(spine && chest);
    return {
      parameters,
      joints: joints.flatMap((joint) => joint.position),
      spineHeight: spine.position[1],
      chestHeight: chest.position[1],
      parts,
      rig,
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
    return regenerateHuman(
      admitted.value,
      admitted.value.parameters.body.anatomy.stature !== undefined,
    );
  });
  process.stdout.write(JSON.stringify(restored));
}
