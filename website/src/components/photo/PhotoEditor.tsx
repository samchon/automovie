import type { ChangeEvent, MouseEvent, ReactElement } from "react";
import { useEffect, useMemo, useState } from "react";

import { PhotoSilhouette } from "@automovie/recovery/photo";
import type { IPhotoDetection } from "@automovie/recovery/photo";
import type { IPhotoRegion } from "@automovie/recovery/photo";
import type { IPhotoSilhouetteExtent } from "@automovie/recovery/photo";
import type { IPhotoSilhouetteRun } from "@automovie/recovery/photo";
import { PhotoGuides } from "./PhotoGuides";
import { column, isSpan, LABELS, place, sites } from "./photoMarks";
import type { IEdges, IMarks, IPhotoSheet, Site } from "./photoMarks";

interface INumberField {
  label: string;
  value?: number;
  max?: number;
  change: (next: number | undefined) => void;
}

export function NumberField({ label, value, max, change }: INumberField): ReactElement {
  return <label>{label}
    <input type="number" inputMode="decimal" min={0} max={max} step="any" value={value ?? ""}
      onChange={(event: ChangeEvent<HTMLInputElement>): void => {
        const n: number = event.currentTarget.valueAsNumber;
        if (n < 0 || (max !== undefined && n > max)) {
          event.currentTarget.reportValidity();
          return;
        }
        change(Number.isFinite(n) ? n : undefined);
      }} />
  </label>;
}

interface IEditor {
  sheet: IPhotoSheet;
  detection: IPhotoDetection | null;
  update: (marks: IMarks) => void;
  ready: (image: IPhotoRegion) => void;
}

interface ISize {
  width: number;
  height: number;
}

