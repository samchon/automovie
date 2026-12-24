import type { JSX } from "react";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { describeInspectorCommand } from "./describeInspectorCommand";

/** A command's button, which says what it does, its keys and why it is off. */
export function InspectorCommandButton(props: IProps): JSX.Element {
  const { command, context }: IProps = props;
  const refusal: string | null = command.refusal?.(context) ?? null;
  const text: string = describeInspectorCommand(command);
  return (
    <button
      type="button"
      aria-label={props.text ?? command.label}
      aria-disabled={refusal !== null}
      title={refusal === null ? text : `${text}: ${refusal}`}
      onClick={(): void => {
        if (refusal === null) command.run(context);
      }}
    >
      {props.text ?? command.symbol ?? command.label}
    </button>
  );
}

interface IProps {
  /** The command run. */
  command: AutoMovieViewerInspector.ICommand;

  /** What it runs on. */
  context: AutoMovieViewerInspector.ICommandContext;

  /** Text shown in place of the command's own. */
  text?: string;
}
