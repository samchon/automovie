import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";

/** Chooses the subject, when the page has more than one. */
export function InspectorSubjectField(
  props: IInspectorSubjectFieldProps,
): JSX.Element | null {
  if (props.names.length < 2) return null;
  return (
    <label className="am-line am-gap">
      Subject{" "}
      <select
        value={props.chosen}
        onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
          props.dispatch({
            type: "subject",
            name: event.target.value === "" ? null : event.target.value,
          })
        }
      >
        <option value="">(choose)</option>
        {props.names.map(
          (name: string): JSX.Element => (
            <option key={name} value={name}>
              {name}
            </option>
          ),
        )}
      </select>
    </label>
  );
}

interface IInspectorSubjectFieldProps {
  /** The page's subjects. */
  readonly names: readonly string[];

  /** The subject the request names, or the empty string. */
  readonly chosen: string;

  /** Where the choice goes. */
  readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
