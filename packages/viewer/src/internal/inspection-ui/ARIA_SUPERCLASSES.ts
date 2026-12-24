/**
 * Superclass roles of the WAI-ARIA 1.2 roles a person operates, and of the
 * abstract roles between them and `widget`.
 *
 * A focusable `separator` and a `tabpanel` are listed under the widget roles
 * too, although their own superclasses are structural.
 *
 * @reference WAI-ARIA 1.2, sections 5.3.1 to 5.3.3 and the superclass field of
 *   each role in section 5.4.
 */
export const ARIA_SUPERCLASSES: Readonly<Record<string, readonly string[]>> = {
  command: ["widget"],
  composite: ["widget"],
  input: ["widget"],
  select: ["composite"],
  button: ["command"],
  checkbox: ["input"],
  columnheader: ["gridcell"],
  combobox: ["input"],
  grid: ["composite"],
  gridcell: ["widget"],
  link: ["command"],
  listbox: ["select"],
  menu: ["select"],
  menubar: ["menu"],
  menuitem: ["command"],
  menuitemcheckbox: ["menuitem"],
  menuitemradio: ["menuitem"],
  option: ["input"],
  progressbar: ["widget"],
  radio: ["input"],
  radiogroup: ["select"],
  row: ["widget"],
  rowheader: ["gridcell"],
  scrollbar: ["widget"],
  searchbox: ["textbox"],
  separator: ["widget"],
  slider: ["input"],
  spinbutton: ["composite", "input"],
  switch: ["checkbox"],
  tab: ["widget"],
  tablist: ["composite"],
  tabpanel: ["widget"],
  textbox: ["input"],
  tree: ["select"],
  treegrid: ["grid", "tree"],
  treeitem: ["option"],
};
