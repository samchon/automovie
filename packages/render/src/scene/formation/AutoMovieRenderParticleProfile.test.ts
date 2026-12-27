import { nclose } from "@automovie/config";
import type { IAutoMovieEffectParticle, IAutoMovieResolvedCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderParticleProfile } from "../../index";

describe("AutoMovieRenderParticleProfile", (): void => {
  test("fault accepts valid profiles and names every invalid step", (): void => {
    assert.equal(AutoMovieRenderParticleProfile.fault(AutoMovieRenderParticleProfile.DEFAULT), null);
    assert.match(AutoMovieRenderParticleProfile.fault([])!, /no step/u);
    assert.match(AutoMovieRenderParticleProfile.fault([{ radius: 0.6, cover: 1 }])!, /0\.6/u);
    assert.match(AutoMovieRenderParticleProfile.fault([{ radius: 0.2, cover: 1.5 }])!, /1\.5/u);
    assert.match(
      AutoMovieRenderParticleProfile.fault([{ radius: 0.3, cover: 1 }, { radius: 0.2, cover: 0 }])!,
      /Step 1/u,
    );
  });

  test("cover interpolates unrelated profiles on, between and beyond steps", (): void => {
    assert.ok(nclose(AutoMovieRenderParticleProfile.cover(AutoMovieRenderParticleProfile.DEFAULT, 0.39), 0.5, 1e-12));
    assert.equal(AutoMovieRenderParticleProfile.cover(AutoMovieRenderParticleProfile.DEFAULT, 0.6), 0);
    const ring = [{ radius: 0.1, cover: 0 }, { radius: 0.3, cover: 1 }, { radius: 0.5, cover: 0 }];
    assert.equal(AutoMovieRenderParticleProfile.cover(ring, 0.05), 0);
    assert.equal(AutoMovieRenderParticleProfile.cover(ring, 0.3), 1);
    assert.ok(nclose(AutoMovieRenderParticleProfile.cover(ring, 0.2), 0.5, 1e-12));
  });

  test("preparePlacement places camera-facing, rotated, stretched and sight-line particles across unrelated cameras", (): void => {
    const camA: IAutoMovieResolvedCamera = {
      position: { x: 0, y: 0, z: 10 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const camB: IAutoMovieResolvedCamera = {
      position: { x: 10, y: 0, z: 0 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
    const base: IAutoMovieEffectParticle = {
      index: 0,
      position: { x: 0, y: 0, z: 0 },
      size: 2,
      opacity: 0.5,
      ageRatio: 0.5,
      velocity: { x: 0, y: 10, z: 0 },
    };

    const placeFlight = AutoMovieRenderParticleProfile.preparePlacement(camA, { type: "flight", stretch: 0.2 });
    const stretched: number[] = [];
    placeFlight(base, stretched);
    // Length along +Y = size + stretch * speed = 2 + 0.2 * 10 = 4.
    assert.ok(nclose(Math.hypot(stretched[4]!, stretched[5]!, stretched[6]!), 4, 1e-12));

    // Velocity collinear with sight line falls back to unstretched camera-facing basis.
    const sightLine: number[] = [];
    placeFlight({ ...base, velocity: { x: 0, y: 0, z: -10 } }, sightLine);
    assert.ok(nclose(Math.hypot(sightLine[4]!, sightLine[5]!, sightLine[6]!), 2, 1e-12));

    // Own rotation overrides camera facing on unrelated camera B.
    const placeB = AutoMovieRenderParticleProfile.preparePlacement(camB, undefined);
    const rotated: number[] = [];
    placeB({ ...base, rotation: { x: 0, y: 0, z: 0, w: 1 } }, rotated);
    assert.ok(nclose(rotated[0]!, 2, 1e-12) && nclose(rotated[10]!, 2, 1e-12));
  });

  test("read derives projected discs for closed, open and indexed shapes of unrelated sizes", (): void => {
    assert.equal(AutoMovieRenderParticleProfile.read({}), AutoMovieRenderParticleProfile.DEFAULT);
    // Open 2x3 rectangle -> area 6 -> mean projected area 3 -> pi r^2 = 3.
    const sheet = {
      positions: [0, 0, 0, 2, 0, 0, 2, 3, 0, 0, 3, 0],
      normals: null,
      uvs: null,
      skin: null,
      indices: [0, 1, 2, 0, 2, 3],
    };
    const [sheetDisc] = AutoMovieRenderParticleProfile.read({ shape: sheet });
    assert.ok(nclose(Math.PI * sheetDisc!.radius ** 2, 3, 1e-12));

    // Closed non-indexed unit tetrahedron corner -> area / 4.
    const tri = [
      0, 0, 0, 0, 1, 0, 1, 0, 0,
      0, 0, 0, 1, 0, 0, 0, 0, 1,
      0, 0, 0, 0, 0, 1, 0, 1, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1,
    ];
    const [closedDisc] = AutoMovieRenderParticleProfile.read({
      shape: { positions: tri, normals: null, uvs: null, skin: null, indices: null },
    });
    assert.ok(nclose(Math.PI * closedDisc!.radius ** 2, (3 / 2 + Math.sqrt(3) / 2) / 4, 1e-12));
  });

  test("prepareTransmittance composes particles across unrelated cameras, counts and sizes", (): void => {
    const cam: IAutoMovieResolvedCamera = {
      position: { x: 0, y: 5, z: 0 },
      rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    };
    const p1: IAutoMovieEffectParticle = {
      index: 0, position: { x: 0, y: 3, z: 0 }, size: 2, opacity: 0.4, ageRatio: 0.5, velocity: { x: 0, y: 0, z: 0 },
    };
    const p2: IAutoMovieEffectParticle = {
      index: 1, position: { x: 0, y: 1, z: 0 }, size: 0.5, opacity: 0.5, ageRatio: 0.5, velocity: { x: 0, y: 0, z: 0 },
    };
    const none = AutoMovieRenderParticleProfile.prepareTransmittance(cam, []);
    assert.equal(none({ x: 0, y: 0, z: 0 }), 1);
    const two = AutoMovieRenderParticleProfile.prepareTransmittance(cam, [p1, p2], [{ radius: 0.5, cover: 1 }]);
    assert.ok(nclose(two({ x: 0, y: 0, z: 0 }), 0.6 * 0.5, 1e-12));
    // Misses the smaller particle offset along X.
    assert.ok(nclose(two({ x: 0.5, y: 0, z: 0 }), 0.6, 1e-12));
  });
});
