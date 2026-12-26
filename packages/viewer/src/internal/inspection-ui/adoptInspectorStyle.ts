import { INSPECTOR_STYLE } from "./INSPECTOR_STYLE";

/**
 * Give the document or shadow tree an element is in the inspector's style sheet
 * until the returned release is called. The sheet is adopted, so a page whose
 * policy forbids inline styles is no obstacle.
 *
 * @param element An element of the inspector.
 * @returns A release that takes this sheet out again and no other.
 */
export function adoptInspectorStyle(element: Element): () => void {
  const root: Node = element.getRootNode();
  if (!("adoptedStyleSheets" in root)) return (): void => {};
  const tree: DocumentOrShadowRoot = root as Node & DocumentOrShadowRoot;
  // A sheet serves only the document it was made for.
  const view: typeof globalThis = (element.ownerDocument.defaultView ??
    globalThis) as typeof globalThis;
  const sheet: CSSStyleSheet = new view.CSSStyleSheet();
  sheet.replaceSync(INSPECTOR_STYLE);
  tree.adoptedStyleSheets = [...tree.adoptedStyleSheets, sheet];
  return (): void => {
    tree.adoptedStyleSheets = tree.adoptedStyleSheets.filter(
      (kept: CSSStyleSheet): boolean => kept !== sheet,
    );
  };
}
