import type { IAutoMovieShot } from "@automovie/interface";
import { Group, Material, Mesh, MeshBasicMaterial, Object3D } from "three";

import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderMaterial,
  type IAutoMovieRenderModelObject,
} from "../index";

describe("AutoMovieRenderMaterial", (): void => {
  test("applies shader patches in order and preserves effects before failure", (): void => {
    const state: { rendererState: { owner: string }; edits: string[] } = {
      rendererState: { owner: "caller" },
      edits: [],
    };
    const callerState: { owner: string } = state.rendererState;
    AutoMovieRenderMaterial.applyShaderPatches(
      [
        {
          apply: (program: typeof state): void => {
            assert.equal(
              program === state && program.rendererState === callerState,
              true,
              "first operation receives the complete input",
            );
            program.edits.push("first");
          },
        },
        {
          apply: (program: typeof state): void => {
            assert.deepEqual(
              program.edits,
              ["first"],
              "second operation sees the preceding edit",
            );
            program.edits.push("second");
          },
        },
      ],
      state,
    );
    assert.deepEqual(
      state.edits,
      [
      "first",
      "second",
    ],
      "registration order is retained",
    );
    AutoMovieRenderMaterial.applyShaderPatches([], state);
    assert.equal(
      state.rendererState === callerState,
      true,
      "an empty list preserves caller state identity",
    );
    assert.deepEqual(
      state.edits,
      [
      "first",
      "second",
    ],
      "an empty list adds no edit",
    );

    const failure: Error = new Error("caller operation failed");
    let caught: unknown;
    try {
      AutoMovieRenderMaterial.applyShaderPatches(
        [
          {
            apply: (program: typeof state): void => {
              program.edits.push("before failure");
            },
          },
          {
            apply: (program: typeof state): never => {
              program.edits.push("failing operation");
              throw failure;
            },
          },
          {
            apply: (program: typeof state): void => {
              program.edits.push("unreachable successor");
            },
          },
        ],
        state,
      );
    } catch (error) {
      caught = error;
    }
    assert.equal(caught === failure, true, "the original error propagates");
    assert.deepEqual(
      state.edits,
      ["first", "second", "before failure", "failing operation"],
      "failure retains prior edits and stops successors",
    );
  });

  test("resolves every practical surface before assigning any material", (): void => {
    const initial: Material = new MeshBasicMaterial();
    const active: Material = new MeshBasicMaterial();
    const panel: Mesh = new Mesh(undefined, initial);
    const frame: Mesh = new Mesh(undefined, initial);
    const parts: ReadonlyMap<string, Object3D> = new Map([
      ["panel", panel],
      ["frame", frame],
      ["alias", panel],
    ]);
    const model: IAutoMovieRenderModelObject = {
      object: new Group(),
      parts,
      bones: new Map(),
    };
    const original: IAutoMovieShot = {
      id: "shot",
      name: null,
      scene: "set",
      camera: "fixed",
      cameraMotion: null,
      duration: 1,
      performances: [],
      objectMotions: [],
      practicalSurfaces: [
        {
          node: "display",
          part: "panel",
          keys: [
            { time: 0, material: "idle" },
            { time: 0.5, material: "active" },
          ],
        },
      ],
    };
    function resolveNode(id: string): IAutoMovieRenderModelObject | undefined {
      return id === "display" ? model : undefined;
    }
    function resolveMaterial(
      _node: string,
      _part: string,
      id: string,
    ): Material | undefined {
      return id === "active" ? active : id === "idle" ? initial : undefined;
    }
    AutoMovieRenderMaterial.applyPracticalSurfaceMaterials(
      original,
      0.5,
      resolveNode,
      resolveMaterial,
    );
    assert.equal(
      panel.material === active && frame.material === initial,
      true,
      "only the tracked part receives the prepared reference",
    );

    const demanded: IAutoMovieShot = {
      ...original,
      practicalSurfaces: [
        { node: "display", part: "panel", keys: [{ time: 0, material: "idle" }] },
        {
          node: "display",
          part: "frame",
          keys: [{ time: 0, material: "missing" }],
        },
      ],
    };
    assert.equal(
      throwsError(
        () =>
          AutoMovieRenderMaterial.applyPracticalSurfaceMaterials(
            demanded,
            0.5,
            resolveNode,
            resolveMaterial,
          ),
        ['part "frame"', 'material "missing"'],
      ),
      true,
      "later material is refused by name",
    );
    assert.equal(
      panel.material === active && frame.material === initial,
      true,
      "the earlier candidate was not published",
    );

    const aliases: IAutoMovieShot = {
      ...original,
      practicalSurfaces: [
        { node: "display", part: "panel", keys: [{ time: 0, material: "idle" }] },
        {
          node: "display",
          part: "alias",
          keys: [{ time: 0, material: "active" }],
        },
      ],
    };
    assert.equal(
      throwsError(
        () =>
          AutoMovieRenderMaterial.applyPracticalSurfaceMaterials(
            aliases,
            0.5,
            resolveNode,
            resolveMaterial,
          ),
        "no distinct single-material mesh",
      ),
      true,
      "duplicate native target is refused",
    );
    assert.equal(
      panel.material === active,
      true,
      "duplicate target leaves prior material",
    );
    assert.equal(
      throwsError(
        () =>
          AutoMovieRenderMaterial.applyPracticalSurfaceMaterials(
            original,
            1,
            (): never => {
              throw new Error("lookup called");
            },
            resolveMaterial,
          ),
        "inside the shot",
      ),
      true,
      "shot end is excluded",
    );
  });
});
