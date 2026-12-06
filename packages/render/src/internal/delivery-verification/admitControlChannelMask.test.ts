import type { IAutoMovieSemanticMask } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitControlChannelMask } from "./admitControlChannelMask";
import type { IControlChannelWriter } from "./IControlChannelWriter";

function palette(digest: string): IAutoMovieSemanticMask {
  return {
    version: 2,
    protocol: "automovie.semantic-mask.v2",
    background: "#000000",
    entries: [],
    unaddressed: [],
    digest,
  };
}

describe("admitControlChannelMask", (): void => {
  test("keeps the first frame's palette, or null for the positional ramp", (): void => {
    const first: IAutoMovieSemanticMask = palette("sha256:a");
    const semantic: Pick<IControlChannelWriter, "mask"> = { mask: undefined };
    admitControlChannelMask(semantic, 0, first);
    assert.equal(semantic.mask, first);
    const positional: Pick<IControlChannelWriter, "mask"> = { mask: undefined };
    admitControlChannelMask(positional, 0, null);
    assert.equal(positional.mask, null);
  });

  test("admits a later frame whose palette has the same digest and keeps the first object", (): void => {
    const first: IAutoMovieSemanticMask = palette("sha256:a");
    const writer: Pick<IControlChannelWriter, "mask"> = { mask: first };
    admitControlChannelMask(writer, 3, palette("sha256:a"));
    assert.equal(writer.mask, first);
    const ramp: Pick<IControlChannelWriter, "mask"> = { mask: null };
    admitControlChannelMask(ramp, 3, null);
    assert.equal(ramp.mask, null);
  });

  test("refuses a later frame painted with another palette, the ramp included", (): void => {
    const cases: [IAutoMovieSemanticMask | null, IAutoMovieSemanticMask | null][] = [
      [palette("sha256:a"), palette("sha256:b")],
      [palette("sha256:a"), null],
      [null, palette("sha256:a")],
    ];
    for (const [kept, next] of cases) {
      const writer: Pick<IControlChannelWriter, "mask"> = { mask: kept };
      assert.throws(
        () => admitControlChannelMask(writer, 7, next),
        /^Error: Control frame 7 painted its mask with another palette than frame 0$/,
      );
      assert.equal(writer.mask, kept);
    }
  });
});
