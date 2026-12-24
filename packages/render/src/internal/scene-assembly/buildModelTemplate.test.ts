import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createModel } from "../test/engine/createModel";
import { primitivePart } from "../test/engine/primitivePart";
import type { IModelTemplate } from "./IModelTemplate";
import type { IOwnedResource } from "./IOwnedResource";
import { buildModelTemplate } from "./buildModelTemplate";

test("repeated parts are drawn from one geometry and stay parts of their own", (): void => {
  const parts: IAutoMovieModelPart[] = [
    primitivePart("post-0", { type: "box", width: 1, height: 2, depth: 1 }),
    primitivePart("rail", { type: "box", width: 3, height: 1, depth: 1 }),
    primitivePart("post-1", { type: "box", width: 1, height: 2, depth: 1 }),
  ];
  const owned: IOwnedResource[] = [];
  const template: IModelTemplate = buildModelTemplate(
    { ...createModel(), parts },
    undefined,
    (resource) => {
      owned.push(resource);
      return resource;
    },
  );
  const [post, rail, other] = template.parts;
  assert.equal(other!.geometry, post!.geometry);
  assert.notEqual(rail!.geometry, post!.geometry);
  assert.deepEqual(template.parts.map(({ part }) => part), parts);
  // Two geometries and one material.
  assert.equal(owned.length, 3);
  for (const resource of owned) resource.dispose();
});
