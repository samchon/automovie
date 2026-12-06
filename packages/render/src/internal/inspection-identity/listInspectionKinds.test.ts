import type { IAutoMovieInspectionRequest, IAutoMovieMark } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { listInspectionKinds } from "./listInspectionKinds";
import { parseInspectionRequest } from "./parseInspectionRequest";

describe("listInspectionKinds", (): void => {
  test("orders supplied kinds first, deduplicates overrides and gates sliver, trail and grid kinds on the request", (): void => {
    const plain: IAutoMovieInspectionRequest = parseInspectionRequest((): undefined => undefined);
    const supplied: IAutoMovieMark[] = [
      {
        path: "custom/0",
        kind: "custom/ring",
        label: "Custom ring",
        color: 0x112233,
        shape: { type: "points", points: [0, 0, 0] },
        flagged: false,
        anchor: null,
      },
      {
        path: "edge/0",
        kind: "edge",
        label: "Supplied edge",
        color: 0x445566,
        shape: { type: "segments", points: [0, 0, 0, 1, 0, 0] },
        flagged: false,
        anchor: null,
      },
    ];
    const base = listInspectionKinds({ request: plain, marks: supplied });
    assert.equal(base[0]?.kind, "custom/ring");
    assert.equal(base[1]?.kind, "edge");
    assert.equal(base[1]?.label, "Supplied edge");
    assert.equal(base.filter((k) => k.kind === "edge").length, 1);
    assert.equal(base.some((k) => k.kind === "defect/sliver"), false);
    assert.equal(base.some((k) => k.kind.startsWith("trail")), false);
    assert.equal(base.some((k) => k.kind === "grid"), false);

    const enabled = listInspectionKinds({
      request: {
        ...plain,
        sliver: 10,
        trail: ["hero"],
        grid: { y: 0, min: { x: -2, z: -2 }, max: { x: 2, z: 2 }, step: 1 },
      },
      marks: [],
    });
    assert.equal(enabled.some((k) => k.kind === "defect/sliver"), true);
    assert.equal(enabled.some((k) => k.kind === "trail"), true);
    assert.equal(enabled.some((k) => k.kind === "grid"), true);
  });
});
