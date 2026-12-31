import type { IAutoMovieResolvedRig, IAutoMovieRigMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsContentsWeighing } from "./AutoMoviePhysicsContentsWeighing";

const none = { x: 0, y: 0, z: 0 };
const nclose = (found: number, wanted: number, most: number): boolean => Math.abs(found - wanted) <= most;
const fillMasses = (rig: IAutoMovieResolvedRig, masses: readonly IAutoMovieRigMass[], read: (coordinate: number) => number): readonly IAutoMovieRigMass[] =>
  AutoMoviePhysicsContentsWeighing.weigh({ rig, masses, read });
const mass = (kilograms: number, height: number): IAutoMovieRigMass => ({
  mass: kilograms, centre: { x: 0, y: height, z: 0 }, moments: none, products: none,
});

/** A vessel of 1 kg at its origin that holds up to 2 kg, half full at rest. */
function vessel(stated: IAutoMovieRigMass | null): IAutoMovieResolvedRig {
  return {
    rig: {
      links: [{
        id: "cup", mass: stated, solids: [],
        contents: [{
          share: 0.5, channels: [{ id: "filling", factor: 1 }],
          rows: [{ share: 0, mass: mass(0, 0) }, { share: 0.5, mass: mass(1, 0.1) }, { share: 1, mass: mass(2, 0.2) }],
        }],
      }],
    },
    links: [{ id: "cup" }],
    coordinates: [{ of: "filling", axis: null, rest: 0 }],
  } as unknown as IAutoMovieResolvedRig;
}

