import type { IAutoMovieModel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { surfaceGraphicImageKey } from "./surfaceGraphicImageKey";

function model(images: readonly { id: string }[] | undefined): IAutoMovieModel {
  return { id: "m1", images } as unknown as IAutoMovieModel;
}

describe("surfaceGraphicImageKey", (): void => {
  test("keys an asset the model embeds under that model", (): void => {
    assert.equal(surfaceGraphicImageKey(model([{ id: "skin" }]), "skin"), "model:m1:skin");
  });

  test("keys any other asset by its id alone, with or without model images", (): void => {
    assert.equal(surfaceGraphicImageKey(model([{ id: "skin" }]), "sky"), "asset:sky");
    assert.equal(surfaceGraphicImageKey(model(undefined), "sky"), "asset:sky");
  });
});
