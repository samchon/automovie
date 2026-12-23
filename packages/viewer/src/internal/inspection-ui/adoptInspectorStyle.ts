import { INSPECTOR_STYLE } from "./INSPECTOR_STYLE";

/**
 * Give the document or shadow tree an element is in the inspector's style
 * sheet, once however many inspectors it holds. The sheet is adopted, so a page
 * whose policy forbids inline styles is no obstacle.
 */
export function adoptInspectorStyle(element: Element): void {
  const root: Node = element.getRootNode();
  if (!("adoptedStyleSheets" in root)) return;
  const tree: DocumentOrShadowRoot = root as Node & DocumentOrShadowRoot;
  // A sheet serves only the document it was made for.
  const page: Document = element.ownerDocument;
  let sheet: CSSStyleSheet | undefined = SHEETS.get(page);
  if (sheet === undefined) {
    const view: typeof globalThis = (page.defaultView ??
      globalThis) as typeof globalThis;
    sheet = new view.CSSStyleSheet();
    sheet.replaceSync(INSPECTOR_STYLE);
    SHEETS.set(page, sheet);
  }
  if (!tree.adoptedStyleSheets.includes(sheet))
    tree.adoptedStyleSheets = [...tree.adoptedStyleSheets, sheet];
}

/** The sheet of each document. */
const SHEETS: WeakMap<Document, CSSStyleSheet> = new WeakMap();
