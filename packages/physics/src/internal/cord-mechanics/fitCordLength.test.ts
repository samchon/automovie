import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { acceptedProperty } from "../test/acceptedProperty";

test("only a stretchable positive span can be shorter than its anchor separation", () => {
  const line = { length: 2, before: 0.5, after: 0.5, apart: 3 };
  assert.deepEqual(AutoMoviePhysicsCordMechanics.fitLength({ ...line, stretchable: false }),
    { success: true, value: { short: true, left: 1, free: 3, whole: 4 } });
  assert.deepEqual(AutoMoviePhysicsCordMechanics.fitLength({ ...line, stretchable: true }),
    { success: true, value: { short: false, left: 1, free: 1, whole: 2 } });
  assert.deepEqual(AutoMoviePhysicsCordMechanics.fitLength({ ...line, length: 1, stretchable: true }),
    { success: true, value: { short: true, left: 0, free: 3, whole: 4 } });
  assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.density({ mass: 2, spread: 1, length: line.length })), 1.5);
});

test("rejects negative, non-finite and overflowing fitLength and density inputs", () => {
  /** An input that is itself in range has no value to blame, so its finding holds `null`. */
  const refused = (result: IAutoMovieStagingResult<unknown>, values: readonly (number | null)[]): void => {
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), values.map((value) => ["range", value]));
  };

  const valid = { length: 2, before: 0.5, after: 0.5, apart: 1, stretchable: false };
  const fits: readonly (readonly [AutoMoviePhysicsCordMechanics.IFitLengthProps, readonly (number | null)[]])[] = [
    [{ ...valid, length: -1 }, [-1]],
    [{ ...valid, before: -0.5 }, [-0.5]],
    [{ ...valid, after: Infinity }, [null]],
    // An unbounded end leaves no difference to an unbounded cord.
    [{ ...valid, length: Infinity, before: Infinity }, [null]],
    [{ ...valid, apart: -0.1 }, [-0.1]],
    [{ ...valid, length: 0, before: Number.MAX_VALUE, apart: Number.MAX_VALUE }, [null]],
    [{ ...valid, length: -1, before: -2, after: -3, apart: -4 }, [-1, -2, -3, -4]],
  ];
  for (const [bad, values] of fits) refused(AutoMoviePhysicsCordMechanics.fitLength(bad), values);

  const densities: readonly (readonly [AutoMoviePhysicsCordMechanics.IDensityProps, readonly (number | null)[]])[] = [
    [{ mass: -1, spread: 0, length: 1 }, [-1]],
    [{ mass: 1, spread: -0.5, length: 1 }, [-0.5]],
    [{ mass: 1, spread: 0, length: 0 }, [0]],
    [{ mass: 1, spread: 0, length: -2 }, [-2]],
    [{ mass: -1, spread: -2, length: 0 }, [-1, -2, 0]],
    [{ mass: 1, spread: Infinity, length: 1 }, [null]],
    // An unbounded mass over an unbounded length has no density.
    [{ mass: Infinity, spread: 0, length: Infinity }, [null]],
    [{ mass: Number.MAX_VALUE, spread: 0, length: 0.5 }, [null]],
  ];
  for (const [bad, values] of densities) refused(AutoMoviePhysicsCordMechanics.density(bad), values);
});
