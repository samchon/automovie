import assert from "node:assert/strict";
import { test } from "vitest";

import { INSPECTOR_STYLE } from "./INSPECTOR_STYLE";
import { adoptInspectorStyle } from "./adoptInspectorStyle";

/** A sheet that keeps its text. */
class Sheet {
  public text: string = "";

  /** Take a whole new text. */
  public replaceSync(text: string): void {
    this.text = text;
  }
}

test("styles the tree of an inspector until it is released, and leaves the page's own sheets", (): void => {
  const own: Sheet = new Sheet();
  const tree: { adoptedStyleSheets: Sheet[] } = { adoptedStyleSheets: [own] };
  const element: Element = {
    getRootNode: (): object => tree,
    ownerDocument: { defaultView: { CSSStyleSheet: Sheet } },
  } as unknown as Element;
  function read(): string[] {
    return tree.adoptedStyleSheets.map(({ text }): string => text);
  }

  const first: () => void = adoptInspectorStyle(element);
  const second: () => void = adoptInspectorStyle(element);
  assert.equal(tree.adoptedStyleSheets[0], own);
  first();
  first();
  assert.deepEqual(read(), ["", INSPECTOR_STYLE]);
  second();
  assert.deepEqual(tree.adoptedStyleSheets, [own]);
});

test("asks nothing of a tree that takes no sheets", (): void => {
  const element: Element = { getRootNode: (): object => ({}) } as unknown as Element;
  assert.doesNotThrow((): void => adoptInspectorStyle(element)());
});
