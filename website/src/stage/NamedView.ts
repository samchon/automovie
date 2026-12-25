/**
 * The views a button of the archetype page puts the camera on. This module
 * loads no drawing library, so the page can show its buttons at once;
 * `viewAngles` tells where each view stands.
 */
export namespace NamedView {
  /** Every name, in the order of the buttons. */
  export const NAMES = ["three-quarter", "front", "right", "back", "left", "top"] as const;

  /** A view's name, one of the viewpoints that `render` publishes. */
  export type Name = (typeof NAMES)[number];

  /**
   * What a button that takes a view says.
   *
   * @param name The view.
   * @returns Its name with a capital.
   */
  export function label(name: Name): string {
    return name[0]!.toUpperCase() + name.slice(1);
  }
}
