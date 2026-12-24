import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { resolvePhotoParameters } from "./resolvePhotoParameters";

type Admission = IAutoMovieResult<Photo.IAdmission, IAutoMovieHumanError, Photo.IAdmission | null>;

const finding: IAutoMovieHumanError = {
  domain: "human", kind: "measurement", severity: "error", path: "$input.body.anatomy.stature",
  value: 9, expected: "A stature people have.", reason: "Out of range.", fix: "Correct the stature.",
};
const head = {} as IAutoMovieHumanHeadIdentity;
const mended: IAutoMovieHumanParameters = { body: { anatomy: { stature: 2 } }, head };
const measures = {} as IAutoMovieHumanBodyMeasures;

/** A Human that admits everything alike and measures only the record it mended. */
function human(admission: Admission): Photo.IHuman<never> {
  return {
    AutoMovieHumanParameters: {
      admit: (): Admission => admission,
      decode: (): Admission => admission,
      resolve: (): never => assert.fail("No prior was given."),
    },
    AutoMovieHumanBodyAnatomy: {
      resolve(input: IAutoMovieHumanParameters): IAutoMovieHumanBodyMeasures {
        assert.equal(input, mended);
        return measures;
      },
    },
  };
}

describe("resolvePhotoParameters", (): void => {
  const author: Photo.IAdmission = { parameters: mended, identity: "mended" };
  const inputs: readonly (Photo.IResolution | string)[] = [{ baseline: { head } }, "{}"];

  test("previews the record Human mended together with its findings", (): void => {
    for (const input of inputs)
      assert.deepEqual(resolvePhotoParameters(input, human({ success: false, value: author, errors: [finding] })), {
        success: false, value: { parameters: mended, author, measures }, errors: [finding],
      });
  });

  test("has no preview where Human admits nothing", (): void => {
    for (const input of inputs)
      assert.deepEqual(resolvePhotoParameters(input, human({ success: false, value: null, errors: [finding] })), {
        success: false, value: null, errors: [finding],
      });
  });
});
