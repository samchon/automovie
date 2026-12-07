import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel } from "@automovie/interface";

import { surfaceGraphicImageKey } from "./surfaceGraphicImageKey";

function model(images: IAutoMovieModel["images"]): IAutoMovieModel {
  return {
    id: "m1",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
    ...(images === undefined ? {} : { images }),
  };
}

describe("surfaceGraphicImageKey", (): void => {
  test("keys an asset the model embeds under that model", (): void => {
    assert.equal(
      surfaceGraphicImageKey(
        model([{ id: "skin", mimeType: "image/png", data: "" }]),
        "skin",
      ),
      "model:m1:skin",
    );
  });

  test("keys any other asset by its id alone, with or without model images", (): void => {
    assert.equal(
      surfaceGraphicImageKey(
        model([{ id: "skin", mimeType: "image/png", data: "" }]),
        "sky",
      ),
      "asset:sky",
    );
    assert.equal(surfaceGraphicImageKey(model(undefined), "sky"), "asset:sky");
  });
});