export function PhotoEditor({ sheet, detection, update, ready }: IEditor): ReactElement {
  const { file, marks } = sheet;
  const [url, setUrl] = useState<string>();
  const [size, setSize] = useState<ISize>();
  const [failed, setFailed] = useState(false);
  const [site, setSite] = useState<Site>("stature");
  const [show, setShow] = useState(true);
  useEffect(() => {
    const local: string = URL.createObjectURL(file);
    setUrl(local);
    return (): void => URL.revokeObjectURL(local);
  }, [file]);

  const aligned: boolean = detection !== null && size !== undefined && detection.width === size.width && detection.height === size.height;
  const guide: IPhotoDetection | null = aligned ? detection : null;
  const extent: IPhotoSilhouetteExtent | null = useMemo(() =>
    guide?.person ? PhotoSilhouette.extent(guide.person.silhouette) : null, [guide]);
  const edges: IEdges | undefined = isSpan(site) ? marks.spans[site] : undefined;
  const row: number | undefined = edges?.y;
  const runs: IPhotoSilhouetteRun[] = useMemo(() =>
    guide?.person && row !== undefined
      ? PhotoSilhouette.runs(guide.person.silhouette, row)
      : [], [guide, row]);
  const options: Site[] = sites(sheet.type);

  function choose(event: ChangeEvent<HTMLSelectElement>): void {
    const selected: Site | undefined = options.find((s: Site): boolean => s === event.currentTarget.value);
    if (selected) setSite(selected);
  }

  function clear(): void {
    if (isSpan(site)) update({ ...marks, spans: { ...marks.spans, [site]: undefined } });
    else update({ ...marks, levels: { ...marks.levels, [site]: undefined } });
  }

  function revise(changes: IEdges): void {
    if (!isSpan(site)) return;
    // Manual and detected edges both describe one particular row.
    const reset: boolean = "y" in changes && changes.y !== row;
    const next: IEdges = reset ? { y: changes.y } : { ...edges, ...changes };
    update({ ...marks, spans: { ...marks.spans, [site]: next } });
  }

  function mark(event: MouseEvent<HTMLDivElement>): void {
    if (!size) return;
    const box: DOMRect = event.currentTarget.getBoundingClientRect();
    update(place(marks, site,
      column((event.clientX - box.left) / box.width, size.width),
      column((event.clientY - box.top) / box.height, size.height),
    ));
  }

  if (failed) return <p role="alert">This image could not be read. Remove it and choose a JPEG, PNG or WebP photo.</p>;
  return <div className="am-photo-editor">
    <div className="am-photo-stage">
      {url && <div className="am-photo-image" onClick={mark}
        style={size && { width: `min(100%, ${64 * size.width / size.height}vh)`, aspectRatio: `${size.width} / ${size.height}` }}>
        <img src={url} alt={`Local ${sheet.type} view`} draggable={false}
          onLoad={(event): void => {
            const image: ISize = { width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight };
            setSize(image);
            ready({ ...image, left: 0, top: 0 });
          }}
          onError={(): void => setFailed(true)} />
        {size && <PhotoGuides {...size} marks={marks} selected={site} detection={show ? guide : null} />}
      </div>}
    </div>
    {size && <div className="am-photo-tools">
      <label>Measurement
        <select value={site} onChange={choose}>
          {options.map((s: Site) => <option key={s} value={s}>
            {LABELS[s]}{(isSpan(s) ? marks.spans[s]?.right : marks.levels[s]) !== undefined ? " · marked" : ""}
          </option>)}
        </select>
      </label>
      <p className="am-muted">{isSpan(site)
        ? "Click the left edge, then the right edge at the same height. Exclude arms from torso measurements."
        : "Click the landmark or enter its row in pixels from the top."}</p>
      {size && <p className="am-mono">{size.width} × {size.height} px</p>}
      {isSpan(site) ? <div className="am-photo-fields">
        <NumberField label="Row" max={size && size.height - 1} value={row} change={(y): void => revise({ y })} />
        <NumberField label="Left" max={size && size.width - 1} value={edges?.left} change={(left): void => revise({ left })} />
        <NumberField label="Right" max={size && size.width - 1} value={edges?.right} change={(right): void => revise({ right })} />
      </div> : <NumberField label="Row (px)" max={size && size.height - 1} value={marks.levels[site]}
        change={(y): void => update({ ...marks, levels: { ...marks.levels, [site]: y } })} />}
      {edges?.left !== undefined && edges.right !== undefined && <>
        <label>What do these edges show?
          <select value={edges.evidence ?? "surface"} onChange={(event): void => {
            const evidence: string = event.currentTarget.value;
            if (evidence === "surface" || evidence === "unknown" || evidence === "envelope")
              revise({ evidence, edgeError: undefined });
          }}>
            <option value="surface">Visible body edges</option>
            <option value="envelope">Clothing that contains the body</option>
            <option value="unknown">Unconfirmed or hidden edges</option>
          </select>
        </label>
        {edges.evidence === "unknown" && <p>These edges stay out of the measurements until you confirm what they show.</p>}
        {edges.evidence === "envelope" && <>
          <NumberField label="Outward allowance per edge (px)" value={edges.edgeError}
            change={(edgeError): void => revise({ edgeError })} />
          <p>Enter an allowance to check whether an edit exceeds the outer width. Leave it blank if uncertain.
            Clothing never supplies the body width.</p>
        </>}
      </>}
      <div className="am-photo-actions">
        <button type="button" onClick={clear}>Exclude mark</button>
        <button type="button" onClick={(): void => setSite(options[(options.indexOf(site) + 1) % options.length]!)}>
          Next mark
        </button>
      </div>
      {detection && size && !aligned && <p role="alert">The detector and photo dimensions differ. Place the marks manually.</p>}
      {guide && <div className="am-photo-tools" data-photo-backend={guide.backend}>
        <label className="am-photo-check"><input type="checkbox" checked={show} onChange={(): void => setShow(!show)} />Show guides</label>
        {guide.person ? <details>
          <summary>Pose score {(100 * guide.person.pose.score).toFixed(1)}% · {guide.backend}</summary>
          <p>Check that the guides follow the right person. Use only visible landmarks.</p>
          <ul>{guide.person.pose.sites.map((point) =>
            <li key={point.name}>{point.name} · {Math.round(point.visibility * 100)}% visibility</li>)}</ul>
        </details> : <p role="alert">No person found. Use manual marks or try another photo.</p>}
        {extent && (site === "floor" || site === "stature") && <ExtentChoice site={site} extent={extent}
          apply={(y): void => update({ ...marks, levels: { ...marks.levels, [site]: y } })} />}
        {runs.map(({ left, right }, index) => left === null || right === null ? null :
          <button type="button" key={index} onClick={(): void =>
            revise({ left, right, evidence: "unknown", edgeError: undefined })}>
            Review outline from {left.toFixed(1)} to {right.toFixed(1)} px
          </button>)}
      </div>}
      <details>
        <summary>Scale reference</summary>
        <p>Use a known length at the same distance as the person. It sets this photo’s scale even if you enter a height.</p>
        <div className="am-photo-fields">
          <NumberField label="Length (mm)" value={marks.length} change={(length): void => update({ ...marks, length })} />
          <NumberField label="Image (px)" value={marks.pixels} change={(pixels): void => update({ ...marks, pixels })} />
        </div>
      </details>
    </div>}
  </div>;
}

function ExtentChoice({ site, extent, apply }: {
  site: "floor" | "stature";
  extent: IPhotoSilhouetteExtent;
  apply: (y: number) => void;
}): ReactElement {
  const y: number | null = site === "floor" ? extent.bottom : extent.top;
  if (y === null) return <p>This edge is cropped. Choose another photo.</p>;
  return <>
    <p>Check for hair or footwear before using this edge.</p>
    <button type="button" onClick={(): void => apply(y)}>Use outline at row {y.toFixed(1)}</button>
  </>;
}
