import type {
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderDraw,
  type IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type JSX,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorProps } from "../../inspector/IAutoMovieViewerInspectorProps";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";
import type { IInspectorDiagnosticFeed } from "../inspection/IInspectorDiagnosticFeed";
import type { IInspectorPickEntry } from "../inspection/IInspectorPickEntry";
import { createInspectorDiagnosticFeed } from "../inspection/createInspectorDiagnosticFeed";
import { createInspectorState } from "../inspection/createInspectorState";
import { describeInspectorFinding } from "../inspection/describeInspectorFinding";
import { describeInspectorPicks } from "../inspection/describeInspectorPicks";
import { describeInspectorTime } from "../inspection/describeInspectorTime";
import {
  groupInspectorIncidents,
  type IInspectorIncidentGroup,
} from "../inspection/groupInspectorIncidents";
import { UNDRAWN_INSPECTOR_VIEW } from "../inspection/UNDRAWN_INSPECTOR_VIEW";
import { mountInspectorScene } from "../inspection/mountInspectorScene";
import { reduceInspectorState } from "../inspection/reduceInspectorState";
import { InspectorDiagnosticStatus } from "./InspectorDiagnosticStatus";
import { InspectorSoundSwitch } from "./InspectorSoundSwitch";
import { createInspectorCanvasHost } from "./createInspectorCanvasHost";
import { PREVIEW_RATES } from "./PREVIEW_RATES";
import { InspectorCommandButton } from "./InspectorCommandButton";
import { describeInspectorCommand } from "./describeInspectorCommand";
import { joinInspectorCommands } from "./joinInspectorCommands";
import { InspectorDiagnosticsPanel } from "./panels/InspectorDiagnosticsPanel";
import { InspectorMarksPanel } from "./panels/InspectorMarksPanel";
import { InspectorMotionTrailPanel } from "./panels/InspectorMotionTrailPanel";
import { InspectorPickPanel } from "./panels/InspectorPickPanel";
import { InspectorRequestPanel } from "./panels/InspectorRequestPanel";
import { InspectorSelectionPanel } from "./panels/InspectorSelectionPanel";
import { InspectorShadePanel } from "./panels/InspectorShadePanel";
import { InspectorTimePanel } from "./panels/InspectorTimePanel";
import { InspectorViewPanel } from "./panels/InspectorViewPanel";
import { runInspectorKey } from "./runInspectorKey";
import { summarizeInspectorPaths } from "./summarizeInspectorPaths";

