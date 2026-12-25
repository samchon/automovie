import { SITE_BASE } from "../../SITE_BASE";
import type {
  IAutoMovieHumanScalpHair,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryPhotoEstimate,
} from "@automovie/interface";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactElement } from "react";

import { LABELS } from "./photoMarks";
import type { IPhotoSheet } from "./photoMarks";
import { fitPhotoFace } from "@automovie/recovery/photo";
import type { IFaceModel, IPhotoPartOptions } from "@automovie/recovery/photo";
import { AutoMovieRecoveryHumanPhoto } from "@automovie/recovery";
import { loadFaceFit } from "@automovie/recovery/photo";
import { photoFaceScale } from "@automovie/recovery/photo";
import { PhotoHair } from "./PhotoHair";
import { PhotoComparison } from "./PhotoComparison";
import { NumberField } from "./PhotoEditor";
import { savePhotoFile } from "./savePhotoFile";
import { resolvePhotoParameters } from "./resolvePhotoParameters";
import type { IHead, IPreview, IProposal } from "./resolvePhotoParameters";

interface IProps {
  heads: IHead[];
  photos: IPhotoSheet[];
  measurement?: IAutoMovieRecoveryHumanPhotoMeasurement;
}

const MISSING: Record<IAutoMovieRecoveryPhotoEstimate.IUnresolved["reason"], string> = {
  unobserved: "Mark a visible site",
  unscaled: "Add a scale",
  undetermined: "Add a photo from another angle",
  contradicting: "Check the marks and angles. They contradict each other",
};

/** How each unit of a Human parameter is written behind its value. */
const UNITS = { millimetre: " mm", degree: "°", percent: "%", ratio: "" } as const;

function Reading({ item }: { item: IAutoMovieRecoveryPhotoEstimate }): ReactElement {
  const name: string = item.field === "stature" ? "Height" : LABELS[item.field];
  if (item.type === "relative") return <tr>
    <th scope="row">{name}</th><td>Relative</td>
    <td>{item.ratios.map((r) => <div key={r.view}>Photo {r.view + 1} · {(100 * r.ratio).toFixed(2)}% of height</div>)}</td>
  </tr>;
  if (item.type === "unresolved") return <tr><th scope="row">{name}</th><td>Unresolved</td>
    <td>{MISSING[item.reason]}</td></tr>;
  return <tr><th scope="row">{name}</th>
    <td>{item.value.toFixed(1)} mm · {item.type}</td>
    <td>{item.readings.map((r) => <div key={r.view}>
      Photo {r.view + 1} · {r.source} · {r.residual > 0 ? "+" : ""}{r.residual.toFixed(1)} mm
    </div>)}</td>
  </tr>;
}

function Report({ measurement }: { measurement: IAutoMovieRecoveryHumanPhotoMeasurement }): ReactElement {
  const observed = measurement.fields.filter((item) => item.type !== "unresolved");
  const unknown = measurement.fields.filter((item) => item.type === "unresolved");
  return <section className="am-panel">
    <h2>Photo readings</h2>
    {observed.length === 0 ? <p role="status">Mark the head, floor and a measurement, or enter a scale reference.</p> :
      <p role="status">Each difference is the photo’s reading minus the combined estimate. Check marks that disagree.</p>}
    <div className="am-photo-table">
      <table>
        <thead><tr><th>Measurement</th><th>Result</th><th>Photo readings</th></tr></thead>
        <tbody>{[...observed, ...unknown].map((item) => <Reading item={item} key={item.field} />)}</tbody>
      </table>
    </div>
    <details>
      <summary>Fields not measured in photos ({measurement.defaulted.length})</summary>
      <p className="am-mono">{measurement.defaulted.join(", ")}</p>
    </details>
  </section>;
}

