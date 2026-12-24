import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { INSPECTOR_COMMANDS } from "./INSPECTOR_COMMANDS";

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
  const taken: { key: IKey; id: string }[] = [];
  for (const { id, keys } of commands)
    for (const key of keys) {
      const other: (typeof taken)[number] | undefined = taken.find(
        (entry): boolean => meets(entry.key, key),
      );
      if (other !== undefined)
        throw new Error(
          `The commands "${other.id}" and "${id}" both answer the key "${key.key}".`,
        );
      taken.push({ key, id });
    }
  return commands;
}

/** Whether one press can match both keys. */
function meets(a: IKey, b: IKey): boolean {
  return (
    a.key.toLowerCase() === b.key.toLowerCase() &&
    (a.ctrl ?? false) === (b.ctrl ?? false) &&
    (a.alt ?? false) === (b.alt ?? false) &&
    (a.shift === undefined || b.shift === undefined || a.shift === b.shift)
  );
}

type IKey = AutoMovieViewerInspector.ICommandKey;
