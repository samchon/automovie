"use client";

import {
  type Dispatch,
  type KeyboardEvent,
  type ReactElement,
  type RefObject,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";

import type { IGalleryAdapter } from "../../gallery/IGalleryAdapter";
import type { IGalleryRequest } from "../../gallery/structures/IGalleryRequest";
import type { IGalleryView } from "../../gallery/structures/IGalleryView";
import { NamedView } from "../../stage/NamedView";
import { describeFindings, previewFindings } from "../../stage/previewFindings";

/** What the packages say of a request. */
interface IFindings {
  /** Whether a model is shown all the same. */
  readonly isShown: boolean;
  readonly summary?: string;

  /** One line for each finding. */
  readonly text: string;
}

/** A cell's side in the largest unit that keeps it a whole number. */
function side(metres: number): string {
  return metres >= 1
    ? `${Math.round(metres)} m`
    : metres >= 0.01
      ? `${Math.round(metres * 100)} cm`
      : `${Number((metres * 1000).toPrecision(1))} mm`;
}

/**
 * The 3D view of the chosen subject, with the controls that turn it.
 *
 * The view is turned by dragging, by the arrow keys while it has focus, and
 * by the buttons under it, so every way of turning has a keyboard path.
 * While a subject is built the view says so over the previous picture; when
 * the packages refuse a request the view shows their message instead, and a
 * model built with findings is shown with them.
 *
 * @param props The adapter, what to show, and the listener for what was built.
 * @returns The view.
 */
export function GalleryViewport(props: {
  /** The adapter that draws. */
  adapter: IGalleryAdapter;

  /** What to show. */
  request: IGalleryRequest;

  /** Hear what was built, or null while nothing is. */
  onView: (view: IGalleryView | null) => void;
}): ReactElement {
  const canvas: RefObject<HTMLCanvasElement | null> =
    useRef<HTMLCanvasElement>(null);
  const labels: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const stage: RefObject<IGalleryAdapter.IStage | null> =
    useRef<IGalleryAdapter.IStage | null>(null);

  // The subject and variant last drawn, which decides whether the camera is
  // put back on the whole subject.
  const shown: RefObject<string> = useRef<string>("");
  const [busy, setBusy]: [boolean, Dispatch<SetStateAction<boolean>>] =
    useState<boolean>(true);
  const [error, setError]: [
    IFindings | null,
    Dispatch<SetStateAction<IFindings | null>>,
  ] = useState<IFindings | null>(null);
  const [view, setView] = useState<IGalleryView | null>(null);
  const { adapter, request, onView } = props;

  // One stage for the life of the view.
  useEffect((): (() => void) | undefined => {
    if (canvas.current === null || labels.current === null) return undefined;
    try {
      stage.current = adapter.mount(canvas.current, labels.current);
    } catch (thrown) {
      setView(null);
      onView(null);
      setError({
        isShown: false,
        text: thrown instanceof Error ? thrown.message : String(thrown),
      });
      setBusy(false);
      return undefined;
    }
    return (): void => {
      stage.current?.unmount();
      stage.current = null;
      shown.current = "";
    };
  }, [adapter, onView]);

  // Build and draw whenever the request changes. The camera goes back to
  // the whole subject only when the subject or its variant changes.
  useEffect((): (() => void) | undefined => {
    const current: IGalleryAdapter.IStage | null = stage.current;
    if (current === null) return undefined;
    let alive: boolean = true;
    const form: string = `${request.subject}/${request.variant}`;
    setBusy(true);
    setError(null);
    current
      .show(request, form !== shown.current)
      .then((result): void => {
        if (!alive) return;
        const view = result.value;
        shown.current = view === null ? "" : form;
        setView(view);
        const findings = previewFindings(result);
        setError(findings.length === 0 && view !== null ? null :
          { isShown: view !== null, ...describeFindings(findings) });
        setBusy(false);
        onView(view);
      })
      .catch((thrown: unknown): void => {
        if (!alive) return;
        shown.current = "";
        setView(null);
        setError({
          isShown: false,
          text: thrown instanceof Error ? thrown.message : String(thrown),
        });
        setBusy(false);
        onView(null);
      });
    return (): void => {
      alive = false;
    };
  }, [adapter, request, onView]);

  function key(event: KeyboardEvent<HTMLCanvasElement>): void {
    const step: number = event.shiftKey ? 45 : 15;
    const moves: Record<string, [number, number, number]> = {
      ArrowLeft: [-step, 0, 1],
      ArrowRight: [step, 0, 1],
      ArrowUp: [0, step, 1],
      ArrowDown: [0, -step, 1],
      "+": [0, 0, 1 / 1.2],
      "=": [0, 0, 1 / 1.2],
      "-": [0, 0, 1.2],
    };
    const move: [number, number, number] | undefined = moves[event.key];
    if (move === undefined) return;
    event.preventDefault();
    stage.current?.orbit(...move);
  }

  return (
    <section className="am-viewport-region" aria-label="3D view">
      <div className="am-viewport" aria-busy={busy}>
        <canvas
          ref={canvas}
          className="am-viewport-canvas"
          tabIndex={0}
          role="img"
          aria-label={
            view === null
              ? "3D view"
              : `3D view of the ${view.name}. Arrow keys turn it, plus and minus zoom.`
          }
          onKeyDown={key}
        />
        <div ref={labels} className="am-viewport-tags" aria-hidden="true" />
        {busy ? (
          <p className="am-viewport-status" role="status">
            Building the model.
          </p>
        ) : null}
        {error === null ? null : (
          <div className={`am-viewport-error${error.isShown ? " am-viewport-findings" : ""}`} role="alert">
            <strong>{error.isShown ? "Built with findings" : "Not built"}{error.summary && ` (${error.summary})`}</strong>
            <pre className="am-message">{error.text}</pre>
          </div>
        )}
      </div>
      <div className="am-toolbar" role="group" aria-label="View">
        {NamedView.NAMES.map(
          (view: NamedView.Name): ReactElement => (
            <button
              key={view}
              type="button"
              onClick={(): void => stage.current?.view(view)}
            >
              {NamedView.label(view)}
            </button>
          ),
        )}
        <span className="am-toolbar-gap" />
        <button
          type="button"
          aria-label="Zoom in"
          onClick={(): void => stage.current?.orbit(0, 0, 1 / 1.2)}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={(): void => stage.current?.orbit(0, 0, 1.2)}
        >
          −
        </button>
      </div>
      <p className="am-muted am-hint">
        Drag to turn. With the view focused, the arrow keys turn it and the
        wheel zooms.
        {view === null
          ? ""
          : ` The floor grid has ${side(view.grid)} cells.`}
      </p>
    </section>
  );
}
