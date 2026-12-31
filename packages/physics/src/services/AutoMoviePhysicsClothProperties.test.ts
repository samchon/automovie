import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMoviePhysicsClothProperties } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

function binary(exponent: number): number {
  return AutoMovieGeometryMath.pow(2, exponent);
}

describe("General cloth flexural rigidity and thickness properties", (): void => {
  test("restores rigidity, bending length and prepared sheets after edits and skips unused derivations", (): void => {
    const law = AutoMoviePhysicsClothProperties;
    const rigid = { density: 0.3, gravity: 9.80665, bendingLength: 0.025 };
    const firstRigid = law.flexuralRigidity(rigid);
    rigid.bendingLength = 0.05;
    const editedRigid = law.flexuralRigidity(rigid);
    assert.notDeepEqual(editedRigid, firstRigid);
    assert.deepEqual(editedRigid, law.flexuralRigidity(structuredClone(rigid)));
    rigid.bendingLength = 0.025;
    assert.deepEqual(law.flexuralRigidity(rigid), firstRigid);
    assert.deepEqual(law.flexuralRigidity(rigid), law.flexuralRigidity(structuredClone(rigid)));

    const length = { density: 0.3, gravity: 9.80665, bending: 4e-5 };
    const firstLength = law.bendingLength(length);
    length.bending = 3.2e-4;
    const editedLength = law.bendingLength(length);
    assert.notDeepEqual(editedLength, firstLength);
    assert.deepEqual(editedLength, law.bendingLength(structuredClone(length)));
    length.bending = 4e-5;
    assert.deepEqual(law.bendingLength(length), firstLength);
    assert.deepEqual(law.bendingLength(length), law.bendingLength(structuredClone(length)));

    const sheetInput: {
      id: string;
      density: number;
      bulkDensity: number;
      gravity: number;
      bendingLength: number;
    } = {
      id: "linen",
      density: 0.28,
      bulkDensity: 700,
      gravity: 9.80665,
      bendingLength: 0.025,
    };
    const firstSheet = law.prepare(sheetInput);
    sheetInput.density = -1;
    const editedSheet = law.prepare(sheetInput);
    assert.notDeepEqual(editedSheet, firstSheet);
    assert.deepEqual(editedSheet, law.prepare(structuredClone(sheetInput)));
    sheetInput.density = 0.28;
    assert.deepEqual(law.prepare(sheetInput), firstSheet);
    assert.deepEqual(law.prepare(sheetInput), law.prepare(structuredClone(sheetInput)));

    let bulkReads = 0;
    let lengthReads = 0;
    let gravityReads = 0;
    const explicit = law.prepare({
      density: 0.3,
      thickness: 0.0005,
      bending: 1e-4,
      get bulkDensity() {
        ++bulkReads;
        return 600;
      },
      get bendingLength() {
        ++lengthReads;
        return 0.025;
      },
      get gravity() {
        ++gravityReads;
        return 9.80665;
      },
    });
    assert.equal(explicit.success, true);
    assert.equal(bulkReads, 0);
    assert.equal(lengthReads, 0);
    assert.equal(gravityReads, 0);

    const derived = law.prepare({
      density: 0.3,
      get bulkDensity() {
        ++bulkReads;
        return 600;
      },
      get bendingLength() {
        ++lengthReads;
        return 0.025;
      },
      get gravity() {
        ++gravityReads;
        return 9.80665;
      },
    });
    assert.equal(derived.success, true);
    assert.ok(bulkReads >= 1 && lengthReads >= 1 && gravityReads >= 1);

    const decompose = vi.spyOn(AutoMovieGeometryMath, "decomposeFiniteBinary64");
    try {
      acceptedProperty(law.flexuralRigidity({ density: 0.3, gravity: 9.80665, bendingLength: 0.025 }));
      acceptedProperty(law.bendingLength({ density: 0.3, gravity: 9.80665, bending: 4e-5 }));
      assert.equal(decompose.mock.calls.length, 0);
      acceptedProperty(law.flexuralRigidity({ density: binary(600), gravity: binary(600), bendingLength: binary(-400) }));
      assert.equal(decompose.mock.calls.length, 3);
      acceptedProperty(law.bendingLength({ density: binary(600), gravity: binary(600), bending: 1 }));
      assert.equal(decompose.mock.calls.length, 6);
    } finally {
      decompose.mockRestore();
    }
  });

  test("preserves rigidity when the weight overflows or loses significant bits", (): void => {
    for (const [density, gravity, bendingLength, expected] of [
      [binary(600), binary(600), binary(-400), 1],
      [binary(-600), binary(-600), binary(400), 1],
      [binary(-537), 1.5 * binary(-537), binary(30), 1.5 * binary(-984)],
      [0.75, 1, binary(-358), Number.MIN_VALUE],
      [1.5, 1, binary(-358), 2 * Number.MIN_VALUE],
      [1, 1, binary(341), binary(1023)],
    ] as const) {
      const measurements = { density, gravity, bendingLength };
      const rigidity: number = acceptedProperty(AutoMoviePhysicsClothProperties.flexuralRigidity(measurements));
      assert.ok(nclose(rigidity / expected, 1, 1e-12));
      const sheet = AutoMoviePhysicsClothProperties.prepare({ ...measurements, thickness: 1 });
      assert.equal(sheet.success, true);
      assert.equal(sheet.warnings, undefined);
      assert.equal(sheet.value.bending, rigidity);
    }
  });

  test("recovers length when weight or the cube loses range or significant bits", (): void => {
    for (const [density, gravity, bending, expected] of [
      [binary(600), binary(600), 1, binary(-400)],
      [binary(-600), binary(-600), 1, binary(400)],
      [binary(300), binary(300), binary(-900), binary(-500)],
      [binary(-300), binary(-300), binary(900), binary(500)],
      [binary(-537), 1.5 * binary(-537), 1.5 * binary(-984), binary(30)],
      [1, 8, 27 * Number.MIN_VALUE, 1.5 * binary(-358)],
      [binary(1023), binary(1023), Number.MIN_VALUE, binary(-1040)],
      [Number.MIN_VALUE, Number.MIN_VALUE, binary(921), binary(1023)],
      [Number.MIN_VALUE, Number.MIN_VALUE, binary(924) * (1 - Number.EPSILON), Number.MAX_VALUE],
    ] as const) {
      const length: number = acceptedProperty(AutoMoviePhysicsClothProperties.bendingLength({
        density, gravity, bending,
      }));
      assert.ok(nclose(length / expected, 1, 1e-12));
    }
  });

  test("distinguishes numerical range loss from a limp sheet", (): void => {
    const law = AutoMoviePhysicsClothProperties;
    const tiny = { density: 0.5, gravity: 1, bendingLength: binary(-358) };
    const huge = { density: 2, gravity: 1, bendingLength: binary(341) };
    const light = { density: Number.MIN_VALUE, gravity: Number.MIN_VALUE };
    for (const result of [
      law.flexuralRigidity(tiny),
      law.flexuralRigidity(huge),
      law.bendingLength({ ...light, bending: binary(924) }),
      law.bendingLength({ ...light, bending: AutoMovieGeometryMath.adjacentFloat64(binary(924), false) }),
      // An unbounded measurement gives the limit of the law, never a number made of its bits.
      law.flexuralRigidity({ ...light, bendingLength: Infinity }),
      law.flexuralRigidity({ ...tiny, density: Infinity }),
      law.bendingLength({ density: 1, gravity: 1, bending: Infinity }),
      law.bendingLength({ density: 1, gravity: Infinity, bending: 1 }),
    ]) {
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), [["range", null]]);
    }
    const sheet = law.prepare({ ...tiny, thickness: 1 });
    assert.equal(sheet.success, false);
    assert.equal(sheet.value.bending, 0);
    assert.deepEqual(sheet.errors.map(({ kind }) => kind), ["range"]);
    const direct = law.prepare({ ...tiny, thickness: 1, bending: 1 });
    assert.equal(direct.success, true);
    assert.equal(direct.value.bending, 1);
    assert.equal(acceptedProperty(law.bendingLength({ ...light, bending: 0 })), 0);
    assert.equal(acceptedProperty(law.flexuralRigidity({ ...huge, bendingLength: 0 })), 0);
  });

  test("distinguishes zero bending from invalid measurements in both directions", (): void => {
    const law = AutoMoviePhysicsClothProperties;
    const weight = { density: 0.3, gravity: 1.62 };
    assert.equal(acceptedProperty(law.flexuralRigidity({ ...weight, bendingLength: 0 })), 0);
    assert.equal(acceptedProperty(law.bendingLength({ ...weight, bending: 0 })), 0);
    for (const bad of [-1, -Number.MIN_VALUE]) {
      for (const result of [
        law.flexuralRigidity({ density: 0, gravity: 0, bendingLength: bad }),
        law.bendingLength({ density: 0, gravity: 0, bending: bad }),
      ]) {
        assert.equal(result.success, false);
        assert.equal(result.value, null);
        assert.deepEqual(result.errors.map(({ kind }) => kind), ["range", "range", "range"]);
        assert.match(result.errors[0]!.reason, /^density /);
        assert.match(result.errors[1]!.reason, /^gravity /);
        assert.match(result.errors[2]!.reason, /^bending/);
      }
    }
  });

  test("satisfies Peirce's law and its inverse across areal densities and gravities", (): void => {
    for (const [density, gravity, c] of [
      [0.12, 9.80665, 0.015],
      [0.45, 9.80665, 0.032],
      [0.3, 1.62, 0.04],
    ] as const) {
      const bending: number = acceptedProperty(AutoMoviePhysicsClothProperties.flexuralRigidity({
        density,
        gravity,
        bendingLength: c,
      }));
      assert.ok(nclose(bending, density * gravity * c * c * c, 1e-12));
      const recovered: number = acceptedProperty(AutoMoviePhysicsClothProperties.bendingLength({
        density,
        gravity,
        bending,
      }));
      assert.ok(nclose(recovered, c, 1e-12));
    }
  });

  test("reports unrepresentable thickness and bending before publishing the fallback", () => {
    for (const input of [
      { bulkDensity: Infinity }, { bulkDensity: Number.MIN_VALUE },
      { thickness: Infinity }, { thickness: 0.01, bending: Infinity },
    ]) {
      const result = AutoMoviePhysicsClothProperties.prepare({ density: 1, bending: 1, ...input });
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.kind, "range");
      assert.ok(result.value.thickness > 0 && result.value.thickness < Infinity);
      assert.ok(result.value.bending < Infinity);
    }
    // Water of so little mass has no representable thickness, and a stated one needs no water.
    const light = { density: Number.MIN_VALUE, bending: 1 };
    const lost = AutoMoviePhysicsClothProperties.prepare(light);
    assert.ok(!lost.success);
    assert.equal(lost.value.thickness, 0);
    assert.deepEqual(lost.errors.map(({ kind, value }) => [kind, value]), [["range", Number.MIN_VALUE]]);
    assert.deepEqual(lost.warnings?.map(({ kind }) => kind), ["missing"]);
    const thin = AutoMoviePhysicsClothProperties.prepare({ ...light, thickness: 0.001 });
    assert.equal(thin.success, true);
    assert.equal(thin.value.thickness, 0.001);
  });

  test("resolves explicit thickness, bulk density, bending, and bending length without findings", (): void => {
    const byBulk = AutoMoviePhysicsClothProperties.prepare({
      id: "canvas",
      density: 0.4,
      bulkDensity: 800,
      gravity: 9.80665,
      bendingLength: 0.03,
      warp: 12000,
      weft: 10000,
      shear: 2500,
      damping: 0.02,
    });
    assert.equal(byBulk.success, true);
    assert.equal(byBulk.warnings, undefined);
    assert.equal(byBulk.value.id, "canvas");
    assert.ok(nclose(byBulk.value.thickness, 0.0005, 1e-12));
    assert.ok(nclose(byBulk.value.bending, 0.00010591182, 1e-12));
    assert.deepEqual(
      [byBulk.value.warp, byBulk.value.weft, byBulk.value.shear, byBulk.value.damping],
      [12000, 10000, 2500, 0.02],
    );

    const direct = AutoMoviePhysicsClothProperties.prepare({
      density: 0.25,
      thickness: 0.0008,
      bending: 4e-5,
    });
    assert.equal(direct.success, true);
    assert.equal(direct.warnings, undefined);
    assert.deepEqual(
      [direct.value.thickness, direct.value.bending, direct.value.warp, direct.value.weft, direct.value.shear],
      [0.0008, 4e-5, null, null, null],
    );
  });

  test("reports missing findings and avoids subject-specific assumptions when optional properties are omitted", (): void => {
    const bare = AutoMoviePhysicsClothProperties.prepare({ density: 0.3 });
    assert.equal(bare.success, true);
    assert.ok(bare.warnings !== undefined && bare.warnings.length === 2);
    assert.deepEqual(
      bare.warnings.map(({ kind }) => kind),
      ["missing", "missing"],
    );
    assert.ok(nclose(bare.value.thickness, 0.3 / 1000, 1e-12));
    assert.equal(bare.value.bending, 0);

    const noGravity = AutoMoviePhysicsClothProperties.prepare({
      density: 0.3,
      thickness: 0.0005,
      bendingLength: 0.025,
    });
    assert.equal(noGravity.success, true);
    assert.deepEqual(
      (noGravity.warnings ?? []).map(({ kind }) => kind),
      ["missing"],
    );
    assert.equal(noGravity.value.bending, 0);
  });

  test("never refuses on out-of-range explicit values and reports range errors beside the fallback", (): void => {
    const invalid = AutoMoviePhysicsClothProperties.prepare({
      density: -0.2,
      thickness: -1,
      bending: -3,
      warp: -10,
      damping: -0.1,
    });
    assert.equal(invalid.success, false);
    assert.ok(invalid.errors.length >= 4);
    assert.ok(invalid.errors.every(({ kind }) => kind === "range"));
    assert.deepEqual(
      [invalid.value.thickness, invalid.value.bending, invalid.value.warp, invalid.value.damping],
      [0, 0, null, undefined],
    );

    const badBulk = AutoMoviePhysicsClothProperties.prepare({
      density: 0.3,
      bulkDensity: -100,
      bending: 1e-4,
    });
    assert.equal(badBulk.success, false);
    assert.deepEqual(badBulk.errors.map(({ kind }) => kind), ["range"]);
    assert.ok(nclose(badBulk.value.thickness, 0.3 / 1000, 1e-12));

    const badBendingLen = AutoMoviePhysicsClothProperties.prepare({
      density: 0.3,
      thickness: 0.001,
      bendingLength: -0.02,
      gravity: 9.80665,
    });
    assert.equal(badBendingLen.success, false);
    assert.deepEqual(badBendingLen.errors.map(({ kind }) => kind), ["range"]);
    assert.equal(badBendingLen.value.bending, 0);

    const badGravity = AutoMoviePhysicsClothProperties.prepare({
      density: 0.3,
      thickness: 0.001,
      bendingLength: 0.02,
      gravity: 0,
    });
    assert.equal(badGravity.success, false);
    assert.deepEqual(badGravity.errors.map(({ kind }) => kind), ["range"]);
    assert.equal(badGravity.value.bending, 0);
  });

  test("rescales thickness, flexural rigidity, and bending length by their physical units", (): void => {
    const sL: number = 3.5;
    const sM: number = 2.25;
    const sT: number = 1.75;
    const rigidity = acceptedProperty(AutoMoviePhysicsClothProperties.flexuralRigidity({
      density: 0.28, gravity: 9.80665, bendingLength: 0.025,
    }));
    const rescaled = acceptedProperty(AutoMoviePhysicsClothProperties.flexuralRigidity({
      density: 0.28 * sM / (sL * sL), gravity: 9.80665 * sL / (sT * sT), bendingLength: 0.025 * sL,
    }));
    assert.ok(nclose(rescaled / rigidity, (sM * sL * sL) / (sT * sT), 1e-12));
    const base = AutoMoviePhysicsClothProperties.prepare({
      density: 0.28,
      bulkDensity: 700,
      gravity: 9.80665,
      bendingLength: 0.025,
    });
    const scaled = AutoMoviePhysicsClothProperties.prepare({
      density: 0.28 * (sM / (sL * sL)),
      bulkDensity: 700 * (sM / (sL * sL * sL)),
      gravity: 9.80665 * (sL / (sT * sT)),
      bendingLength: 0.025 * sL,
    });
    assert.ok(nclose(scaled.value.thickness / base.value.thickness, sL, 1e-12));
    assert.ok(
      nclose(
        scaled.value.bending / base.value.bending,
        (sM * sL * sL) / (sT * sT),
        1e-12,
      ),
    );
    const recoveredLength: number = acceptedProperty(AutoMoviePhysicsClothProperties.bendingLength({
      density: 0.28 * (sM / (sL * sL)),
      gravity: 9.80665 * (sL / (sT * sT)),
      bending: scaled.value.bending,
    }));
    assert.ok(nclose(recoveredLength, 0.025 * sL, 1e-12));
  });
});
