import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CONTACT_IMPACT_SCAN_CONTINUOUS } from "./CONTACT_IMPACT_SCAN_CONTINUOUS";
import { prepareContactImpactScan } from "./prepareContactImpactScan";
import { prepareResolveContactEventsCertified } from "./prepareResolveContactEventsCertified";

describe("prepareContactImpactScan undecided certification", () => {
  test("emits undecided with termination missingEvidence when a party lacks a speed bound", () => {
    const weapon: IAutoMovieResolveContactEvents.IWeapon = {
      id: "fist",
      owner: "a",
      radius: 0.1,
      position: (t: number): IAutoMovieVector3 => ({ x: t, y: 0, z: 0 }),
    };
    const body: IAutoMovieResolveContactEvents.IBody = {
      id: "b",
      distance: (p: IAutoMovieVector3): number => 2 - p.x,
    };
    const scan = prepareContactImpactScan(weapon, { step: 0.5 })([body], [], 0, 1);
    const opened = scan.start();
    assert.equal(opened.hit, undefined);
    const step1 = scan.advance(opened.state);
    assert.equal(step1.hit, undefined);
    assert.equal(step1.undecided?.type, "undecided");
    assert.equal(step1.undecided?.termination, "missingEvidence");
    assert.equal(step1.undecided?.witness?.task, "contactImpactScan");
    assert.equal(step1.undecided?.witness?.filmSecond, 0);
    assert.equal(step1.undecided?.witness?.measured, 0.5);
  });

  test("emits undecided with termination exhausted when the 64-read conservative advancement cap hits", () => {
    // Grazing approach that stays close to zero gap (0.001 m) with a high speed
    // bound (10 m/s) so each advancement steps only 1e-4 s: 64 reads cover
    // 0.0064 s < 1.0 s grid step and exhaust the cap before reaching t = 1.
    const weapon: IAutoMovieResolveContactEvents.IWeapon = {
      id: "blade",
      owner: "a",
      radius: 0,
      position: (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }),
      speed: () => () => 5,
    };
    const body: IAutoMovieResolveContactEvents.IBody = {
      id: "target",
      distance: (): number => 0.001,
      speed: () => () => 5,
    };
    const scan = prepareContactImpactScan(weapon, { step: 1 })([body], [], 0, 1);
    const opened = scan.start();
    assert.equal(opened.hit, undefined);
    const step1 = scan.advance(opened.state);
    assert.equal(step1.hit, undefined);
    assert.equal(step1.undecided?.type, "undecided");
    assert.equal(step1.undecided?.termination, "exhausted");
    assert.equal(step1.undecided?.witness?.iterations, CONTACT_IMPACT_SCAN_CONTINUOUS);
    assert.ok(step1.undecided?.witness?.bound !== undefined && step1.undecided.witness.bound > 0);
  });

  test("emits no undecided verdict when speed bounds certify the full step cleanly", () => {
    const weapon: IAutoMovieResolveContactEvents.IWeapon = {
      id: "sphere",
      owner: "a",
      radius: 0.1,
      position: (t: number): IAutoMovieVector3 => ({ x: t, y: 0, z: 0 }),
      speed: () => () => 1,
    };
    const body: IAutoMovieResolveContactEvents.IBody = {
      id: "wall",
      distance: (p: IAutoMovieVector3): number => 10 - p.x,
      speed: () => () => 0,
    };
    const scan = prepareContactImpactScan(weapon, { step: 0.5 })([body], [], 0, 1);
    const opened = scan.start();
    assert.equal(opened.hit, undefined);
    assert.equal(opened.undecided, undefined);
    const step1 = scan.advance(opened.state);
    assert.equal(step1.hit, undefined);
    assert.equal(step1.undecided, undefined);
    assert.equal(AutoMovieGeometryMath.overflowsBinary64(step1.state.previous), false);
  });

  test("prepareResolveContactEventsCertified propagates undecided verdicts without hiding hits", () => {
    const unbounded = prepareResolveContactEventsCertified({
      step: 0.5,
      weapons: [{ id: "fist", owner: "a", radius: 0.1, position: (t) => ({ x: t, y: 0, z: 0 }) }],
      bodies: [{ id: "b", distance: (p) => 5 - p.x }],
    })(0, 1);
    assert.deepEqual(unbounded.events, []);
    assert.ok(unbounded.undecided.length >= 1);
    assert.equal(unbounded.undecided[0]?.termination, "missingEvidence");

    const bounded = prepareResolveContactEventsCertified({
      step: 0.5,
      weapons: [{
        id: "fist",
        owner: "a",
        radius: 0.1,
        position: (t) => ({ x: t, y: 0, z: 0 }),
        speed: () => () => 1,
      }],
      bodies: [{ id: "b", distance: (p) => 5 - p.x, speed: () => () => 0 }],
    })(0, 1);
    assert.deepEqual(bounded.events, []);
    assert.deepEqual(bounded.undecided, []);
  });
});
