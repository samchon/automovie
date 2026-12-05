import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderInspectionRequest } from "../index";

describe("AutoMovieRenderInspectionRequest", (): void => {
  test("writes nondefault inspection keys in request order", (): void => {
    function read(
      values: [string, string][],
    ): ReturnType<typeof AutoMovieRenderInspectionRequest.parseRequest> {
      const map: Map<string, string> = new Map<string, string>(values);
      return AutoMovieRenderInspectionRequest.parseRequest(
        (key: string): string | undefined => map.get(key),
      );
    }
    assert.deepEqual(
      AutoMovieRenderInspectionRequest.formatRequest(read([])),
      [],
      "absent",
    );
    const values: [string, string][] = [
      ["parts", "hero,lamp"],
      ["shade", "depth"],
      ["surface", "0"],
      ["xray", "1"],
      ["stroke", "4"],
      ["color", "hero=00ff08"],
      ["ticks", "8"],
    ];
    assert.deepEqual(
      AutoMovieRenderInspectionRequest.formatRequest(read(values)),
      values,
      "round trip",
    );
  });

  test("formatInspectionView writes a view as the views text the inspection request reads", (): void => {
    const position: IAutoMovieVector3 = { x: -1, y: 1.6, z: 4 };
    const target: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.deepEqual(
      [
        AutoMovieRenderInspectionRequest.formatView({ type: "film" }),
        AutoMovieRenderInspectionRequest.formatView({
          type: "fixed",
          position,
          target,
          metresPerPixel: null,
          up: null,
        }),
        AutoMovieRenderInspectionRequest.formatView({
          type: "fixed",
          position,
          target,
          metresPerPixel: 0.005,
          up: { x: 0, y: 0, z: -1 },
        }),
        AutoMovieRenderInspectionRequest.formatView({
          type: "named",
          name: "front",
          orthographic: false,
          follow: false,
          focus: null,
        }),
        AutoMovieRenderInspectionRequest.formatView({
          type: "named",
          name: "front",
          orthographic: true,
          follow: true,
          focus: { type: "flagged" },
        }),
        AutoMovieRenderInspectionRequest.formatView({
          type: "named",
          name: "side",
          orthographic: false,
          follow: false,
          focus: { type: "pattern", pattern: "hero/arm" },
        }),
      ],
      [
        "film",
        "-1,1.6,4:0,1,0",
        "-1,1.6,4:0,1,0@ortho=0.005@up=0,0,-1",
        "front",
        "front@ortho@follow@flagged",
        "side@focus=hero/arm",
      ],
      "views",
    );
  });

  test("listInspectionKindOptions lists the mark kinds an inspection may ask for, with their colours", (): void => {
    const mark = {
      path: "curve/0",
      kind: "curve/section",
      label: "Section",
      color: 0x123456,
      shape: { type: "points" as const, points: [0, 0, 0] },
      flagged: false,
      anchor: null,
    };
    const plain = AutoMovieRenderInspectionRequest.listKindOptions(
      { request: { sliver: null, trail: [], grid: null }, marks: [mark] },
      ["custom"],
    );
    const kinds: string[] = [...plain.keys()];
    assert.deepEqual(kinds[0], "curve/section", "first");
    assert.deepEqual(plain.get("curve/section"), 0x123456, "colour");
    assert.deepEqual(plain.get("custom"), undefined, "declared");
    assert.deepEqual(kinds.includes("custom"), true, "declared is listed");
    assert.deepEqual(kinds.includes("defect/sliver"), false, "sliver off");
    assert.deepEqual(
      kinds.some((kind: string): boolean => kind.startsWith("trail")),
      false,
      "trail off",
    );
    const asked = AutoMovieRenderInspectionRequest.listKindOptions({
      request: { sliver: 10, trail: ["hero"], grid: null },
      marks: [],
    });
    assert.deepEqual(asked.has("defect/sliver"), true, "sliver on");
    assert.deepEqual(
      [...asked.keys()].some((kind: string): boolean => kind.startsWith("trail")),
      true,
      "trail on",
    );
  });
});