/** Compose the inspector panels and keep them synchronized with one mounted scene. */
export function InspectorPage(
  props: IAutoMovieViewerInspectorProps,
): JSX.Element {
  const [state, dispatch] = useReducer(
    reduceInspectorState,
    props.initialText,
    createInspectorState,
  );
  const [playhead] = useState<AutoMovieViewerInspectorPlayhead>(
    (): AutoMovieViewerInspectorPlayhead =>
      new AutoMovieViewerInspectorPlayhead(),
  );
  const [facts, setFacts] =
    useState<IAutoMovieViewerInspectorScene.IFacts | null>(null);
  const [legend, setLegend] = useState<IAutoMovieInspectionLegendEntry[]>([]);
  const [labels, setLabels] =
    useState<IAutoMovieViewerInspectorScene.ILabels>(UNLABELLED);
  const [motionTrails, setMotionTrails] = useState<{
    readonly trails: readonly IAutoMovieInspectionTrail[];
    readonly seconds: number;
  } | null>(null);
  const [picks, setPicks] = useState<readonly IAutoMovieInspectionPick[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  // Each painted sample publishes a packet, so only its readers follow it.
  const [diagnostics] = useState<IInspectorDiagnosticFeed>(
    createInspectorDiagnosticFeed,
  );
  // Every incident in the order reported.
  const [incidents, setIncidents] = useState<
    readonly IAutoMovieViewerInspectorScene.IIncident[]
  >([]);
  const faults: IInspectorIncidentGroup[] = useMemo(
    (): IInspectorIncidentGroup[] => groupInspectorIncidents(incidents),
    [incidents],
  );
  const reported: number = faults.reduce(
    (sum: number, { visits }: IInspectorIncidentGroup): number =>
      sum + visits.length,
    0,
  );
  const [witnesses, setWitnesses] = useState<boolean>(true);
  // The wish outlives the subject; what the sound does belongs to the mount.
  const [audible, setAudible] = useState<boolean>(false);
  const [sound, setSound] =
    useState<IAutoMovieViewerInspectorScene.ISoundState>(SILENT);
  const [drawing, setDrawing] =
    useState<AutoMovieViewerDisplay.IDrawingSize | null>(null);
  const { readSound } = props;
  const [commands] = useState<AutoMovieViewerInspector.ICommand[]>(
    (): AutoMovieViewerInspector.ICommand[] =>
      joinInspectorCommands(props.commands),
  );
  const canvas: RefObject<HTMLCanvasElement | null> =
    useRef<HTMLCanvasElement>(null);
  const scene: RefObject<IAutoMovieViewerInspectorScene | null> =
    useRef<IAutoMovieViewerInspectorScene>(null);
  const { onRequestChange } = props;

  // A subject the request cannot name is shown as an error, with the subject choice still offered.
  const names: string[] = Object.keys(props.subjects);
  let name: string | null = null;
  let unnamed: string | null = null;
  try {
    name = AutoMovieRenderDraw.selectAutoMovieDrawSubject(
      names,
      state.request.subject,
    );
  } catch (error) {
    unnamed = error instanceof Error ? error.message : String(error);
  }

  // The scene lives as long as its subject; the effect reruns only then, so the request it captures is the one in force at mount.
  const request: IAutoMovieViewerInspectorState["request"] = state.request;
  const subject: IAutoMovieRenderDrawSubject | null =
    name === null ? null : props.subjects[name]!;
  useEffect((): (() => void) | undefined => {
    if (canvas.current === null || subject === null || name === null)
      return undefined;
    let fps: number | null = null;
    const mounted: IAutoMovieViewerInspectorScene =
      mountInspectorScene({
        subject,
        name,
        request,
        playhead,
        host: createInspectorCanvasHost(canvas.current),
        readSound,
        report: {
          ready: (next: IAutoMovieViewerInspectorScene.IFacts): void => {
            fps = next.fps;
            setFacts(next);
          },
          legend: setLegend,
          labels: setLabels,
          motionTrails: (trails, seconds): void =>
            setMotionTrails(trails.length === 0 ? null : { trails, seconds }),
          picks: setPicks,
          drawing: setDrawing,
          sound: (
            next: IAutoMovieViewerInspectorScene.ISoundState,
          ): void => {
            setSound(next);
            // A sound that failed is off, and turning it on tries again.
            if (next.status === "off") setAudible(false);
          },
          error: setFailure,
          diagnostics: diagnostics.publish,
          diagnosticIncident: (
            entry: IAutoMovieViewerInspectorScene.IIncident,
          ): void => {
            setIncidents(
              (
                list: readonly IAutoMovieViewerInspectorScene.IIncident[],
              ): readonly IAutoMovieViewerInspectorScene.IIncident[] => [
                ...list,
                entry,
              ],
            );
            if (entry.kind === "first")
              console.error(
                `AutoMovie ${describeInspectorFinding(entry.observation, fps)}`,
                entry.observation,
              );
            else
              console.error(
                `AutoMovie ${entry.episode.first.finding.paths.join(" / ")} ${entry.basis === "frames" ? "on consecutive frames" : "in painted playback samples, unchecked between them,"} from ${describeInspectorTime(entry.firstSample, fps)} to ${describeInspectorTime(entry.episode.last, fps)}. Worst ${entry.basis === "frames" ? "measured" : "observed"} at ${describeInspectorFinding(entry.episode.worst, fps)}`,
                entry.episode,
              );
          },
          refused: (
            drawn: IAutoMovieViewerInspectorState["request"],
            message: string,
          ): void =>
            dispatch({ type: "restore", request: drawn, error: message }),
        },
      });
    scene.current = mounted;
    return (): void => {
      scene.current = null;
      mounted.dispose();
      // Nothing the ended mount reported describes the next subject.
      setFacts(null);
      setLegend([]);
      setLabels(UNLABELLED);
      setMotionTrails(null);
      setPicks([]);
      setFailure(null);
      diagnostics.publish(null);
      setIncidents([]);
      setSound(SILENT);
      setDrawing(null);
    };
  }, [subject, name, playhead, diagnostics, readSound]);

  // Witness visibility is a display choice the mount reads on its next frame.
  useEffect((): void => {
    scene.current?.overlay(witnesses);
  }, [witnesses, subject]);

  // The first turn opens the audio device, which a browser allows once the
  // person has used the page, as the switch does.
  useEffect((): void => {
    scene.current?.sound(audible);
  }, [audible, subject, readSound]);

  // Every request reaches the scene and the page's address.
  useEffect((): void => {
    scene.current?.apply(request);
    onRequestChange?.(AutoMovieRenderCapture.formatPlanAddress(request));
  }, [request, onRequestChange]);

  // The column of sections moves under the transport when the inspector is
  // too narrow for both, measured on the inspector itself, since the page's
  // width is not the component's.
  const root: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow]: [boolean, Dispatch<SetStateAction<boolean>>] =
    useState<boolean>(false);
  useEffect((): (() => void) | undefined => {
    if (root.current === null || typeof ResizeObserver === "undefined")
      return undefined;
    const observer: ResizeObserver = new ResizeObserver(
      (entries: ResizeObserverEntry[]): void =>
        setNarrow((entries[0]?.contentRect.width ?? NARROW) < NARROW),
    );
    observer.observe(root.current);
    return (): void => observer.disconnect();
  }, []);

  // The commands' keys, while focus is in the inspector; a press that a
  // control or the page answers itself stays with it.
  const cameras: Required<AutoMovieViewerInspector.ICommandContext>["cameras"] =
    {
      holdView: (): IAutoMovieViewerInspectorScene.IViewResult =>
        scene.current?.holdView() ?? UNDRAWN_INSPECTOR_VIEW,
      frameView: (): IAutoMovieViewerInspectorScene.IViewResult =>
        scene.current?.frameView() ?? UNDRAWN_INSPECTOR_VIEW,
    };
  const context: AutoMovieViewerInspector.ICommandContext = {
    playhead,
    fps: facts?.fps ?? null,
    ...(facts === null ? {} : { cameras }),
    dispatch,
  };
  const framing: AutoMovieViewerInspector.ICommand | undefined = commands.find(
    ({ id }): boolean => id === "view.frame",
  );
  function keys(event: KeyboardEvent<HTMLDivElement>): void {
    const ran: boolean = runInspectorKey(
      {
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        defaultPrevented: event.defaultPrevented,
        isComposing: event.nativeEvent.isComposing,
        // The key goes to the focused element, which is the event's target.
        target: event.currentTarget.ownerDocument.activeElement,
        root: event.currentTarget,
      },
      commands,
      context,
    );
    if (ran) event.preventDefault();
  }

  const inspection: IAutoMovieViewerInspectorState["request"]["inspection"] =
    request.inspection;
  const picked: IInspectorPickEntry[] = describeInspectorPicks(
    inspection.pick,
    picks,
  );
  return (
    <div
      ref={root}
      onKeyDown={keys}
      style={{
        display: "flex",
        flexDirection: narrow ? "column" : "row",
        gap: 12,
        fontFamily: "sans-serif",
        fontSize: 13,
      }}
    >
      <div style={{ flex: "1 1 auto", minWidth: 0 }}>
        <div style={{ position: "relative" }}>
          <canvas
            ref={canvas}
            tabIndex={0}
            role="application"
            aria-label={`The inspected picture. ${commands
              .filter(({ keys: own }): boolean => own.length !== 0)
              .map(describeInspectorCommand)
              .join(", ")}`}
            style={{
              display: "block",
              width: "100%",
              aspectRatio:
                facts === null ? "16 / 9" : `${facts.width} / ${facts.height}`,
              background: "#222",
            }}
          />
          {labels.labels.map(
            (
              label: IAutoMovieViewerInspectorScene.ILabels["labels"][number],
            ): JSX.Element => (
              <span
                key={label.path}
                aria-label={label.path || "(root)"}
                style={{
                  position: "absolute",
                  left: label.left,
                  top: label.top,
                  width: label.width,
                  height: labels.lineHeight,
                  fontSize: labels.lineHeight * (2 / 3),
                  lineHeight: `${labels.lineHeight}px`,
                  fontFamily: "monospace",
                  background: "#000",
                  color: "#fff",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  pointerEvents: "none",
                }}
              >
                {label.text}
              </span>
            ),
          )}
          {picked.map(
            (entry: IInspectorPickEntry): JSX.Element => (
              <span
                key={`pick-${entry.label}`}
                aria-label={`Picked point ${entry.label}, ${entry.point}`}
                style={{
                  position: "absolute",
                  left: entry.left,
                  top: entry.top,
                  width: PICK_MARKER,
                  height: PICK_MARKER,
                  marginLeft: -PICK_MARKER / 2,
                  marginTop: -PICK_MARKER / 2,
                  boxSizing: "border-box",
                  border: "2px solid #fff",
                  borderRadius: "50%",
                  outline: "1px solid #000",
                  background: "#e0f",
                  color: "#fff",
                  fontFamily: "monospace",
                  fontSize: 10,
                  lineHeight: `${PICK_MARKER - 4}px`,
                  textAlign: "center",
                  pointerEvents: "none",
                }}
              >
                {entry.label}
              </span>
            ),
          )}
        </div>
        {drawing === null || drawing.wanted === null ? null : (
          <p role="status" style={{ margin: "4px 0" }}>
            Drawn at {drawing.device.width} × {drawing.device.height} of{" "}
            {drawing.wanted.width} × {drawing.wanted.height} pixels, the most
            the graphics device gives.
          </p>
        )}
        {labels.dropped > 0 && (
          <details>
            <summary>
              {labels.dropped} requested labels omitted from the picture
            </summary>
            <ul>
              {labels.droppedLabels.map(
                (label: IAutoMovieInspectionDroppedLabel): JSX.Element => (
                  <li key={label.path}>
                    {label.path || "(root)"}: {DROP_REASONS[label.reason]}
                  </li>
                ),
              )}
            </ul>
          </details>
        )}
        {witnesses ? (
          <InspectorDiagnosticStatus
            feed={diagnostics}
            fps={facts?.fps ?? null}
          />
        ) : null}
        <InspectorTimePanel
          playhead={playhead}
          commands={commands}
          context={context}
          rates={props.rates ?? PREVIEW_RATES}
          fps={facts?.fps ?? null}
          events={facts?.actionEvents ?? []}
          durationSeconds={facts?.durationSeconds ?? 0}
          dispatch={dispatch}
        >
          {facts?.sound === true ? (
            <InspectorSoundSwitch state={sound} turn={setAudible} />
          ) : null}
        </InspectorTimePanel>
        {[unnamed, failure, state.error]
          .flatMap((message: string | null): string[] =>
            message === null ? [] : [message],
          )
          .map(
            (message: string): JSX.Element => (
              <p
                key={message}
                role="alert"
                style={{ color: "#c00", margin: "4px 0" }}
              >
                {message}
              </p>
            ),
          )}
      </div>
      <div
        style={
          narrow
            ? { width: "100%" }
            : { flex: "0 0 300px", overflowY: "auto", maxHeight: "100vh" }
        }
      >
        {names.length > 1 ? (
          <label style={{ display: "block", marginBottom: 8 }}>
            Subject{" "}
            <select
              value={request.subject ?? ""}
              onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
                dispatch({
                  type: "subject",
                  name: event.target.value === "" ? null : event.target.value,
                })
              }
            >
              <option value="">(choose)</option>
              {names.map(
                (candidate: string): JSX.Element => (
                  <option key={candidate} value={candidate}>
                    {candidate}
                  </option>
                ),
              )}
            </select>
          </label>
        ) : null}
        <Section title="View" open>
          <InspectorViewPanel
            request={request}
            options={facts?.viewOptions ?? null}
            hold={cameras.holdView}
            dispatch={dispatch}
          >
            {framing === undefined ? null : (
              <InspectorCommandButton command={framing} context={context} />
            )}
          </InspectorViewPanel>
        </Section>
        <Section title="Shade" open>
          <InspectorShadePanel request={request} dispatch={dispatch} />
        </Section>
        <Section
          title="Marks"
          note={
            inspection.marks.length === 0
              ? "none on"
              : `${inspection.marks.length} on`
          }
        >
          <InspectorMarksPanel
            request={request}
            marks={facts?.marks ?? []}
            markKinds={facts?.markKinds ?? []}
            legend={legend}
            dispatch={dispatch}
          />
          {motionTrails === null || inspection.trail.length === 0 ? null : (
            <InspectorMotionTrailPanel {...motionTrails} />
          )}
        </Section>
        <Section
          title="Selection"
          note={summarizeInspectorPaths(request, facts?.paths.length ?? 0)}
        >
          <InspectorSelectionPanel
            request={request}
            paths={facts?.paths ?? []}
            dispatch={dispatch}
          />
        </Section>
        {picked.length === 0 ? null : (
          <Section
            title="Picks"
            open
            note={`${picked.length} ${picked.length === 1 ? "point" : "points"}`}
          >
            <InspectorPickPanel entries={picked} />
          </Section>
        )}
        <Section
          title="Diagnostics"
          open={reported !== 0}
          note={reported === 0 ? "none reported" : `${reported} reported`}
        >
          <InspectorDiagnosticsPanel
            groups={faults}
            feed={diagnostics}
            fps={facts?.fps ?? null}
            paths={facts?.paths ?? []}
            witnesses={witnesses}
            onWitnesses={setWitnesses}
            playhead={playhead}
            dispatch={dispatch}
          />
        </Section>
        <Section
          title="Request"
          note={
            props.captureCommand ? "address and capture command" : "address"
          }
        >
          <InspectorRequestPanel
            request={request}
            dispatch={dispatch}
            captureCommand={props.captureCommand}
          />
        </Section>
      </div>
    </div>
  );
}

