import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionView,
  IAutoMovieInspectionViewNamed,
} from "@automovie/interface";
import { AutoMovieRenderInspectionRequest } from "@automovie/render";
import {
  useRef,
  useState,
  type ChangeEvent,
  type JSX,
  type RefObject,
} from "react";

import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import { chooseInspectorView } from "../../inspection/chooseInspectorView";
import { findInspectorViewOption } from "../../inspection/findInspectorViewOption";

/**
 * View: the subject's camera, one of its own cameras, a fitted viewpoint with orthographic projection, following each second and a focus, or a fixed camera by coordinates, typed with any scale, up and clips its text carries.
 *
 * The panel shows the request's first view, the one the page draws. The list keeps the kinds apart, so a camera of the scene may have any name. A view the scene does not have stays listed as missing. Choosing the fixed camera keeps the picture: it writes the camera last drawn. Another viewpoint keeps how the last one was fitted. A fixed camera and a focus pattern are typed and dispatched when the field is left or Enter is pressed.
 */
export function InspectorViewPanel(
  props: IProps,
): JSX.Element {
  const text: string = props.request.views[0]!;
  const view: IAutoMovieInspectionView =
    AutoMovieRenderInspectionRequest.parseView(text);
  const [typed, setTyped] = useState<string | null>(null);
  const fit: RefObject<IFit> = useRef<IFit>(UNFITTED);
  function write(next: string): void {
    props.dispatch({
      type: "edit",
      edits: [{ type: "set", field: "views", value: [next] }],
    });
  }
  function send(next: IAutoMovieInspectionView): void {
    write(AutoMovieRenderInspectionRequest.formatView(next));
  }

  // Before the subject is ready the list holds the two views every subject has.
  const options: readonly IOption[] = props.options ?? UNREAD;
  const chosen: number = findInspectorViewOption(options, view);
  const own: boolean = options[chosen]?.kind === "scene";
  const focus: string =
    view.type === "named" && view.focus?.type === "pattern"
      ? view.focus.pattern
      : "";
  function choose(option: IOption): void {
    setTyped(null);
    if (view.type === "named" && !own) fit.current = view;
    if (option.kind === "film") send({ type: "film" });
    else if (option.kind === "fixed") {
      const held: IAutoMovieViewerInspectorScene.IViewResult = props.hold();
      if (held.success) write(held.view);
      else props.dispatch({ type: "refuse", error: held.reason });
    } else send(chooseInspectorView(options, option, fit.current));
  }
  function commit(): void {
    if (typed === null) return;
    setTyped(null);
    if (view.type === "fixed") write(typed);
    else if (view.type === "named")
      send({
        ...view,
        focus: typed === "" ? null : { type: "pattern", pattern: typed },
      });
  }
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <legend
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
        }}
      >
        View
      </legend>
      <select
        aria-label="View"
        value={chosen}
        onChange={(event: ChangeEvent<HTMLSelectElement>): void => {
          const option: IOption | undefined =
            options[Number(event.target.value)];
          if (option !== undefined) choose(option);
        }}
      >
        {GROUPS.map(({ kind, label }): JSX.Element | null => {
          const entries: [number, IOption][] = [...options.entries()].filter(
            ([, option]): boolean => option.kind === kind,
          );
          return entries.length === 0 ? null : (
            <optgroup key={kind} label={label}>
              {entries.map(
                ([index, option]): JSX.Element => (
                  <option
                    key={index}
                    value={index}
                    title={
                      option.kind === "fixed" && props.options === null
                        ? "No picture has been drawn yet."
                        : undefined
                    }
                    disabled={
                      option.kind === "fixed" &&
                      props.options === null &&
                      index !== chosen
                    }
                  >
                    {"name" in option ? option.name : option.kind}
                  </option>
                ),
              )}
            </optgroup>
          );
        })}
        {chosen === -1 && view.type === "named" ? (
          <option value={-1}>
            {props.options === null ? view.name : `${view.name} (missing)`}
          </option>
        ) : null}
      </select>
      {view.type === "fixed" ? (
        <input
          aria-label="Fixed camera x,y,z:tx,ty,tz"
          value={typed ?? text}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            setTyped(event.target.value)
          }
          onBlur={commit}
          onKeyDown={(event: { key: string }): void => {
            if (event.key === "Enter") commit();
          }}
        />
      ) : null}
      {view.type === "named" ? (
        <fieldset
          disabled={own}
          title={own ? "A camera of the scene is drawn as it is." : undefined}
          style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
        >
          <label style={{ display: "block" }}>
            <input
              type="checkbox"
              checked={view.orthographic}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                send({ ...view, orthographic: event.target.checked })
              }
            />{" "}
            orthographic
          </label>
          <label style={{ display: "block" }}>
            <input
              type="checkbox"
              checked={view.follow}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                send({ ...view, follow: event.target.checked })
              }
            />{" "}
            follow each second
          </label>
          <label style={{ display: "block" }}>
            <input
              type="checkbox"
              checked={view.focus?.type === "flagged"}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                send({
                  ...view,
                  focus: event.target.checked ? { type: "flagged" } : null,
                })
              }
            />{" "}
            focus on flagged marks
          </label>
          <label style={{ display: "block" }}>
            focus{" "}
            <input
              aria-label="Focus pattern"
              placeholder="path pattern"
              value={typed ?? focus}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                setTyped(event.target.value)
              }
              onBlur={commit}
              onKeyDown={(event: { key: string }): void => {
                if (event.key === "Enter") commit();
              }}
            />
          </label>
        </fieldset>
      ) : null}
      {props.children}
    </fieldset>
  );
}

interface IProps {
  /**
   * The request shown.
   */
  request: IAutoMovieCapturePlanRequest;

  /**
   * The views the subject offers, or null before it is ready.
   */
  options: readonly IOption[] | null;

  /**
   * Write the camera last drawn as a fixed view.
   */
  hold: () => IAutoMovieViewerInspectorScene.IViewResult;

  /**
   * Further controls of the camera, such as the framing command.
   */
  children?: JSX.Element | null;

  /**
   * Where edits go.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}

type IOption = IAutoMovieViewerInspectorScene.IViewOption;

/** How a viewpoint is fitted. */
type IFit = Pick<
  IAutoMovieInspectionViewNamed,
  "orthographic" | "follow" | "focus"
>;

/** The fit of a viewpoint before any was drawn. */
const UNFITTED: IFit = { orthographic: false, follow: false, focus: null };

/** The views every subject has. */
const UNREAD: readonly IOption[] = [{ kind: "film" }, { kind: "fixed" }];

/** The list's groups in order. */
const GROUPS: readonly { kind: IOption["kind"]; label: string }[] = [
  { kind: "film", label: "Film" },
  { kind: "scene", label: "Scene cameras" },
  { kind: "viewpoint", label: "Viewpoints" },
  { kind: "fixed", label: "Fixed" },
];
