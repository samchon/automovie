import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionView } from "@automovie/interface";
import { AutoMovieRenderInspectionRequest } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { chooseInspectorView } from "./chooseInspectorView";
import { findInspectorViewOption } from "./findInspectorViewOption";

describe("inspector view options", (): void => {
  const fit = { orthographic: true, follow: false, focus: null } as const;
  const options: IAutoMovieViewerInspectorScene.IViewOption[] = [
    { kind: "film" },
    { kind: "scene", name: "film" },
    { kind: "scene", name: "fixed" },
    { kind: "scene", name: "front" },
    { kind: "viewpoint", name: "front" },
    { kind: "viewpoint", name: "left" },
    { kind: "fixed" },
  ];

  test("opens every option again from the text it writes", (): void => {
    for (const [index, option] of options.entries()) {
      if (option.kind === "film" || option.kind === "fixed") continue;
      const text: string = AutoMovieRenderInspectionRequest.formatView(
        chooseInspectorView(options, option, fit),
      );
      const view: IAutoMovieInspectionView =
        AutoMovieRenderInspectionRequest.parseView(text);
      assert.equal(findInspectorViewOption(options, view), index, text);
      assert.equal(
        view.type === "named" && view.orthographic,
        option.kind === "viewpoint",
        text,
      );
    }
  });

  test("finds the film and a typed camera, reads a bare name as the scene's and misses an unknown one", (): void => {
    const cases: [string, number][] = [
      ["film", 0],
      ["front", 3],
      ["left", 5],
      ["0,1,4:0,1,0", 6],
      ["gate", -1],
      ["scene/left", -1],
    ];
    for (const [text, index] of cases)
      assert.equal(
        findInspectorViewOption(
          options,
          AutoMovieRenderInspectionRequest.parseView(text),
        ),
        index,
        text,
      );
  });
});
