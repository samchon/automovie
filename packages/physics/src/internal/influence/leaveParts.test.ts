import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { leaveParts } from "./leaveParts";

/** The wet shares of two parts, and the share that others leave of the whole. */
interface ICase {
  readonly parts: readonly [number, number];
  readonly rest: number;
}

const wetOf = ({ parts: [a, b] }: ICase): number => (a + b) / 2;

/** What the fluid bears of each part, as the law states it: it takes the lesser one of what is wet and what is left. */
const borne = (one: ICase): readonly number[] => {
  const wet: number = wetOf(one);
  return one.parts.map((part) => (wet === 0 ? 0 : (Math.min(one.rest, wet) / wet) * part));
};

/** Bound the first case against the second one at one second. */
const bound = (own: ICase, other: ICase): ReturnType<typeof leaveParts> => {
  const [wet, next]: readonly [number, number] = [wetOf(own), wetOf(other)];
  return leaveParts(
    {
      wet: { least: wet, greatest: wet },
      greatest: Math.max(wet, next),
      change: Math.abs(next - wet),
      parts: own.parts.map((share, index) => ({ share, change: Math.abs(other.parts[index]! - share) })),
    },
    { least: Math.min(own.rest, other.rest), greatest: Math.max(own.rest, other.rest), change: Math.abs(other.rest - own.rest) },
  );
};

describe("leaveParts", (): void => {
  test("encloses what a fluid bears of each part, also where the wet share and the rest come down to 0", (): void => {
    const shares: readonly number[] = [0, 1e-9, 0.01, 0.3, 1];
    const rests: readonly number[] = [0, 1e-9, 0.005, 0.2, 0.5, 1];
    const cases: readonly ICase[] = shares.flatMap((a) => shares.flatMap((b) => rests.map((rest): ICase => ({ parts: [a, b], rest }))));
    for (const own of cases)
      for (const other of cases) {
        const [first, second] = [borne(own), borne(other)];
        for (const [index, { share, change }] of bound(own, other).entries()) {
          const told: string = `part ${index} from ${JSON.stringify(own)} to ${JSON.stringify(other)}`;
          assert.ok(first[index]! <= share + 1e-15, `${told}: ${first[index]} is above ${share}`);
          const differs: number = Math.abs(second[index]! - first[index]!);
          assert.ok(differs <= change + 1e-15, `${told}: ${differs} is above ${change}`);
        }
      }
  });

  test("falls with the way between both cases, however small both shares are", (): void => {
    const tiny: ICase = { parts: [1e-9, 0], rest: 2e-10 };
    for (const { change } of bound(tiny, { parts: [2e-9, 0], rest: 4e-10 })) assert.ok(change <= 1e-8);
    for (const { change } of bound(tiny, tiny)) assert.equal(change, 0);
  });

  test("leaves the parts as they are where others leave more than is wet", (): void => {
    const own: ICase = { parts: [0.4, 0.2], rest: 0.9 };
    assert.deepEqual(bound(own, { parts: [0.5, 0.2], rest: 0.5 }).map(({ share }) => share), [0.4, 0.2]);
  });
});
