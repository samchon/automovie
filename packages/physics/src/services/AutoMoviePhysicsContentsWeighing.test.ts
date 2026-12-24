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
});