function Parameters({ heads, measurement, photos }: IProps): ReactElement {
  const revision = useRef(0);
  const [head, setHead] = useState<IHead>(heads[0]!);
  const [text, setText] = useState("");
  const [accepted, setAccepted] = useState<IPreview>();
  const [portrait, setPortrait] = useState<AutoMovieRecoveryHumanPhoto.IPortraitEvidence>();
  const editing = useRef<{ author: IPreview["author"]; document: string } | undefined>(undefined);
  const [portraitError, setPortraitError] = useState("");
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState(false);
  // Keep the last accepted body available for recovery, but never offer it
  // as the result of a pending or refused survey import.
  const preview = working || problem ? undefined : accepted;
  const [ageYears, setAge] = useState<number>();
  const [massKg, setMass] = useState<number>();
  const fronts = photos.filter((p) => p.type === "front");
  const [photoId, setPhotoId] = useState((fronts.find((p) => p.face) ?? fronts[0])?.id);
  const photo = fronts.find((p) => p.id === photoId);
  const [useFace, setUseFace] = useState(true);
  const [model, setModel] = useState<IFaceModel>();
  const [modelError, setModelError] = useState(false);
  const [hair, setHair] = useState<IAutoMovieHumanScalpHair>();
  const scale = photo && photoFaceScale(photo.marks, measurement?.anatomy.stature);
  const [limits, setLimits] = useState<IPhotoPartOptions["limits"]>();
  const portrayed: boolean = !!photo?.face;
  useEffect(() => {
    if (!portrayed) return;
    let current = true;
    // Without the limits every value is offered, and generating the parameters checks it.
    void import("@automovie/human").then(({ AutoMovieHumanParameters }) => {
      if (current) setLimits(AutoMovieHumanParameters.limits("head"));
    }, () => undefined);
    return () => { current = false; };
  }, [portrayed]);
  const [units, setUnits] = useState<Readonly<Record<string, keyof typeof UNITS>>>({});
  const resolved: boolean = accepted !== undefined;
  useEffect(() => {
    if (!resolved) return;
    let current = true;
    void import("@automovie/human").then(({ AutoMovieHumanParameters }) => {
      if (current) setUnits(AutoMovieHumanParameters.units("body.anatomy"));
    }, () => undefined);
    return () => { current = false; };
  }, [resolved]);
  const fit = useMemo(() => photo?.face && useFace
    ? fitPhotoFace(head.head, photo.face, scale, model, { limits })
    : undefined, [head.head, photo?.face, useFace, scale, model, limits]);

  async function toggleModel(): Promise<void> {
    edit("");
    setModelError(false);
    if (model) {
      setModel(undefined);
      return;
    }
    setWorking(true);
    try {
      setModel(await loadFaceFit(SITE_BASE + "/models/photo"));
    } catch {
      setModelError(true);
    } finally {
      setWorking(false);
    }
  }

  function edit(next: string, keepSource = false): void {
    ++revision.current;
    if (!keepSource) editing.current = undefined;
    else if (accepted && portrait)
      editing.current = { author: accepted.author, document: portrait.document };
    setText(next);
    setAccepted(undefined);
    setPortrait(undefined);
    setPortraitError("");
    setProblem("");
  }

  async function resolve(input: File | string | IProposal, evidence?: File): Promise<void> {
    const requested = ++revision.current;
    if (typeof input !== "string") editing.current = undefined;
    const prior = editing.current;
    setWorking(true);
    if (!evidence) {
      setAccepted(undefined);
      setPortrait(undefined);
      setPortraitError("");
    }
    setProblem("");
    try {
      const data: string | IProposal = input instanceof File ? await input.text() : input;
      if (requested !== revision.current) return;
      if (!evidence && typeof data === "string") setText(data);
      const result = await resolvePhotoParameters(data, await evidence?.text());
      if (requested !== revision.current) return;
      if (typeof result === "string") {
        setProblem(result);
        return;
      }
      if (typeof data !== "string" && fit) await readPortrait(result, fit, requested);
      else if (!evidence && prior) await readPortrait(result, prior, requested);
      if (requested !== revision.current) return;
      editing.current = undefined;
      setText(JSON.stringify(result.author.parameters, null, 2));
      setAccepted(result);
    } catch {
      if (requested === revision.current)
        setProblem("Could not read the parameters. Check the file and try again.");
    } finally {
      setWorking(false);
    }
  }

  async function readPortrait(
    body: IPreview,
    source: File | NonNullable<typeof fit> | NonNullable<typeof editing.current>,
    requested: number,
  ): Promise<void> {
    try {
      const record = "document" in source
        ? await AutoMovieRecoveryHumanPhoto.portraitEvidence(body.author, source.document, source.author)
        : await AutoMovieRecoveryHumanPhoto.portraitEvidence(
          body.author, source instanceof File ? await source.text() : source,
        );
      if (requested !== revision.current) return;
      setPortrait(record ?? undefined);
      setPortraitError(record ? "" : "The portrait record is invalid or belongs to different parameters.");
    } catch {
      if (requested === revision.current) {
        setPortrait(undefined);
        setPortraitError("Could not check the local portrait record.");
      }
    }
  }

  const hasScale: boolean = measurement?.anatomy.stature !== undefined ||
    (measurement?.fields.some((f) => f.type === "measured") ?? false);
  return <section className="am-panel">
    <h2>Editable Human parameters</h2>
    {(measurement || photo) && <>
      <p>The selected head supplies unmeasured features. Supply age and mass together to estimate missing measurements from US Army surveys.</p>
      {!hasScale && <p>No photo tells the size. The body keeps the proportions of the photos at the height expected of such a person, until you enter a height or a scale.</p>}
      {photo && <fieldset disabled={working}>
        <legend>Face and hair</legend>
        <label>Front view
          <select value={photo.id} onChange={(event): void => {
            setPhotoId(Number(event.currentTarget.value));
            setHair(undefined);
            edit("");
          }}>
            {fronts.map((p) => <option key={p.id} value={p.id}>{p.file.name}</option>)}
          </select>
        </label>
        {photo.face ? <label><input type="checkbox" checked={useFace} onChange={(event): void => {
          setUseFace(event.currentTarget.checked);
          edit("");
        }} />Estimate facial dimensions from this view</label> :
          <p>Use Find guides on a front photo with open eyes, closed lips and a neutral expression.</p>}
        {fit && (fit.estimates.length ? <>
          <p>Estimates in mm using {scale === undefined ? "the selected head’s face width" : "this photo’s scale"}.
            Check the values before saving. Perspective and expression can change them.</p>
          <button type="button" onClick={toggleModel}>
            {model ? "Use projected spans only" : "Apply learned face corrections"}
          </button>
          {modelError && <p role="alert">Could not load face corrections. Projected spans remain available.</p>}
          {model && <p>Corrections estimate foreshortening from synthetic MPFB2 faces.
            A front view cannot establish depth. Switch back to projected spans if the estimates conflict.</p>}
          <ul>{fit.estimates.map((item) => <li key={item.field}>{item.field} · {item.value.toFixed(1)} mm · {item.learned ? "learned" : "projected"}</li>)}</ul>
        </> : <p role="status">No usable face measurements. Check the scale and landmarks or keep the selected head.</p>)}
        {head.appearance && <>
          <label><input type="checkbox" checked={!!hair} onChange={(event): void => {
            setHair(event.currentTarget.checked ? head.appearance?.hair : undefined);
            edit("");
          }} />Edit hair and include the selected head’s other appearance settings</label>
          {hair && <PhotoHair key={photo.id + head.id} file={photo.file} value={hair} mmPerPixel={scale}
            onChange={(next): void => { setHair(next); edit(""); }} />}
        </>}
      </fieldset>}
      <div className="am-photo-actions">
        <label>Head and survey group
          <select disabled={working} value={head.id} onChange={(event): void => {
            setHead(heads.find((h) => h.id === event.currentTarget.value)!);
            setHair(undefined);
            edit("");
          }}>
            {heads.map((h) => <option key={h.id} value={h.id}>{h.id} · {h.sex}</option>)}
          </select>
        </label>
        <fieldset className="am-photo-fields" disabled={working}>
          <NumberField label="Age (years)" value={ageYears} change={(n): void => { setAge(n); edit(""); }} />
          <NumberField label="Mass (kg)" value={massKg} change={(n): void => { setMass(n); edit(""); }} />
        </fieldset>
        <button disabled={working || (ageYears === undefined) !== (massKg === undefined)} type="button"
          onClick={() => resolve({
            measurement, baseline: { ...head, head: fit?.head ?? head.head },
            appearance: head.appearance && hair ? { ...head.appearance, hair } : undefined,
            prior: ageYears === undefined || massKg === undefined ? undefined : { type: "mass", ageYears, massKg },
          })}>Generate parameters</button>
      </div>
    </>}
    <label>Open a saved Human JSON file
      <input type="file" disabled={working} accept=".json,application/json" onChange={(event: ChangeEvent<HTMLInputElement>): void => {
        const file: File | undefined = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void resolve(file);
      }} />
    </label>
    {text && <label>Neutral parameters
      <textarea spellCheck={false} disabled={working} rows={10} value={text}
        onChange={(event): void => edit(event.currentTarget.value, true)} />
    </label>}
    {working && <p role="status">Resolving body measurements…</p>}
    {problem && <p role="alert">
      {accepted && "Survey evidence was not applied. "}{problem}
    </p>}
    {problem && accepted && <button type="button" onClick={() => setProblem("")}>
      Return to the previous result
    </button>}
    {text && <div className="am-photo-actions">
      <button type="button" disabled={working} onClick={() => resolve(text)}>Apply edits</button>
      <button className="am-button am-button-primary" type="button" disabled={!preview || working} onClick={(): void => savePhotoFile(text, "human.json")}>
        Save Human JSON
      </button>
      {preview && <button type="button" disabled={working} onClick={(): void =>
        savePhotoFile(preview.author.identity, "human.identity.json")}>Save versioned Human record</button>}
    </div>}
    {measurement && <PhotoComparison views={photos} preview={preview} stature={measurement.anatomy.stature} />}
    {preview && <>
      {preview.problem && <p role="alert">These entries were changed so that the parameters can be used. {preview.problem}</p>}
      <p role="status">Parameters accepted. Both files keep the values shown above and omit survey predictions.
        Use the versioned record to check compatibility when reopening the file.</p>
      {preview.assumed && <div className="am-photo-actions">
        <p>The height of {Math.round(preview.assumed.stature)} mm is an estimate, because no photo tells the size. The files leave it out.</p>
        <button type="button" disabled={working} onClick={() => resolve(JSON.stringify(preview.parameters, null, 2))}>
          Keep the estimated size in the parameters
        </button>
      </div>}
      <label>Open portrait evidence for these parameters
        <input type="file" accept=".json,application/json" onChange={(event): void => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void readPortrait(preview, file, ++revision.current);
        }} />
      </label>
      {portraitError && <p role="alert">{portraitError}</p>}
      {portrait && <details open>
        <summary>Portrait evidence</summary>
        <p>{portrait.scale === "assumed" ? "Relative to the baseline face width."
          : portrait.scale === "measured" ? "Scaled from the photo." : "Scale unavailable."}
          {" "}Corrections use a synthetic model. Other omitted fields retain the baseline.</p>
        <ul>{portrait.fields.map(({ field, source }) => <li key={field}>{field} · {source}</li>)}</ul>
        {portrait.findings && <ul role="alert">{portrait.findings.map(({ path, value, reason }) =>
          <li key={path}>{String(value)} · {reason}</li>)}</ul>}
        <button type="button" onClick={() => savePhotoFile(portrait.document, "portrait-evidence.json")}>
          Save portrait evidence
        </button>
      </details>}
      <label>Open survey evidence for this body
        <input type="file" disabled={working} accept=".json,application/json" onChange={(event): void => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void resolve(preview.author.identity, file);
        }} />
      </label>
      {preview.estimate && <div className="am-photo-actions">
        <p>Save survey evidence separately to distinguish predictions after reloading or editing the file.</p>
        <button type="button" onClick={(): void => savePhotoFile(preview.estimate!.identity, "survey-evidence.json")}>Save survey evidence</button>
      </div>}
      <details open>
        <summary>Resolved measurements</summary>
        <div className="am-photo-table"><table>
          <thead><tr><th>Body field</th><th>Value</th><th>Source</th></tr></thead>
          <tbody>{Object.entries(preview.measures).map(([key, value]) => <tr key={key}>
            <th scope="row">{key}</th>
            <td>{typeof value === "number"
              ? Number(value.toFixed(3)) + (units[key] ? UNITS[units[key]] : "")
              : value}</td>
            <td>{preview.assumed?.fields.some((field) => field === key) ? "Photo proportion at the estimated height" :
              preview.assumed && key === "stature" ? "Estimated height" :
              preview.estimate?.inferred.some((p) => p.key === key) ? "Survey prediction" :
              Object.hasOwn(preview.parameters.body.anatomy, key) ? "Parameter" : "Human default"}</td>
          </tr>)}</tbody>
        </table></div>
      </details>
    </>}
  </section>;
}

export function PhotoResult(props: IProps): ReactElement {
  return <>
    {props.measurement && <Report measurement={props.measurement} />}
    <Parameters key={props.measurement ? "measured" : "saved"} {...props} />
  </>;
}
