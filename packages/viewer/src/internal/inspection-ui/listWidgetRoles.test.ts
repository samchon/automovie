import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listWidgetRoles } from "./listWidgetRoles";

describe("listWidgetRoles", (): void => {
  test("holds every concrete role a person operates and no abstract one", (): void => {
    // The widget and composite roles of WAI-ARIA 1.2, sections 5.3.2, with
    // the rows and headers that inherit from them.
    assert.deepEqual(
      listWidgetRoles().sort(),
      [
        "button", "checkbox", "columnheader", "combobox", "grid", "gridcell",
        "link", "listbox", "menu", "menubar", "menuitem", "menuitemcheckbox",
        "menuitemradio", "option", "progressbar", "radio", "radiogroup", "row",
        "rowheader", "scrollbar", "searchbox", "separator", "slider",
        "spinbutton", "switch", "tab", "tablist", "tabpanel", "textbox", "tree",
        "treegrid", "treeitem",
      ],
    );
  });
});