/**
 * Plain words for why a requested label is missing, so the omission reads
 * without hue or the picture.
 */
const DROP_REASONS: Readonly<
  Record<IAutoMovieInspectionDroppedLabel.Reason, string>
> = {
  overlap: "overlaps a kept label",
  offscreen: "outside the picture",
  "behind-camera": "behind the camera",
  "depth-clipped": "outside the camera's depth range",
};

/** No labels, the state before a paused picture places any. */
const UNLABELLED: IAutoMovieViewerInspectorScene.ILabels = {
  labels: [],
  lineHeight: 0,
  dropped: 0,
  droppedLabels: [],
};

/** The sound before it is first turned on. */
const SILENT: IAutoMovieViewerInspectorScene.ISoundState = {
  status: "off",
  message: null,
};

/**
 * Side of a picked point's marker in CSS pixels: room for a two-digit order.
 */
const PICK_MARKER: number = 16;

/**
 * Below this width, in pixels, the sections move under the transport.
 */
const NARROW: number = 900;


/**
 * One collapsible section of the column: a heading that says what is active,
 * over its panel.
 */
function Section(props: ISectionProps): JSX.Element {
  return (
    <details
      open={props.open === true}
      style={{ borderTop: "1px solid #ddd", padding: "6px 0" }}
    >
      <summary style={{ cursor: "pointer", fontWeight: 600 }}>
        {props.title}
        {props.note === undefined ? null : (
          <span style={{ fontWeight: "normal", color: "#666" }}>
            : {props.note}
          </span>
        )}
      </summary>
      <div style={{ paddingTop: 6 }}>{props.children}</div>
    </details>
  );
}

interface ISectionProps {
  title: string;
  note?: string;
  open?: boolean;
  children: ReactNode;
}
