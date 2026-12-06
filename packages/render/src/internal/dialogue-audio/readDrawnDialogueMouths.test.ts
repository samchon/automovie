import type { IAutoMovieDrawnMouth } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IDialogueMouthRecord } from "./IDialogueMouthRecord";
import { readDrawnDialogueMouths } from "./readDrawnDialogueMouths";

describe("readDrawnDialogueMouths", (): void => {
  function record(read: IAutoMovieDrawnMouth[]): IDialogueMouthRecord {
    return {
      mouths: {
        jaw: (): number => 0,
        visemes: (): { sil: number } => ({ sil: 1 }),
      },
      read: new Map(
        read.map((mouth: IAutoMovieDrawnMouth): [string, IAutoMovieDrawnMouth] => [
          mouth.actor,
          mouth,
        ]),
      ),
    };
  }

  test("copies each actor's reads in record order with only the forms read", (): void => {
    const drawn: IAutoMovieDrawnMouth[] = readDrawnDialogueMouths(
      record([
        { actor: "ann", jaw: 12 },
        { actor: "bob", visemes: { aa: 0.5, sil: 0.5 } },
      ]),
    );
    assert.deepEqual(drawn, [
      { actor: "ann", jaw: 12 },
      { actor: "bob", visemes: { aa: 0.5, sil: 0.5 } },
    ]);
    assert.equal(Object.hasOwn(drawn[0] ?? {}, "visemes"), false);
    assert.equal(Object.hasOwn(drawn[1] ?? {}, "jaw"), false);
  });

  test("returns copies that leave the record unchanged when changed", (): void => {
    const held: IDialogueMouthRecord = record([
      { actor: "bob", visemes: { aa: 0.5, sil: 0.5 } },
    ]);
    const [first]: IAutoMovieDrawnMouth[] = readDrawnDialogueMouths(held);
    const visemes: IAutoMovieDrawnMouth["visemes"] = first?.visemes;
    assert.ok(visemes !== undefined);
    visemes.aa = 1;
    assert.equal(held.read.get("bob")?.visemes?.aa, 0.5);
  });
});
