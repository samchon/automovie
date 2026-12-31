import { nclose } from "@automovie/config";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderParticleProfile } from "../../scene/formation/AutoMovieRenderParticleProfile";
import type { IPreparedParticleTransmittance } from "./IPreparedParticleTransmittance";
import { evaluateParticleTransmittance } from "./evaluateParticleTransmittance";
import { measureParticleCover } from "./measureParticleCover";
import { prepareParticlePlacement } from "./prepareParticlePlacement";
import { prepareParticleTransmittance } from "./prepareParticleTransmittance";
import { prepareParticleTransmittanceState } from "./prepareParticleTransmittanceState";

const CAMERA: IAutoMovieResolvedCamera = {
  position: { x: 0, y: 0, z: 10 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function particle(
  x: number,
  z: number,
  extra: Partial<IAutoMovieEffectParticle> = {},
): IAutoMovieEffectParticle {
  return {
    index: 0,
    position: { x, y: 0, z },
    size: 1,
    opacity: 0.5,
    ageRatio: 0.5,
    velocity: { x: 0, y: 0, z: 0 },
    ...extra,
  };
}

function passed(...particles: IAutoMovieEffectParticle[]): number {
  return prepareParticleTransmittance(CAMERA, particles)({ x: 0, y: 0, z: 0 });
}

describe("prepareParticleTransmittance", (): void => {
  /**
   * The camera stands ten metres from the point and looks at it. Every expected
   * share is a product of `1 - opacity` by hand.
   *
   * Scenarios:
   *
   * 1. Nothing between them passes everything; one particle of half opacity
   *    passes a half and two of them a quarter, in either order.
   * 2. A particle behind the point, behind the camera or beside the line takes
   *    nothing.
   * 3. Half way through its soft rim a particle covers half as much.
   * 4. A settled particle that lies level with the line of sight takes nothing,
   *    and one that faces it takes as much as an airborne one.
   */
  test("the light that passes is the product over the particles a sight line crosses", (): void => {
    assert.equal(passed(), 1);
    assert.ok(nclose(passed(particle(0, 5)), 0.5, 1e-12));
    assert.ok(
      nclose(passed(particle(0, 5), particle(0, 2, { opacity: 0.2 })), 0.4, 1e-12),
    );
    assert.ok(
      nclose(passed(particle(0, 2, { opacity: 0.2 }), particle(0, 5)), 0.4, 1e-12),
    );
    assert.equal(passed(particle(0, -1), particle(0, 11), particle(0.6, 5)), 1);
    assert.ok(nclose(passed(particle(0.39, 5)), 0.75, 1e-12));
    assert.equal(passed(particle(0, 5, { rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } })), 1);
    assert.ok(
      nclose(passed(particle(0, 5, { rotation: { x: 0, y: 0, z: 0, w: 1 } })), 0.5, 1e-12),
    );
  });

  test("a streak covers along its way", (): void => {
    const profile = [{ radius: 0.5, cover: 1 }];
    // One metre wide and three long, across the picture and then up it.
    for (const [velocity, expected] of [[{ x: 20, y: 0, z: 0 }, 0.5], [{ x: 0, y: 20, z: 0 }, 1]] as const)
      assert.ok(nclose(
        prepareParticleTransmittance(CAMERA, [particle(1, 5, { velocity })], profile, { type: "flight", stretch: 0.1 })({ x: 0, y: 0, z: 0 }),
        expected, 1e-12,
      ));
  });

  test("a particle covers by the profile of its recipe", (): void => {
    const point: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
    const hard = prepareParticleTransmittance(CAMERA, [particle(0.39, 5)], [{ radius: 0.4, cover: 1 }]);
    assert.ok(nclose(hard(point), 0.5, 1e-12));
    const ring = prepareParticleTransmittance(CAMERA, [particle(0, 5)], [{ radius: 0.2, cover: 0 }, { radius: 0.3, cover: 1 }]);
    assert.equal(ring(point), 1);
  });

  test("Reject proven particle misses and stop after complete occlusion", (): void => {
    const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const baseProfile: readonly IAutoMovieEffectRecipe.IParticleCover[] = [
      { radius: 0.4, cover: 1 },
    ];

    /** Independent unoptimized reference matching original full-scan law. */
    function referenceTransmittance(
      particles: readonly IAutoMovieEffectParticle[],
      profile: readonly IAutoMovieEffectRecipe.IParticleCover[],
    ): { readonly value: number; readonly profileReads: number } {
      let profileReads: number = 0;
      const countedProfile = new Proxy(profile, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++profileReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const place = prepareParticlePlacement(CAMERA, undefined);
      const sight = {
        x: point.x - CAMERA.position.x,
        y: point.y - CAMERA.position.y,
        z: point.z - CAMERA.position.z,
      };
      let trans: number = 1;
      for (const p of particles) {
        const m: number[] = [];
        place(p, m);
        const shareAxis = (off: number): IAutoMovieVector3 => {
          const sq = m[off]! * m[off]! + m[off + 1]! * m[off + 1]! + m[off + 2]! * m[off + 2]!;
          return { x: m[off]! / sq, y: m[off + 1]! / sq, z: m[off + 2]! / sq };
        };
        const across = shareAxis(0);
        const along = shareAxis(4);
        const normal = shareAxis(8);
        const center = {
          x: p.position.x - CAMERA.position.x,
          y: p.position.y - CAMERA.position.y,
          z: p.position.z - CAMERA.position.z,
        };
        const slope = normal.x * sight.x + normal.y * sight.y + normal.z * sight.z;
        if (slope === 0) continue;
        const reach = (normal.x * center.x + normal.y * center.y + normal.z * center.z) / slope;
        if (reach <= 0 || reach >= 1) continue;
        const mx = sight.x * reach - center.x;
        const my = sight.y * reach - center.y;
        const mz = sight.z * reach - center.z;
        const u = mx * across.x + my * across.y + mz * across.z;
        const v = mx * along.x + my * along.y + mz * along.z;
        trans *= 1 - p.opacity * measureParticleCover(countedProfile, Math.sqrt(u * u + v * v));
      }
      return { value: trans, profileReads };
    }

    for (const count of [8, 16]) {
      // A. Opaque first disc followed by N discs: stops after 1 disc evaluation.
      const behindOpaque: IAutoMovieEffectParticle[] = [
        particle(0, 8, { opacity: 1 }),
        ...Array.from({ length: count }, (_, i: number) =>
          particle(0, 1 + (i * 5) / count, { opacity: 0.5 })),
      ];
      let evalReads: number = 0;
      const countedProfile = new Proxy(baseProfile, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++evalReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const opaqueReader = prepareParticleTransmittance(CAMERA, behindOpaque, countedProfile);
      evalReads = 0;
      const opaqueValue: number = opaqueReader(point);
      const opaqueRef = referenceTransmittance(behindOpaque, baseProfile);
      assert.ok(Object.is(opaqueValue, opaqueRef.value));
      assert.equal(opaqueValue, 0);
      assert.equal(evalReads, 2);
      assert.equal(opaqueRef.profileReads, 2 * (count + 1));

      // B. N missed discs: zero profile/root evaluations on query.
      const missed: IAutoMovieEffectParticle[] = Array.from({ length: count }, (_, i: number) =>
        particle(2 + i * 0.1, 5, { opacity: 0.5 }));
      const missedReader = prepareParticleTransmittance(CAMERA, missed, countedProfile);
      evalReads = 0;
      const missedValue: number = missedReader(point);
      const missedRef = referenceTransmittance(missed, baseProfile);
      assert.ok(Object.is(missedValue, missedRef.value));
      assert.equal(missedValue, 1);
      assert.equal(evalReads, 0);
      assert.equal(missedRef.profileReads, count);
    }

    // C. Rim boundary precision: 1 ULP inside, exact tangent, 1 ULP outside match exact bits.
    const rim: number = 0.4;
    const ulp: number = rim * Number.EPSILON;
    for (const x of [rim - ulp, rim, rim + ulp, 0.2, 0.9]) {
      const list: IAutoMovieEffectParticle[] = [particle(x, 5, { opacity: 0.5 })];
      const got: number = prepareParticleTransmittance(CAMERA, list, baseProfile)(point);
      const expected: number = referenceTransmittance(list, baseProfile).value;
      assert.ok(Object.is(got, expected), `x=${x}: got ${got} vs expected ${expected}`);
    }

    // D. Last-disc attenuation and underflow to 0 match exact bits.
    const lastAttenuated: IAutoMovieEffectParticle[] = [
      particle(2, 5, { opacity: 0.5 }),
      particle(0, 5, { opacity: 0.25 }),
    ];
    assert.ok(
      Object.is(
        prepareParticleTransmittance(CAMERA, lastAttenuated, baseProfile)(point),
        referenceTransmittance(lastAttenuated, baseProfile).value,
      ),
    );
    const underflowing: IAutoMovieEffectParticle[] = Array.from({ length: 1100 }, (_, i: number) =>
      particle(0, 1 + (i % 8) * 0.5, { opacity: 0.5 }));
    const underGot: number = prepareParticleTransmittance(CAMERA, underflowing, baseProfile)(point);
    const underRef: number = referenceTransmittance(underflowing, baseProfile).value;
    assert.ok(Object.is(underGot, underRef));
    assert.equal(underGot, 0);
  });

  test("skips separated half-blocks before slope rejection with exact binary64 parity and zero global cache", (): void => {
    const originCamera: IAutoMovieResolvedCamera = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const movedCamera: IAutoMovieResolvedCamera = {
      position: { x: 4, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const hardProfile: readonly IAutoMovieEffectRecipe.IParticleCover[] = [
      { radius: 0.4, cover: 1 },
    ];
    const rightAim: IAutoMovieVector3 = { x: 8, y: 0, z: -10 };
    const leftAim: IAutoMovieVector3 = { x: -8, y: 0, z: -10 };

    function makeDisc(
      x: number,
      z: number,
      opacity: number = 0.25,
    ): IAutoMovieEffectParticle {
      return {
        index: 0,
        position: { x, y: 0, z },
        size: 1,
        opacity,
        ageRatio: 0.5,
        velocity: { x: 0, y: 0, z: 0 },
      };
    }

    function countVisits(
      state: IPreparedParticleTransmittance,
      point: IAutoMovieVector3,
    ): { readonly value: number; readonly discVisits: number } {
      let discVisits: number = 0;
      const countedDiscs = new Proxy(state.discs, {
        get: (target, key): unknown => {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++discVisits;
          return Reflect.get(target, key, target);
        },
      });
      const value: number = evaluateParticleTransmittance(
        { ...state, discs: countedDiscs },
        point,
      );
      return { value, discVisits };
    }

    // Empty profile and zero-opacity particles prepare zero discs.
    assert.equal(
      prepareParticleTransmittanceState(originCamera, [makeDisc(4, -5)], []).discs.length,
      0,
    );
    assert.equal(
      prepareParticleTransmittanceState(
        originCamera,
        [makeDisc(4, -5, 0)],
        hardProfile,
      ).discs.length,
      0,
    );
    assert.equal(
      AutoMovieRenderParticleProfile.prepareTransmittance(
        originCamera,
        [makeDisc(4, -5, 0)],
        hardProfile,
      )(rightAim),
      1,
    );

    for (const total of [16, 32]) {
      const half: number = total / 2;
      const expectedHalfProduct: number = Math.pow(0.75, half);

      // 1. Ordered halves at x = -4 and x = +4, z = -5: D/2 pre-slope disc visits vs D direct.
      const ordered: IAutoMovieEffectParticle[] = [
        ...Array.from({ length: half }, (): IAutoMovieEffectParticle =>
          makeDisc(-4, -5)),
        ...Array.from({ length: half }, (): IAutoMovieEffectParticle =>
          makeDisc(4, -5)),
      ];
      const publicOrdered = AutoMovieRenderParticleProfile.prepareTransmittance(
        originCamera,
        ordered,
        hardProfile,
      );
      const orderedState: IPreparedParticleTransmittance =
        prepareParticleTransmittanceState(originCamera, ordered, hardProfile);
      const directControlState: IPreparedParticleTransmittance = {
        ...orderedState,
        mask0: 0,
        mask1: 0,
      };
      for (const queryCount of [1, total]) {
        let splitVisits: number = 0;
        let directVisits: number = 0;
        for (let q: number = 0; q < queryCount; ++q) {
          const aim: IAutoMovieVector3 = q % 2 === 0 ? rightAim : leftAim;
          const pubVal: number = publicOrdered(aim);
          const split = countVisits(orderedState, aim);
          const direct = countVisits(directControlState, aim);
          assert.ok(Object.is(pubVal, split.value));
          assert.ok(Object.is(split.value, direct.value));
          assert.ok(nclose(pubVal, expectedHalfProduct, 1e-12));
          splitVisits += split.discVisits;
          directVisits += direct.discVisits;
        }
        assert.equal(splitVisits, queryCount * half);
        assert.equal(directVisits, queryCount * total);
      }

      // 2. Interleaved halves: neither half separates on x, so all D discs are visited with exact parity.
      const interleaved: IAutoMovieEffectParticle[] = Array.from(
        { length: total },
        (_, i: number): IAutoMovieEffectParticle =>
          makeDisc(i % 2 === 0 ? -4 : 4, -5),
      );
      const interleavedState: IPreparedParticleTransmittance =
        prepareParticleTransmittanceState(originCamera, interleaved, hardProfile);
      const interleavedPub = AutoMovieRenderParticleProfile.prepareTransmittance(
        originCamera,
        interleaved,
        hardProfile,
      );
      for (const aim of [rightAim, leftAim]) {
        const split = countVisits(interleavedState, aim);
        const direct = countVisits(
          { ...interleavedState, mask0: 0, mask1: 0 },
          aim,
        );
        assert.ok(Object.is(interleavedPub(aim), split.value));
        assert.ok(Object.is(split.value, direct.value));
        assert.equal(split.discVisits, total);
      }

      // 3. Center cluster (x = 0 shared candidate): never dropped, exact parity on both aims.
      const centered: IAutoMovieEffectParticle[] = Array.from(
        { length: total },
        (): IAutoMovieEffectParticle => makeDisc(0, -5),
      );
      const centeredState: IPreparedParticleTransmittance =
        prepareParticleTransmittanceState(originCamera, centered, hardProfile);
      const centerAim: IAutoMovieVector3 = { x: 0, y: 0, z: -10 };
      for (const aim of [centerAim, rightAim, leftAim]) {
        const split = countVisits(centeredState, aim);
        const direct = countVisits(
          { ...centeredState, mask0: 0, mask1: 0 },
          aim,
        );
        assert.ok(Object.is(split.value, direct.value));
        assert.equal(split.discVisits, total);
      }

      // 4. Opaque hit first in active half: stops after 1 disc visit.
      const opaqueFirst: IAutoMovieEffectParticle[] = [
        makeDisc(-4, -5, 1),
        ...Array.from({ length: half - 1 }, (): IAutoMovieEffectParticle =>
          makeDisc(-4, -5)),
        ...Array.from({ length: half }, (): IAutoMovieEffectParticle =>
          makeDisc(4, -5)),
      ];
      const opaqueState: IPreparedParticleTransmittance =
        prepareParticleTransmittanceState(originCamera, opaqueFirst, hardProfile);
      const opaqueHit = countVisits(opaqueState, leftAim);
      assert.equal(opaqueHit.value, 0);
      assert.equal(opaqueHit.discVisits, 1);

      // 5. Camera moved to x = 4 then restored to origin: full rebuild, no global cache.
      const movedState: IPreparedParticleTransmittance =
        prepareParticleTransmittanceState(movedCamera, ordered, hardProfile);
      const movedDirect: IPreparedParticleTransmittance = {
        ...movedState,
        mask0: 0,
        mask1: 0,
      };
      // At eye x = 4, second half sits at relative x = 0 (unseparated), first half at relative x = -8 (separated).
      assert.equal(movedState.mask1 & 3, 0);
      const straightFromMoved: IAutoMovieVector3 = { x: 4, y: 0, z: -10 };
      const movedRes = countVisits(movedState, straightFromMoved);
      const movedRef = countVisits(movedDirect, straightFromMoved);
      assert.ok(Object.is(movedRes.value, movedRef.value));
      assert.ok(nclose(movedRes.value, expectedHalfProduct, 1e-12));
      assert.equal(movedRes.discVisits, half);

      const restoredState: IPreparedParticleTransmittance =
        prepareParticleTransmittanceState(originCamera, ordered, hardProfile);
      assert.equal(countVisits(restoredState, rightAim).discVisits, half);
      assert.equal(countVisits(restoredState, leftAim).discVisits, half);
    }
  });
});
