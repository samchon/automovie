import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieAdmissionError,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryHumanPhoto, AutoMovieRecoveryPhoto } from "../../index";
import type * as autoMovieRecoveryHumanPhoto from "../../photo/AutoMovieRecoveryHumanPhoto";
import { createPhotoHead } from "../test/createPhotoHead";
import { RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS } from "./RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS";
import { resolvePhotoParameters } from "./resolvePhotoParameters";

type Admission = IAutoMovieResult<
  autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IAdmission,
  IAutoMovieAdmissionError<"human">,
  autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IAdmission | null
>;

const finding: IAutoMovieAdmissionError<"human"> = {
  domain: "human", kind: "measurement", severity: "error", path: "$input.body.anatomy.stature",
  value: 9, expected: "A stature people have.", reason: "Out of range.", fix: "Correct the stature.",
};
const head = {} as IAutoMovieHumanHeadIdentity;
const mended: IAutoMovieHumanParameters = { body: { anatomy: { stature: 2 } }, head };
const measures = {} as IAutoMovieHumanBodyMeasures;

/** A Human that admits everything alike and measures only the record it mended. */
function human(admission: Admission): autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IHuman<never> {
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
  const author: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IAdmission = { parameters: mended, identity: "mended" };
  const inputs: readonly (autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IResolution | string)[] = [{ baseline: { head } }, "{}"];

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
    const known: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IHuman<never> = {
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
    const input: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IResolution = {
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

    const scaled: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IResolution = { ...input, measurement: { ...input.measurement!, anatomy: { stature: 1700 } } };
    assert.equal(resolvePhotoParameters(scaled, known).value?.assumed, undefined);
  });

  test("preserves partial products, warnings and ordered findings across both Recovery entries for valid, repaired, unavailable and reordered inputs", (): void => {
    const entries: readonly { readonly resolve: typeof AutoMovieRecoveryHumanPhoto.resolve }[] = [
      AutoMovieRecoveryHumanPhoto,
      AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto,
    ];
    assert.equal(AutoMovieRecoveryHumanPhoto.resolve, AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto.resolve);

    interface ITestEstimate {
      readonly observed: Readonly<IAutoMovieHumanBodyAnatomy>;
      readonly prior: IAutoMovieHumanSurveyPrior | null;
      readonly identity: string;
    }

    type TestPreviewResult = IAutoMovieResult<
      autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IPreview<ITestEstimate>,
      IAutoMovieAdmissionError<"human">,
      autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IPreview<ITestEstimate> | null
    >;

    function findingPaths(
      findings: readonly IAutoMovieAdmissionError<"human">[] | undefined,
    ): string[] | undefined {
      return findings?.map(
        (item: IAutoMovieAdmissionError<"human">): string => item.path,
      );
    }

    function makeFinding(
      path: string,
      value: unknown,
      reason: string,
      severity: "error" | "warning" = "error",
      kind: "syntax" | "measurement" | "constraint" = "measurement",
    ): IAutoMovieAdmissionError<"human"> {
      return {
        domain: "human",
        kind,
        severity,
        path,
        value,
        expected: "Admitted human measurement.",
        reason,
        fix: "Correct the parameter.",
      };
    }

    // Faithful Human adapter matching AutoMovieHumanParameters declaration-order findings,
    // mended partial products, warnings, and unavailable null products.
    function createRealisticHuman(options?: {
      readonly failOnScaledStature?: boolean;
      readonly toldOnlyErrorWhenNoStature?: boolean;
      readonly ageReasonFollowsStature?: boolean;
    }): autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IHuman<ITestEstimate> {
      function evaluateAnatomy(
        input: IAutoMovieHumanParameters,
        prior?: IAutoMovieHumanSurveyPrior,
      ): {
        readonly mended: IAutoMovieHumanParameters;
        readonly errors: IAutoMovieAdmissionError<"human">[];
        readonly warnings: IAutoMovieAdmissionError<"human">[];
        readonly unavailable: boolean;
      } {
        const errors: IAutoMovieAdmissionError<"human">[] = [];
        const warnings: IAutoMovieAdmissionError<"human">[] = [];
        const rawAnatomy: Record<string, unknown> = {
          ...(input.body.anatomy as Record<string, unknown>),
        };
        const mendedAnatomy: Record<string, unknown> = {};
        let unavailable: boolean = false;

        // 1. Body fields in strict declaration order (invariant under input key order).
        for (const field of RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS) {
          const val: unknown = rawAnatomy[field];
          if (val === undefined) continue;
          if (field === "sex") {
            mendedAnatomy[field] = val;
            continue;
          }
          if (typeof val !== "number" || val <= 0) {
            errors.push(makeFinding(`$.body.anatomy.${field}`, val, "Nonpositive body measure."));
            mendedAnatomy[field] = field === "stature" ? 1650 : 300;
          } else {
            mendedAnatomy[field] = val;
            if (val > 2400)
              warnings.push(makeFinding(`$.body.anatomy.${field}`, val, "Unusual body measure.", "warning"));
          }
        }
        if (options?.failOnScaledStature && rawAnatomy["stature"] !== undefined) {
          errors.push(makeFinding("$.body.anatomy.stature", rawAnatomy["stature"], "Scaled stature rejected."));
          unavailable = true;
        }
        if (options?.toldOnlyErrorWhenNoStature && rawAnatomy["stature"] === undefined) {
          errors.push(makeFinding("$.body.anatomy", null, "Unscaled body requires reference check."));
        }
        if (rawAnatomy["stature"] === undefined && prior !== undefined) {
          warnings.push(makeFinding("$.prior", prior, "Survey prior applied without stature.", "warning"));
        }

        // 2. Prior findings come after body and before head.
        if (prior !== undefined && prior.ageYears !== undefined && (prior.ageYears < 17 || prior.ageYears > 58)) {
          const reason: string = options?.ageReasonFollowsStature && rawAnatomy["stature"] === undefined
            ? "Age outside survey range without stature."
            : "Age outside survey range.";
          warnings.push(makeFinding("$.prior.ageYears", prior.ageYears, reason, "warning"));
        }

        // 3. Head findings come after body and prior.
        const mendedHead: IAutoMovieHumanHeadIdentity = structuredClone(input.head);
        if (mendedHead.faceWidth <= 0) {
          errors.push(makeFinding("$.head.faceWidth", mendedHead.faceWidth, "Nonpositive face width."));
          mendedHead.faceWidth = 140;
        }

        // 4. Undeclared body keys in UTF-16 order.
        const declared = new Set<string>(RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS);
        const extraKeys: string[] = Object.keys(rawAnatomy)
          .filter((k) => !declared.has(k))
          .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0));
        for (const extra of extraKeys)
          errors.push(makeFinding(`$.body.anatomy.${extra}`, rawAnatomy[extra], "Undeclared field.", "error", "syntax"));

        const mended: IAutoMovieHumanParameters = {
          body: { anatomy: mendedAnatomy as IAutoMovieHumanBodyAnatomy },
          head: mendedHead,
        };
        return { mended, errors, warnings, unavailable };
      }

      function resolveMeasures(input: IAutoMovieHumanParameters): IAutoMovieHumanBodyMeasures {
        return {
          stature: 1650,
          chestBreadth: 310,
          waistHeight: 990,
          ...input.body.anatomy,
        } as IAutoMovieHumanBodyMeasures;
      }

      return {
        AutoMovieHumanParameters: {
          admit(input: IAutoMovieHumanParameters): Admission {
            const { mended, errors, warnings, unavailable } = evaluateAnatomy(input);
            const beside = warnings.length ? { warnings } : {};
            if (unavailable) return { success: false, value: null, errors, ...beside };
            const admitted: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IAdmission = {
              parameters: mended,
              identity: JSON.stringify(mended),
            };
            return errors.length === 0
              ? { success: true, value: admitted, ...beside }
              : { success: false, value: admitted, errors, ...beside };
          },
          decode(text: string): Admission {
            try {
              const parsed: unknown = JSON.parse(text);
              if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
                return {
                  success: false,
                  value: null,
                  errors: [makeFinding("$", parsed, "Expected object document.", "error", "syntax")],
                };
              }
              return this.admit(parsed as IAutoMovieHumanParameters);
            } catch {
              return {
                success: false,
                value: null,
                errors: [makeFinding("$", text, "Malformed JSON document.", "error", "syntax")],
              };
            }
          },
          resolve(
            input: IAutoMovieHumanParameters,
            prior: IAutoMovieHumanSurveyPrior,
          ): IAutoMovieResult<
            autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IPreview<ITestEstimate>,
            IAutoMovieAdmissionError<"human">,
            autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IPreview<ITestEstimate> | null
          > {
            const { mended, errors, warnings, unavailable } = evaluateAnatomy(input, prior);
            const beside = warnings.length ? { warnings } : {};
            if (unavailable) return { success: false, value: null, errors, ...beside };
            const authorRecord: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IAdmission = {
              parameters: mended,
              identity: JSON.stringify(mended),
            };
            const previewVal: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IPreview<ITestEstimate> = {
              author: authorRecord,
              parameters: mended,
              measures: resolveMeasures(mended),
              estimate: {
                observed: mended.body.anatomy,
                prior,
                identity: JSON.stringify({ observed: mended.body.anatomy, prior }),
              },
            };
            return errors.length === 0
              ? { success: true, value: previewVal, ...beside }
              : { success: false, value: previewVal, errors, ...beside };
          },
        },
        AutoMovieHumanBodyAnatomy: {
          resolve: resolveMeasures,
        },
      };
    }

    const baseHead: IAutoMovieHumanHeadIdentity = createPhotoHead();
    const prior: IAutoMovieHumanSurveyPrior = {
      type: "mass",
      massKg: 65,
      ageYears: 65,
    };

    // Relative measurement in canonical order vs reordered fields & 3-view ratios.
    const relativeCanonical: IAutoMovieRecoveryHumanPhotoMeasurement = {
      anatomy: {},
      fields: [
        {
          type: "relative",
          field: "chestBreadth",
          ratios: [
            { view: 0, to: "stature", ratio: 0.18, source: "detected" },
            { view: 1, to: "stature", ratio: 0.21, source: "detected" },
            { view: 2, to: "stature", ratio: 0.19, source: "detected" },
          ],
        },
        {
          type: "relative",
          field: "waistHeight",
          ratios: [
            { view: 0, to: "stature", ratio: 0.6, source: "detected" },
            { view: 1, to: "stature", ratio: 0.62, source: "detected" },
          ],
        },
      ],
      defaulted: [],
    };
    const relativeReordered: IAutoMovieRecoveryHumanPhotoMeasurement = {
      anatomy: {},
      fields: [
        {
          type: "relative",
          field: "waistHeight",
          ratios: [
            { view: 1, to: "stature", ratio: 0.62, source: "detected" },
            { view: 0, to: "stature", ratio: 0.6, source: "detected" },
          ],
        },
        {
          type: "relative",
          field: "chestBreadth",
          ratios: [
            { view: 2, to: "stature", ratio: 0.19, source: "detected" },
            { view: 0, to: "stature", ratio: 0.18, source: "detected" },
            { view: 1, to: "stature", ratio: 0.21, source: "detected" },
          ],
        },
      ],
      defaulted: [],
    };

    const expectedAssumedFields: AutoMovieRecoveryHumanPhotoField[] = [
      "chestBreadth",
      "waistHeight",
    ];

    for (const entry of entries) {
      const realistic: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IHuman<ITestEstimate> = createRealisticHuman();

      // 1. Valid domain with survey prior + warnings: both told-only warning and scaled output survive!
      const validCanonical: TestPreviewResult = entry.resolve(
        { baseline: { head: baseHead }, measurement: relativeCanonical, prior },
        realistic,
      );
      const validReordered: TestPreviewResult = entry.resolve(
        { baseline: { head: baseHead }, measurement: relativeReordered, prior },
        realistic,
      );
      assert.ok(validCanonical.success);
      assert.deepEqual(validCanonical.value.assumed, {
        stature: 1650,
        fields: expectedAssumedFields,
      });
      // Told-only prior warning ("Survey prior applied without stature.") AND age warning are both preserved.
      assert.deepEqual(findingPaths(validCanonical.warnings), [
        "$.prior",
        "$.prior.ageYears",
      ]);
      // Reordered fields & ratios produce bit-for-bit identical output, assumed fields, and warnings.
      assert.deepEqual(validReordered, validCanonical);

      // A warning at the assumed height replaces the one that the same site got
      // without a height. A site that only the unscaled pass names keeps its own.
      const followed: TestPreviewResult = entry.resolve(
        { baseline: { head: baseHead }, measurement: relativeCanonical, prior },
        createRealisticHuman({ ageReasonFollowsStature: true }),
      );
      assert.deepEqual(followed.warnings?.map(({ path, reason }) => [path, reason]), [
        ["$.prior", "Survey prior applied without stature."],
        ["$.prior.ageYears", "Age outside survey range."],
      ]);
      // With nothing at the assumed height, the shown parameters are the unscaled
      // ones, and its warning stays beside the others.
      const unscaledShown: TestPreviewResult = entry.resolve(
        { baseline: { head: baseHead }, measurement: relativeCanonical, prior },
        createRealisticHuman({ ageReasonFollowsStature: true, failOnScaledStature: true }),
      );
      assert.ok(unscaledShown.warnings?.some(({ reason }) => reason === "Age outside survey range without stature."));

      // 2. Invalid/repaired fields (partial product): alone vs combined & reordered inputs preserve exact Human order and no duplicates.
      const invalidHead: IAutoMovieHumanHeadIdentity = { ...baseHead, faceWidth: -10 };
      const headOnly: TestPreviewResult = entry.resolve(
        { baseline: { head: invalidHead }, prior },
        realistic,
      );
      assert.ok(!headOnly.success);
      assert.ok(headOnly.value !== null);
      assert.equal(headOnly.value.parameters.head.faceWidth, 140);
      assert.deepEqual(findingPaths(headOnly.errors), ["$.head.faceWidth"]);

      const badBodyCanonical: IAutoMovieRecoveryHumanPhotoMeasurement = {
        anatomy: { chestBreadth: -5, waistHeight: -2 },
        fields: relativeCanonical.fields,
        defaulted: [],
      };
      const badBodyReordered: IAutoMovieRecoveryHumanPhotoMeasurement = {
        anatomy: { waistHeight: -2, chestBreadth: -5 },
        fields: relativeReordered.fields,
        defaulted: [],
      };
      const combinedCanonical: TestPreviewResult = entry.resolve(
        { baseline: { head: invalidHead }, measurement: badBodyCanonical, prior },
        realistic,
      );
      const combinedReordered: TestPreviewResult = entry.resolve(
        { baseline: { head: invalidHead }, measurement: badBodyReordered, prior },
        realistic,
      );
      assert.ok(!combinedCanonical.success);
      assert.ok(combinedCanonical.value !== null);
      // Declaration order: body errors first, then head error (no duplicate $.head.faceWidth across told/scaled!).
      assert.deepEqual(findingPaths(combinedCanonical.errors), [
        "$.body.anatomy.chestBreadth",
        "$.body.anatomy.waistHeight",
        "$.head.faceWidth",
      ]);
      assert.deepEqual(combinedReordered, combinedCanonical);

      // 3. Told-only error must NEVER be silently cleared when scaled succeeds!
      const toldOnlyHuman: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IHuman<ITestEstimate> = createRealisticHuman({
        toldOnlyErrorWhenNoStature: true,
      });
      const toldOnlyResult: TestPreviewResult = entry.resolve(
        { baseline: { head: baseHead }, measurement: relativeCanonical, prior },
        toldOnlyHuman,
      );
      assert.ok(!toldOnlyResult.success);
      assert.ok(toldOnlyResult.value !== null);
      assert.deepEqual(findingPaths(toldOnlyResult.errors), ["$.body.anatomy"]);
      assert.deepEqual(toldOnlyResult.value.assumed, {
        stature: 1650,
        fields: expectedAssumedFields,
      });

      // 4. Unavailable product:
      // 4a. Malformed JSON document -> unavailable null product with syntax finding.
      const unavailableDoc: TestPreviewResult = entry.resolve("{not-json", realistic);
      assert.ok(!unavailableDoc.success);
      assert.equal(unavailableDoc.value, null);
      assert.deepEqual(findingPaths(unavailableDoc.errors), ["$"]);

      // 4b. Reordered valid/repaired JSON keys -> identical mended partial product and ordered findings.
      const docA: string = JSON.stringify({
        body: { anatomy: { waistHeight: -1, chestBreadth: -2, zExtra: 1, aExtra: 2 } },
        head: invalidHead,
      });
      const docB: string = JSON.stringify({
        head: invalidHead,
        body: { anatomy: { aExtra: 2, chestBreadth: -2, zExtra: 1, waistHeight: -1 } },
      });
      const decodedA: TestPreviewResult = entry.resolve(docA, realistic);
      const decodedB: TestPreviewResult = entry.resolve(docB, realistic);
      assert.ok(!decodedA.success);
      assert.ok(decodedA.value !== null);
      assert.deepEqual(findingPaths(decodedA.errors), [
        "$.body.anatomy.chestBreadth",
        "$.body.anatomy.waistHeight",
        "$.head.faceWidth",
        "$.body.anatomy.aExtra",
        "$.body.anatomy.zExtra",
      ]);
      assert.deepEqual(decodedB, decodedA);

      // 4c. Unavailable scaled product (scaled.value === null) retains surviving partial told.value
      //     AND preserves all scaled + told errors and warnings (never silently drops scaled.errors!).
      const failScaledHuman: autoMovieRecoveryHumanPhoto.AutoMovieRecoveryHumanPhoto.IHuman<ITestEstimate> = createRealisticHuman({
        failOnScaledStature: true,
      });
      const scaledUnavailable: TestPreviewResult = entry.resolve(
        { baseline: { head: invalidHead }, measurement: relativeCanonical, prior },
        failScaledHuman,
      );
      assert.ok(!scaledUnavailable.success);
      assert.ok(scaledUnavailable.value !== null);
      assert.equal(scaledUnavailable.value.assumed, undefined);
      assert.deepEqual(findingPaths(scaledUnavailable.errors), [
        "$.body.anatomy.stature",
        "$.head.faceWidth",
      ]);
      assert.deepEqual(findingPaths(scaledUnavailable.warnings), [
        "$.prior",
        "$.prior.ageYears",
      ]);
    }
  });
});
