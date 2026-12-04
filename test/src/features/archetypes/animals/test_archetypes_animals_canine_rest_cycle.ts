import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadrupedRest,
  AutoMovieArchetypeRefusal,
  type AutoMovieArchetypeQuadrupedBody,
  type AutoMovieArchetypeQuadrupedRestPlan,
} from "@automovie/archetypes";
import assert from "node:assert/strict";

/**
 * Plans a dog's sternal-rest cycle and refuses dimensions and controls outside
 * their domains.
 *
 * Scenarios:
 *
 * 1. A nonpositive dog mass and each nonpositive collar dimension refuse on their
 *    fields.
 * 2. The authored down, hold and up phases give their event seconds, keep the four
 *    footprints and allow a zero hold.
 * 3. A zero clock phase, a negative hold, a right-angle pitch, a tail beyond a
 *    half turn and a fold beyond a right angle refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the dog dimension refusals, the rest-clock domain and retained four-foot support.
 * @evidence contracts/development/testing.md#behavioral-verification Calls both public owners with out-of-domain inputs. Samples the same valid dog at authored event times and checks the actual feet, belly support and phase.
 * @evidence contracts/development/testing.md#independent-expectations Names each rejected field explicitly. The two-second down/up phases and one-second hold give event seconds 2, 3, 3 and 5. Four retained X/Z footprints distinguish pose preservation from compounding later samples.
 */
export function test_archetypes_animals_canine_rest_cycle(): void {
  const dog = AutoMovieArchetypeDog.create({
    mass: 22,
    cohort: "pet",
    tempo: 0,
  });
  const collar = {
    width: 0.02,
    thickness: 0.003,
    leadLength: 0.6,
    leadRadius: 0.004,
  };
  assert.throws(() => AutoMovieArchetypeDog.create({ mass: 0 }), {
    name: "AutoMovieArchetypeRefusal",
    axis: "mass",
  });
  for (const key of ["width", "thickness", "leadLength", "leadRadius"] as const)
    assert.throws(
      () =>
        AutoMovieArchetypeDog.create({
          mass: 22,
          collar: { ...collar, [key]: 0 },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.axis === `collar.${key}`,
    );
  const params: AutoMovieArchetypeQuadrupedRestPlan.IParams = {
    floorY: 0,
    loweringSeconds: 2,
    restingSeconds: 1,
    risingSeconds: 2,
    restPitch: 0,
    tailDirection: -90,
    folded: {
      fore: { thirdDegrees: -120, fourthDegrees: -50 },
      hind: { thirdDegrees: -95, fourthDegrees: 80 },
    },
    windows: {
      body: { startShare: 0, endShare: 1 },
      fore: { startShare: 0, endShare: 1 },
      hind: { startShare: 0, endShare: 1 },
    },
    parts: dog.parts.map(
      ({ id }): AutoMovieArchetypeQuadrupedBody.Bone | undefined => {
        if (id === "withers") return "trunk";
        if (id === "leftEar" || id === "rightEar") return "head";
        return undefined;
      },
    ),
    contacts: [],
  };
  const clipped = AutoMovieArchetypeQuadrupedRest.plan(dog, params);
  assert.equal(clipped.duration, 5);
  assert.deepEqual(clipped.events, {
    bellyOn: 2,
    riseStart: 3,
    bellyOff: 3,
    standing: 5,
  });
  const stand = clipped.sample(5);
  const hold = clipped.sample(2.5);
  assert.equal(hold.bellySupported, true);
  assert.equal(stand.bellySupported, false);
  assert.equal(hold.feet.size, 4);
  assert.deepEqual(
    [...hold.feet].map(([limb, foot]) => [limb, foot.x, foot.z]),
    [...stand.feet].map(([limb, foot]) => [limb, foot.x, foot.z]),
  );
  const noHold = AutoMovieArchetypeQuadrupedRest.plan(dog, {
    ...params,
    restingSeconds: 0,
  });
  assert.equal(noHold.duration, 4);
  assert.equal(noHold.sample(2).phase, "rising");

  const refused: readonly Partial<AutoMovieArchetypeQuadrupedRestPlan.IParams>[] =
    [
      { loweringSeconds: 0 },
      { restingSeconds: -1 },
      { risingSeconds: 0 },
      { restPitch: 90 },
      { tailDirection: 181 },
      {
        folded: {
          ...params.folded,
          hind: { thirdDegrees: -95, fourthDegrees: 90 },
        },
      },
    ];
  for (const change of refused)
    assert.throws(
      () => AutoMovieArchetypeQuadrupedRest.plan(dog, { ...params, ...change }),
      RangeError,
      Object.keys(change).join(", "),
    );
}
