import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { INSPECTOR_COMMANDS } from "./INSPECTOR_COMMANDS";
import { foldInspectorKey } from "./foldInspectorKey";

/**
 * The inspector's commands with a host's: one with the id of an own command
 * replaces it in place, and every other follows.
 *
 * @throws {Error} When two commands answer the same key.
 */
export function joinInspectorCommands(
  added: readonly AutoMovieViewerInspector.ICommand[] = [],
): AutoMovieViewerInspector.ICommand[] {
  const joined: Map<string, AutoMovieViewerInspector.ICommand> = new Map();
  for (const command of [...INSPECTOR_COMMANDS, ...added])
    joined.set(command.id, command);
  const commands: AutoMovieViewerInspector.ICommand[] = [...joined.values()];
  const taken: Map<string, { first: string; plain?: string; shifted?: string }> =
    new Map();
  for (const { id, keys } of commands)
    for (const { key, ctrl, alt, shift } of keys) {
      const name: string = `${ctrl ? 1 : 0}${alt ? 1 : 0}${foldInspectorKey(key)}`;
      const previous = taken.get(name);
      const entry = previous ?? { first: id };
      const other: string | undefined = shift === undefined
        ? previous?.first
        : shift ? entry.shifted : entry.plain;
      if (other !== undefined)
        throw new Error(
          `The commands "${other}" and "${id}" both answer the key "${key}".`,
        );
      if (shift !== true) entry.plain = id;
      if (shift !== false) entry.shifted = id;
      taken.set(name, entry);
    }
  return commands;
}
