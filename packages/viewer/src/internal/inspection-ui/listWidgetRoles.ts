import { ARIA_SUPERCLASSES } from "./ARIA_SUPERCLASSES";

/** The concrete roles whose superclasses reach `widget`. */
export function listWidgetRoles(): string[] {
  function operated(role: string): boolean {
    return (
      role === "widget" || (ARIA_SUPERCLASSES[role] ?? []).some(operated)
    );
  }
  return Object.keys(ARIA_SUPERCLASSES).filter(
    (role: string): boolean => !ABSTRACT.has(role) && operated(role),
  );
}

/** Roles of the taxonomy that no element carries. */
const ABSTRACT: ReadonlySet<string> = new Set([
  "command",
  "composite",
  "input",
  "select",
]);
