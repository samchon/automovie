import type {
  IAutoMovieRecoveryHumanPhotoFieldEstimate,
  IAutoMovieRecoveryHumanPhotoMeasurement,
} from "@automovie/interface";
import { useState } from "react";
import type { ChangeEvent, ReactElement } from "react";

import { LABELS } from "./photoMarks";
import { NumberField } from "./PhotoEditor";
import { savePhotoFile } from "./savePhotoFile";
import { resolvePhotoParameters } from "./resolvePhotoParameters";
import type { IHead, IPreview, IProposal } from "./resolvePhotoParameters";

interface IProps {
  heads: IHead[];
  measurement?: IAutoMovieRecoveryHumanPhotoMeasurement;
}

function Reading({ item }: { item: IAutoMovieRecoveryHumanPhotoFieldEstimate }): ReactElement {
  const name: string = item.field === "stature" ? "Height" : LABELS[item.field];
  if (item.type === "relative") return <tr>
    <th scope="row">{name}</th><td>Relative</td>
    <td>{item.ratios.map((r) => <div key={r.view}>Photo {r.view + 1} · {(100 * r.ratio).toFixed(2)}% of height</div>)}</td>
  </tr>;
  if (item.type === "unresolved") return <tr><th scope="row">{name}</th><td>Unresolved</td>
    <td>{item.reason === "unobserved" ? "Mark a visible site" : "Add a scale"}</td></tr>;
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

function Parameters({ heads, measurement }: IProps): ReactElement {
  const [head, setHead] = useState<IHead>(heads[0]!);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<IPreview>();
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState(false);
  const [ageYears, setAge] = useState<number>();
  const [massKg, setMass] = useState<number>();

  function edit(next: string): void {
    setText(next);
    setPreview(undefined);
    setProblem("");
  }

  async function resolve(input: File | string | IProposal): Promise<void> {
    setWorking(true);
    setPreview(undefined);
    setProblem("");
    try {
      const data: string | IProposal = input instanceof File ? await input.text() : input;
      if (typeof data === "string") setText(data);
      const result = await resolvePhotoParameters(data);
      if (typeof result === "string") {
        setProblem(result);
        return;
      }
      setText(JSON.stringify(result.parameters, null, 2));
      setPreview(result);
    } catch {
      setProblem("Could not read the parameters. Check the file and try again.");
    } finally {
      setWorking(false);
    }
  }

  const hasScale: boolean = measurement?.fields.some((f) => f.type === "measured") ?? false;
  return <section className="am-panel">
    <h2>Editable Human parameters</h2>
    {measurement && (hasScale ? <>
      <p>The face comes from the selected gallery head. Supply age and mass together to estimate missing measurements from US Army surveys. Leave both blank to use Human defaults.</p>
      <div className="am-photo-actions">
        <label>Head and survey group
          <select disabled={working} value={head.id} onChange={(event): void => {
            setHead(heads.find((h) => h.id === event.currentTarget.value)!);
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
            measurement, baseline: head,
            prior: ageYears === undefined || massKg === undefined ? undefined : { type: "mass", ageYears, massKg },
          })}>Generate parameters</button>
      </div>
    </> : <p>Measure at least one site in millimetres to generate parameters. Add a reference or enter the height and mark the head and floor.</p>)}
    <label>Open a saved Human JSON file
      <input type="file" disabled={working} accept=".json,application/json" onChange={(event: ChangeEvent<HTMLInputElement>): void => {
        const file: File | undefined = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void resolve(file);
      }} />
    </label>
    {text && <label>Neutral parameters
      <textarea spellCheck={false} disabled={working} rows={10} value={text}
        onChange={(event): void => edit(event.currentTarget.value)} />
    </label>}
    {working && <p role="status">Resolving body measurements…</p>}
    {problem && <p role="alert">{problem}</p>}
    {text && <div className="am-photo-actions">
      <button type="button" disabled={working} onClick={() => resolve(text)}>Apply edits</button>
      <button className="am-button am-button-primary" type="button" disabled={!preview} onClick={(): void => savePhotoFile(text, "human.json")}>
        Save Human JSON
      </button>
    </div>}
    {preview && <>
      <p role="status">Parameters accepted. The Human file includes every value in the editor.</p>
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
              ? Number(value.toFixed(3)) + (key.endsWith("Angle") ? "°" : key === "bodyFatPercentage" ? "%" : " mm")
              : value}</td>
            <td>{preview.estimate?.inferred.some((p) => p.key === key) ? "Survey prediction" :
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
