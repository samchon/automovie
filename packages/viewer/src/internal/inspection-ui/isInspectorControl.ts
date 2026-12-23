import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { listWidgetRoles } from "./listWidgetRoles";

/**
 * Whether a key's target lies in a control that answers keys itself, inside
 * the inspector: a native control, editable text or an element of a widget
 * role. A control around the inspector takes none of its keys.
 */
export function isInspectorControl(
  target: AutoMovieViewerInspector.IHandleKeyEventTarget,
  root: AutoMovieViewerInspector.IHandleKeyEventRoot | null,
): boolean {
  const control: unknown = target.closest(CONTROLS);
  return (
    control !== null &&
    (root === null || (control !== root && root.contains(control as Node)))
  );
}

/** Selects every control. A separator is one only while it takes focus. */
const CONTROLS: string = [
  "input",
  "select",
  "textarea",
  "button",
  "summary",
  "a[href]",
  "area[href]",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false" i])',
  ...listWidgetRoles().map(
    (role: string): string =>
      `[role~="${role}" i]${role === "separator" ? "[tabindex]" : ""}`,
  ),
].join(", ");
