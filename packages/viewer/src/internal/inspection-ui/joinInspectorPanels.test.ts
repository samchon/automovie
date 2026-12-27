import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import { joinInspectorPanels } from "./joinInspectorPanels";

describe("joinInspectorPanels", (): void => {
  function panel(id: string, order: number): IAutoMovieViewerInspectorPanel {
    return {
      id,
      title: id.toUpperCase(),
      order,
      applies: (): boolean => true,
      Component: (): null => null,
    };
  }

  test("puts a host's panels among the own ones by order, then by id", (): void => {
    const own: string[] = joinInspectorPanels([]).map(({ id }): string => id);
    const ids: string[] = joinInspectorPanels([
      panel("water", 650),
      panel("boiler", 650),
      panel("first", 0),
    ]).map(({ id }): string => id);
    assert.equal(ids[0], "first");
    const at: number = ids.indexOf("diagnostics");
    assert.deepEqual(ids.slice(at - 3, at + 1), ["picks", "boiler", "water", "diagnostics"]);
    assert.deepEqual(ids.filter((id): boolean => own.includes(id)), own);
  });

  test("refuses two panels with one id by both titles", (): void => {
    assert.throws(
      (): unknown => joinInspectorPanels([panel("marks", 1)]),
      /"Marks" and "MARKS"/,
    );
  });
});
