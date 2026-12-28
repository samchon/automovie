import type {
  IAutoMovieAdmissionError,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { resolvePhotoParameters } from "./resolvePhotoParameters";

type Admission = IAutoMovieResult<
  Photo.IAdmission,
  IAutoMovieAdmissionError<"human">,
  Photo.IAdmission | null
>;

const finding: IAutoMovieAdmissionError<"human"> = {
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

  test("keeps the proportions of unscaled photos at the height Human expects", (): void => {
    const known: Photo.IHuman<never> = {
      AutoMovieHumanParameters: {
        admit: (parameters: IAutoMovieHumanParameters): Admission => ({
          success: true, value: { parameters, identity: JSON.stringify(parameters.body.anatomy) },
        }),
        decode: (): never => assert.fail("The input is no document."),
        resolve: (): never => assert.fail("No prior was given."),
      },
      AutoMovieHumanBodyAnatomy: {
        resolve: ({ body }: IAutoMovieHumanParameters): IAutoMovieHumanBodyMeasures =>
          ({ stature: 1600, waistHeight: 990, ...body.anatomy }) as IAutoMovieHumanBodyMeasures,
      },
    };
    const input: Photo.IResolution = {
      baseline: { head },
      measurement: {
        anatomy: {},
        fields: [
          {
            type: "relative", field: "waistHeight",
            ratios: [
              { view: 0, to: "stature", ratio: 0.5, source: "detected" },
              { view: 1, to: "stature", ratio: 0.75, source: "detected" },
            ],
          },
          { type: "unresolved", field: "stature", reason: "unscaled" },
        ],
        defaulted: [],
      },
    };
    const result = resolvePhotoParameters(input, known);
    assert.ok(result.success);
    assert.deepEqual(result.value.assumed, { stature: 1600, fields: ["waistHeight"] });
    assert.deepEqual(result.value.parameters.body.anatomy, { stature: 1600, waistHeight: 1000 });
    assert.equal(result.value.measures.waistHeight, 1000);
    // What is saved as told by the photos holds no height.
    assert.deepEqual(result.value.author.parameters.body.anatomy, {});

    const scaled: Photo.IResolution = { ...input, measurement: { ...input.measurement!, anatomy: { stature: 1700 } } };
    assert.equal(resolvePhotoParameters(scaled, known).value?.assumed, undefined);
  });
});