describe("What the links weigh with their contents", (): void => {
  const rested: readonly IAutoMovieRigMass[] = [mass(2, 0.05)];

  test("deduplicates shared coordinate reads across filled links and restores masses after edits", (): void => {
    const sample = vessel(rested[0]);
    for (const count of [4, 8]) {
      let readCalls: number = 0;
      const links = Array.from({ length: count }, (_, k) => ({ ...sample.rig.links[0], id: String(k) }));
      const rig = {
        ...sample,
        rig: { ...sample.rig, links },
        links: links.map(({ id }) => ({ ...sample.links[0], id })),
      };
      const masses = links.map(() => rested[0]);
      let value: number = 0.5;
      const initial = fillMasses(rig, masses, () => value);
      for (const next of [-0.5, 0.25, 0.5]) {
        value = next;
        readCalls = 0;
        const measured = fillMasses(rig, masses, () => {
          ++readCalls;
          return value;
        });
        assert.equal(readCalls, 1);
        const fresh = fillMasses(structuredClone(rig), structuredClone(masses), () => value);
        assert.deepEqual(measured, fresh);
        if (next === 0.5) assert.deepEqual(measured, initial);
      }
    }
  });

  test("filled links share one coordinate index and keep the first channel of each name", (): void => {
    const sample = vessel(rested[0]);
    for (const count of [4, 8]) {
      let visits = 0;
      const links = Array.from({ length: count }, (_, k) => ({ ...sample.rig.links[0], id: String(k) }));
      const coordinates = links.map(() => ({ ...sample.coordinates[0], get of() {
        ++visits;
        return "filling";
      } }));
      const rig = { ...sample, rig: { ...sample.rig, links }, coordinates,
        links: links.map(({ id }) => ({ ...sample.links[0], id })) };
      const masses = links.map(() => rested[0]);
      const full = fillMasses(rig, masses, (index) => index === 0 ? 0.5 : -0.5);
      assert.ok(full.every(({ mass }) => mass === 3));
      assert.equal(visits, count);
      visits = 0;
      const fixed = links.map((link) => ({ ...link, contents: link.contents?.map((room) => ({ ...room, channels: [] })) ?? [] }));
      assert.deepEqual(fillMasses({ ...rig, rig: { ...rig.rig, links: fixed } }, masses, () => 0), masses);
      assert.equal(visits, 0);
    }
  });

  test("an unchanged fill reads no rows and preserves the stated mass exactly", () => {
    const rig = vessel(rested[0]);
    const link = rig.rig.links[0]!;
    const room = link.contents![0]!;
    let reads = 0;
    const measured = { ...room, get rows() { ++reads; return room.rows; } };
    const tracked = { ...rig, rig: { ...rig.rig, links: [{ ...link, contents: [measured] }] } };
    const still = fillMasses(tracked, rested, () => 0);
    assert.equal(reads, 0);
    assert.deepEqual(still, rested);
    assert.equal(fillMasses(tracked, rested, () => 0.5)[0]!.mass, 3);
    assert.ok(reads > 0);
    assert.deepEqual(fillMasses(tracked, rested, () => 0), rested);
  });

  test("weighs a vessel by the share that is full", (): void => {
    const [still] = fillMasses(vessel(rested[0]), rested, () => 0);
    assert.ok(nclose(still.mass, 2, 1e-9), "at rest");
    assert.ok(nclose(still.centre.y, 0.05, 1e-9), "the centre at rest");
    const [empty] = fillMasses(vessel(rested[0]), rested, () => -0.5);
    assert.ok(nclose(empty.mass, 1, 1e-9), "empty");
    assert.ok(nclose(empty.centre.y, 0, 1e-9), "the centre of the empty vessel");
    const [full] = fillMasses(vessel(rested[0]), rested, () => 0.5);
    assert.ok(nclose(full.mass, 3, 1e-9), "full");
    assert.ok(nclose(full.centre.y, 0.4 / 3, 1e-9), "the centre of the full vessel");
  });

  test("holds the share within the room and mixes two rows between them", (): void => {
    const [over] = fillMasses(vessel(rested[0]), rested, () => 7);
    assert.ok(nclose(over.mass, 3, 1e-9), "no more than full");
    const [part] = fillMasses(vessel(rested[0]), rested, () => 0.25);
    assert.ok(nclose(part.mass, 2.5, 1e-9), "three quarters full");
    assert.ok(nclose(part.centre.y, (0.5 * 0.1 + 0.2) / 2.5, 1e-9), "the mixture of both rows");
  });

  test("adds the contents to a mass that is assumed", (): void => {
    const [half] = fillMasses(vessel(null), [mass(1, 0)], () => 0);
    assert.ok(nclose(half.mass, 2, 1e-9), "with its contents");
  });

  test("leaves a rig without contents as it is", (): void => {
    const rig = { rig: { links: [{ id: "stone", mass: rested[0], solids: [] }] }, links: [{ id: "stone" }], coordinates: [] };
    assert.equal(fillMasses(rig as unknown as IAutoMovieResolvedRig, rested, () => 0), rested);
  });

  test("rescales masses, centres, moments, and products on a multi-link tilted rig", (): void => {
    const makeRig = (sL: number, sM: number): { readonly rig: IAutoMovieResolvedRig; readonly masses: readonly IAutoMovieRigMass[] } => {
      const m = (kg: number, cx: number, cy: number, cz: number, ix: number, iy: number, iz: number, px: number): IAutoMovieRigMass => ({
        mass: kg * sM,
        centre: { x: cx * sL, y: cy * sL, z: cz * sL },
        moments: { x: ix * sM * sL * sL, y: iy * sM * sL * sL, z: iz * sM * sL * sL },
        products: { x: px * sM * sL * sL, y: 0, z: 0 },
      });
      const tankMass = m(4, 0.1, 0.2, -0.05, 0.2, 0.3, 0.25, 0.02);
      const ballastMass = m(2, -0.2, 0, 0.1, 0.1, 0.1, 0.1, 0);
      const rig = {
        rig: {
          links: [
            { id: "frame", mass: ballastMass, solids: [] },
            {
              id: "tank",
              mass: tankMass,
              solids: [],
              contents: [
                {
                  share: 0.25,
                  channels: [{ id: "level", factor: 1 }],
                  rows: [
                    { share: 0, mass: m(0, 0, 0, 0, 0, 0, 0, 0) },
                    { share: 1, mass: m(6, 0.3, -0.1, 0.2, 0.5, 0.4, 0.6, -0.03) },
                  ],
                },
              ],
            },
          ],
        },
        links: [{ id: "frame" }, { id: "tank" }],
        coordinates: [{ of: "level", axis: null, rest: 0 }],
      } as unknown as IAutoMovieResolvedRig;
      return { rig, masses: [ballastMass, tankMass] };
    };

    const sL: number = 2.5;
    const sM: number = 1.8;
    const base = makeRig(1, 1);
    const scaled = makeRig(sL, sM);
    const [baseFrame, baseTank] = fillMasses(base.rig, base.masses, () => 0.5);
    const [scaledFrame, scaledTank] = fillMasses(scaled.rig, scaled.masses, () => 0.5);
    assert.equal(baseFrame, base.masses[0]);
    assert.equal(scaledFrame, scaled.masses[0]);
    // Absolute parallel-axis check at base scale (share rises 0.25 -> 0.75: adds +0.5 of full contents):
    // m1=4 at (0.1, 0.2, -0.05) + m2=3 at (0.3, -0.1, 0.2) -> M=7, C=(1.3/7, 0.5/7, 0.4/7).
    const m1: number = 4;
    const m2: number = 3;
    const mTot: number = m1 + m2;
    const cx: number = (m1 * 0.1 + m2 * 0.3) / mTot;
    const cy: number = (m1 * 0.2 + m2 * -0.1) / mTot;
    const cz: number = (m1 * -0.05 + m2 * 0.2) / mTot;
    const [d1x, d1y, d1z] = [0.1 - cx, 0.2 - cy, -0.05 - cz];
    const [d2x, d2y, d2z] = [0.3 - cx, -0.1 - cy, 0.2 - cz];
    const expIx: number = 0.2 + 0.25 + m1 * (d1y * d1y + d1z * d1z) + m2 * (d2y * d2y + d2z * d2z);
    const expIy: number = 0.3 + 0.2 + m1 * (d1z * d1z + d1x * d1x) + m2 * (d2z * d2z + d2x * d2x);
    const expIz: number = 0.25 + 0.3 + m1 * (d1x * d1x + d1y * d1y) + m2 * (d2x * d2x + d2y * d2y);
    const expPx: number = 0.02 - 0.015 - m1 * (d1y * d1z) - m2 * (d2y * d2z);
    assert.ok(nclose(baseTank!.mass, mTot, 1e-12));
    assert.ok(nclose(baseTank!.centre.x, cx, 1e-12));
    assert.ok(nclose(baseTank!.centre.y, cy, 1e-12));
    assert.ok(nclose(baseTank!.centre.z, cz, 1e-12));
    assert.ok(nclose(baseTank!.moments.x, expIx, 1e-12));
    assert.ok(nclose(baseTank!.moments.y, expIy, 1e-12));
    assert.ok(nclose(baseTank!.moments.z, expIz, 1e-12));
    assert.ok(nclose(baseTank!.products.x, expPx, 1e-12));
    assert.ok(nclose(scaledTank!.mass / baseTank!.mass, sM, 1e-12));
    assert.ok(nclose(scaledTank!.centre.x / baseTank!.centre.x, sL, 1e-12));
    assert.ok(nclose(scaledTank!.centre.z / baseTank!.centre.z, sL, 1e-12));
    assert.ok(nclose(scaledTank!.moments.x / baseTank!.moments.x, sM * sL * sL, 1e-9));
    assert.ok(nclose(scaledTank!.moments.y / baseTank!.moments.y, sM * sL * sL, 1e-9));
    assert.ok(nclose(scaledTank!.products.x / baseTank!.products.x, sM * sL * sL, 1e-9));
  });
});
