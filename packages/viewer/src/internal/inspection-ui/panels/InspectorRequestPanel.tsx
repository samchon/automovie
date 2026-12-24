import { AutoMovieRenderCapture } from "@automovie/render";
import {
  useState,
  type ChangeEvent,
  type Dispatch,
  type JSX,
  type SetStateAction,
} from "react";

import type { AutoMovieViewerInspector } from "../../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import { formatInspectorOptions } from "../../inspection/formatInspectorOptions";

/**
 * Copy or edit the address and, when the host offers a command, copy its
 * capture command as the chosen offer writes it.
 *
 * The query field dispatches edits on blur or Enter. A refused edit keeps the
 * previous request. The command is read-only and starts with the first offer.
 * Copying reports success in a live status region, or tells the reader to
 * select the text if clipboard access is unavailable.
 */
export function InspectorRequestPanel(
  props: IProps,
): JSX.Element {
  const { request, dispatch, captureOffers }: typeof props.context =
    props.context;
  const [typed, setTyped] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [copied, setCopied]: [
    string | null,
    Dispatch<SetStateAction<string | null>>,
  ] = useState<string | null>(null);
  function commit(): void {
    if (typed === null) return;
    setTyped(null);
    dispatch({ type: "text", text: typed });
  }
  // A page outside a secure context has no clipboard, and a page may be
  // refused it; either is reported with what to do instead.
  async function copy(
    name: string,
    text: string,
  ): Promise<void> {
    const refused: string = `Select the ${name} and copy it.`;
    const clipboard: Clipboard | undefined = (
      navigator as Navigator & { clipboard?: Clipboard }
    ).clipboard;
    if (clipboard === undefined) {
      setCopied(refused);
      return;
    }
    try {
      await clipboard.writeText(text);
      setCopied(`The ${name} was copied.`);
    } catch {
      setCopied(refused);
    }
  }
  const address: string =
    typed ?? AutoMovieRenderCapture.formatPlanAddress(request);
  const offer: AutoMovieViewerInspector.ICaptureCommandOffer | undefined =
    captureOffers.find(
      ({ id }: AutoMovieViewerInspector.ICaptureCommandOffer): boolean =>
        id === chosen,
    ) ?? captureOffers[0];
  const command: AutoMovieViewerInspector.ICommandText | undefined =
    offer?.format(formatInspectorOptions(request));
  return (
    <div>
      <label className="am-line am-gap">
        Address
        <span className="am-copy">
          <input
            aria-label="Request address"
            value={address}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              setTyped(event.target.value)
            }
            onBlur={commit}
            onKeyDown={(event: { key: string }): void => {
              if (event.key === "Enter") commit();
            }}
          />
          <button
            type="button"
            onClick={(): void => void copy("address", address)}
          >
            Copy address
          </button>
        </span>
      </label>
      {offer === undefined || captureOffers.length < 2 ? null : (
        <label className="am-line">
          Shell{" "}
          <select
            aria-label="Command shell"
            value={offer.id}
            onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
              setChosen(event.target.value)
            }
          >
            {captureOffers.map(
              ({
                id,
                label,
              }: AutoMovieViewerInspector.ICaptureCommandOffer): JSX.Element => (
                <option key={id} value={id}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>
      )}
      {command === undefined ? null : (
        <>
          <label className="am-line">
            Capture command
            <span className="am-copy">
              <input
                aria-label="Capture command"
                readOnly
                value={command.text ?? ""}
              />
              <button
                type="button"
                disabled={command.text === null}
                onClick={(): void => void copy("command", command.text ?? "")}
              >
                Copy command
              </button>
            </span>
          </label>
          {command.note === null ? null : (
            <p role="note">{command.note}</p>
          )}
        </>
      )}
      {/* The live region stays mounted and only its text changes, so each
          copy's note is announced. */}
      <p role="status">{copied ?? ""}</p>
    </div>
  );
}

interface IProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
