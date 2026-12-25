import type { JSX } from "react";

/**
 * The entries of a request's list whose pictures the page draws beside each
 * other: which one the controls below edit, and how to add and remove one. A
 * list keeps at least one entry, and one alone needs no choice.
 */
export function InspectorEntryList(
  props: IInspectorEntryListProps,
): JSX.Element {
  const { name, entries, chosen, choose, add, remove }: typeof props = props;
  const several: boolean = entries.length > 1;
  return (
    <div className="am-bar" role="group" aria-label={`Every ${name} drawn`}>
      {several
        ? entries.map(
            (entry: string, index: number): JSX.Element => (
              <button
                key={index}
                type="button"
                aria-pressed={index === chosen}
                onClick={(): void => choose(index)}
              >
                {entry}
              </button>
            ),
          )
        : null}
      {add === null ? null : (
        <button
          type="button"
          title={`Draw another ${name} beside ${several ? "these" : "this one"}`}
          onClick={add}
        >
          add a {name}
        </button>
      )}
      {several ? (
        <button
          type="button"
          onClick={(): void => {
            choose(Math.min(chosen, entries.length - 2));
            remove(chosen);
          }}
        >
          remove {entries[chosen]}
        </button>
      ) : null}
    </div>
  );
}

interface IInspectorEntryListProps {
  /** What one entry is. */
  readonly name: string;

  /** The text of each entry. */
  readonly entries: readonly string[];

  /** Index of the entry the controls edit. */
  readonly chosen: number;

  /** Let the controls edit another entry. */
  readonly choose: (index: number) => void;

  /** Add an entry, or null when there is none to add. */
  readonly add: (() => void) | null;

  /** Remove an entry. */
  readonly remove: (index: number) => void;
}
