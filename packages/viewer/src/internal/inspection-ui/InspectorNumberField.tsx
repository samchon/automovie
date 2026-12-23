import {
  useId,
  useState,
  type ChangeEvent,
  type JSX,
  type KeyboardEvent,
} from "react";

/**
 * A number a person types or picks from suggestions. It is committed when the
 * field is left, on Enter, or as soon as it equals a suggestion. A number its
 * owner refuses keeps the present value and says why.
 */
export function InspectorNumberField(
  props: IInspectorNumberFieldProps,
): JSX.Element {
  const list: string = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  function commit(text: string): void {
    setTyped(null);
    try {
      props.commit(Number(text));
      setRefusal(null);
    } catch (error: unknown) {
      setRefusal(error instanceof Error ? error.message : String(error));
    }
  }
  return (
    <label>
      {props.label}{" "}
      <input
        type="number"
        step="any"
        aria-label={props.name ?? props.label}
        aria-invalid={refusal !== null}
        title={refusal ?? undefined}
        list={props.suggestions === undefined ? undefined : list}
        value={typed ?? String(props.value)}
        style={{ width: "6em" }}
        onChange={(event: ChangeEvent<HTMLInputElement>): void => {
          const text: string = event.target.value;
          if (props.suggestions?.some((value) => String(value) === text))
            commit(text);
          else setTyped(text);
        }}
        onBlur={(): void => {
          if (typed !== null && typed !== "") commit(typed);
          else setTyped(null);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>): void => {
          if (event.key === "Enter" && typed !== null && typed !== "")
            commit(typed);
        }}
      />
      {props.suggestions === undefined ? null : (
        <datalist id={list}>
          {props.suggestions.map(
            (value: number): JSX.Element => (
              <option key={value} value={String(value)} />
            ),
          )}
        </datalist>
      )}
    </label>
  );
}

interface IInspectorNumberFieldProps {
  /** Text before the field. */
  label: string;

  /** Accessible name, the label when omitted. */
  name?: string;

  /** The value in force. */
  value: number;

  /** Values offered in the field's list. They limit nothing. */
  suggestions?: readonly number[];

  /** Take a number, or throw why it is refused. */
  commit: (value: number) => void;
}
