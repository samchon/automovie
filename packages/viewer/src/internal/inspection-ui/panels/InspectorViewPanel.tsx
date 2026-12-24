import type {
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

import type { AutoMovieViewerInspector } from "../../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import { UNDRAWN_INSPECTOR_VIEW } from "../../inspection/UNDRAWN_INSPECTOR_VIEW";
import { addInspectorView } from "../../inspection/addInspectorView";
import { chooseInspectorView } from "../../inspection/chooseInspectorView";
import { findInspectorViewOption } from "../../inspection/findInspectorViewOption";
import { InspectorCommandButton } from "../InspectorCommandButton";
import { InspectorEntryList } from "../InspectorEntryList";

/**
 * View: the subject's camera, one of its own cameras, a fitted viewpoint with orthographic projection, following each second and a focus, or a fixed camera by coordinates, typed with any scale, up and clips its text carries.
 *
 * The page draws every view of the request, and the panel edits one of them, the first until another is chosen; views are added and removed here too. The list keeps the kinds apart, so a camera of the scene may have any name. A view the scene does not have stays listed as missing. Choosing the fixed camera keeps the picture: it writes the camera last drawn. Another viewpoint keeps how the last one was fitted. A fixed camera and a focus pattern are typed and dispatched when the field is left or Enter is pressed.
 */
export function InspectorViewPanel(
  props: IProps,
): JSX.Element {
  const {
    request,
    view: index,
    chooseView,
    facts,
    cameras,
    commands,
    dispatch,
  }: typeof props.context = props.context;
  const framing: AutoMovieViewerInspector.ICommand | undefined = commands.find(
    ({ id }: AutoMovieViewerInspector.ICommand): boolean => id === "view.frame",
  );
  const text: string = request.views[index]!;
  const view: IAutoMovieInspectionView =
    AutoMovieRenderInspectionRequest.parseView(text);
  const [typed, setTyped] = useState<string | null>(null);
  const fit: RefObject<IFit> = useRef<IFit>(UNFITTED);
  function list(views: string[]): void {
    dispatch({
      type: "edit",
      edits: [{ type: "set", field: "views", value: views }],
    });
  }
  function write(next: string): void {
    list(
      request.views.map((other: string, order: number): string =>
        order === index ? next : other,
      ),
    );
  }
  function send(next: IAutoMovieInspectionView): void {
    write(AutoMovieRenderInspectionRequest.formatView(next));
  }

  // Before the subject is ready the list holds the two views every subject has.
  const options: readonly IOption[] = facts?.viewOptions ?? UNREAD;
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
      const held: IAutoMovieViewerInspectorScene.IViewResult =
        cameras?.holdView(text) ?? UNDRAWN_INSPECTOR_VIEW;
      if (held.success) write(held.view);
      else dispatch({ type: "refuse", error: held.reason });
    } else send(chooseInspectorView(options, option, fit.current));
  }
  const added: string | null = addInspectorView(
    options,
    request.views,
    view.type === "named" && !own ? view : UNFITTED,
  );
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
    <fieldset>
      <legend>View</legend>
      <InspectorEntryList
        name="view"
        entries={request.views}
        chosen={index}
        choose={(next: number): void => {
          setTyped(null);
          chooseView(next);
        }}
        add={
          added === null
            ? null
            : (): void => {
                setTyped(null);
                list([...request.views, added]);
                chooseView(request.views.length);
              }
        }
        remove={(gone: number): void =>
          list(
            request.views.filter(
              (_: string, order: number): boolean => order !== gone,
            ),
          )
        }
      />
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
                      option.kind === "fixed" && facts === null
                        ? "No picture has been drawn yet."
                        : undefined
                    }
                    disabled={
                      option.kind === "fixed" &&
                      facts === null &&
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
            {facts === null ? view.name : `${view.name} (missing)`}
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
        >
          <label className="am-line">
            <input
              type="checkbox"
              checked={view.orthographic}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                send({ ...view, orthographic: event.target.checked })
              }
            />{" "}
            orthographic
          </label>
          <label className="am-line">
            <input
              type="checkbox"
              checked={view.follow}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                send({ ...view, follow: event.target.checked })
              }
            />{" "}
            follow each second
          </label>
          <label className="am-line">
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
          <label className="am-line">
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
      {framing === undefined ? null : (
        <InspectorCommandButton command={framing} context={props.context} />
      )}
    </fieldset>
  );
}

interface IProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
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
