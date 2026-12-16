import { SITE_BASE } from "../../SITE_BASE";
import type { IAutoMovieHumanScalpHair } from "@automovie/interface";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactElement } from "react";

import { createPhotoHairWorker, projectedHairSpan, type IPhotoHairReading } from "@automovie/recovery/photo";
import type { IHairMatch } from "@automovie/recovery/photo";
import { column } from "./photoMarks";
import { NumberField } from "./PhotoEditor";

interface IProps {
  file: File;
  mmPerPixel?: number;
  value: IAutoMovieHumanScalpHair;
  onChange: (value: IAutoMovieHumanScalpHair) => void;
}

const choices = {
  color: { black: "Black", darkBrown: "Dark brown", brown: "Brown", lightBrown: "Light brown",
    blond: "Blond", auburn: "Auburn", red: "Red", gray: "Gray", white: "White" },
  style: { crop: "Crop", short: "Short", bob: "Bob" },
  curl: { I: "I (straight)", II: "II", III: "III", IV: "IV", V: "V", VI: "VI", VII: "VII", VIII: "VIII (coiled)" },
  hairline: { round: "Round", mShaped: "M-shaped", bellShaped: "Bell-shaped",
    triangular: "Triangular", rectangular: "Rectangular" },
} satisfies { [K in Exclude<keyof IAutoMovieHumanScalpHair, "length">]: Record<IAutoMovieHumanScalpHair[K], string> };

interface IPosition {
  x?: number;
  y?: number;
}

interface IHairResult {
  reading: IPhotoHairReading | null;
  mask: Uint8Array;
}

export function PhotoHair({ file, value, onChange, mmPerPixel }: IProps): ReactElement {
  const [initial] = useState(value);
  const [source, setSource] = useState<{ file: File; url: string }>();
  const [image, setImage] = useState<HTMLImageElement>();
  const [point, setPoint] = useState<IPosition>({});
  const [match, setMatch] = useState<IHairMatch>();
  const [problem, setProblem] = useState("");
  const revision = useRef(0);
  const worker = useRef<Worker | null>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const [pending, setPending] = useState(false);
  const [reading, setReading] = useState<IPhotoHairReading>();
  const span = reading && image ? projectedHairSpan(reading, image.naturalHeight, 512, mmPerPixel) : null;

  function move(next: IPosition): void {
    ++revision.current;
    worker.current?.terminate();
    worker.current = null;
    setPending(false);
    setReading(undefined);
    setPoint(next);
    setMatch(undefined);
    setProblem("");
  }

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSource({ file, url });
    setImage(undefined);
    move({});
    return (): void => {
      ++revision.current;
      worker.current?.terminate();
      worker.current = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function detect(): void {
    if (!image) return;
    move({});
    const request = revision.current;
    const failure = (): void => {
      if (request !== revision.current) return;
      move({});
      setProblem("Hair detection failed. Sample a pixel or choose a color manually.");
    };
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const context = canvas.getContext("2d", { colorSpace: "srgb" });
      if (!context) return failure();
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, 512, 512);
      const frame = context.getImageData(0, 0, 512, 512);
      const task = createPhotoHairWorker(SITE_BASE + "/models/photo");
      worker.current = task;
      setPending(true);
      task.onerror = failure;
      task.onmessageerror = failure;
      task.onmessage = async ({ data }: MessageEvent<IHairResult | null>): Promise<void> => {
        if (request !== revision.current) return;
        task.terminate();
        worker.current = null;
        if (!data) return failure();
        if (!data.reading) {
          setPending(false);
          setProblem("No visible hair detected. Sample a pixel or choose a color manually.");
          return;
        }
        try {
          const { matchPhotoHair } = await import("./photoHairPalette");
          if (request !== revision.current) return;
          const result = matchPhotoHair(data.reading.pixel);
          const paint = overlay.current?.getContext("2d");
          if (!result || !paint) return failure();
          const tint = paint.createImageData(512, 512);
          for (let i = 0; i < data.mask.length; ++i)
            if (data.mask[i] && frame.data[4 * i + 3] === 255) {
              tint.data[4 * i + 1] = 255;
              tint.data[4 * i + 2] = 255;
              tint.data[4 * i + 3] = 100;
            }
          paint.putImageData(tint, 0, 0);
          setReading(data.reading);
          setMatch(result);
          setPending(false);
        } catch {
          failure();
        }
      };
      task.postMessage(frame);
    } catch {
      failure();
    }
  }

  async function sample({ x, y }: IPosition): Promise<void> {
    if (!image || x === undefined || y === undefined) return;
    const left = Math.round(x);
    const top = Math.round(y);
    move({ x: left, y: top });
    const request = revision.current;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { colorSpace: "srgb" });
      if (!context) throw new Error("Missing canvas context");
      context.drawImage(image, left, top, 1, 1, 0, 0, 1, 1);
      const pixel = context.getImageData(0, 0, 1, 1).data;
      const { matchPhotoHair } = await import("./photoHairPalette");
      if (request !== revision.current) return;
      const result = matchPhotoHair(pixel);
      if (result) setMatch(result);
      else setProblem("Choose an opaque pixel inside the hair.");
    } catch {
      if (request === revision.current) setProblem("Could not sample this photo. Choose a color manually.");
    }
  }

  function mark(event: MouseEvent<HTMLDivElement>): void {
    if (!image) return;
    const rect = image.getBoundingClientRect();
    void sample({
      x: column((event.clientX - rect.left) / rect.width, image.naturalWidth),
      y: column((event.clientY - rect.top) / rect.height, image.naturalHeight),
    });
  }

  function choice(field: keyof typeof choices, label: string): ReactElement {
    const options = Object.entries(choices[field]);
    return <label>{label}
      <select value={value[field]} onChange={(event): void => {
        const option = options.find(([key]) => key === event.currentTarget.value);
        if (option) onChange({ ...value, [field]: option[0] });
      }}>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>;
  }

  return <div className="am-photo-editor">
    <div className="am-photo-stage">
      {source?.file === file && <div className="am-photo-image" onClick={mark}
        style={image && { width: `min(100%, ${64 * image.naturalWidth / image.naturalHeight}vh)`,
          aspectRatio: `${image.naturalWidth} / ${image.naturalHeight}` }}>
        <img src={source.url} alt="Front photo for hair sampling" draggable={false}
          onLoad={(event): void => setImage(event.currentTarget)}
          onError={(): void => setProblem("Cannot read the photo. Choose a color manually.")} />
        <canvas ref={overlay} width={512} height={512} aria-hidden="true"
          style={{ visibility: reading ? "visible" : "hidden" }} />
        {image && point.x !== undefined && point.y !== undefined &&
          <svg aria-hidden="true"><circle fill="none" r="6"
            cx={`${100 * (point.x + 0.5) / image.naturalWidth}%`}
            cy={`${100 * (point.y + 0.5) / image.naturalHeight}%`} /></svg>}
      </div>}
    </div>
    <div className="am-photo-tools">
      {image && <>
        <p>Use one front-facing close-up within 1.5 m. Hats, fine strands, long braids and mohawks can hide hair.
          Detection runs on this device.</p>
        {pending
          ? <button type="button" onClick={() => move({})}>Cancel hair detection</button>
          : <button type="button" onClick={detect}>Find hair and estimate color</button>}
        {reading && <p role="status">Check the cyan region. Its median color suggests the closest palette shade.
          {" "}{span === null ? "The full hair outline could not be measured." :
            `Visible vertical span: ${span.toFixed(1)} ${mmPerPixel === undefined ? "px" : "mm"}.`}
          {" "}This span does not measure straightened strand length.</p>}
      </>}
      <p>Pick a pixel inside a lock of hair or enter its coordinates from the top left, starting at zero.
        Shadows and highlights can shift the suggested color.</p>
      {image && <>
        <div className="am-photo-fields">
          <NumberField label="Column" max={image.naturalWidth - 1} value={point.x}
            change={(x) => move({ ...point, x })} />
          <NumberField label="Row" max={image.naturalHeight - 1} value={point.y}
            change={(y) => move({ ...point, y })} />
        </div>
        <button type="button" disabled={point.x === undefined || point.y === undefined}
          onClick={() => void sample(point)}>Sample pixel</button>
      </>}
      {problem && <p role="alert">{problem}</p>}
      {match && <div role="status" className="am-photo-actions">
        <span style={{ backgroundColor: match.pixel }} aria-hidden="true">&emsp;</span>{match.pixel}
        <button type="button" onClick={() => onChange({ ...value, color: match.color })}>
          <span style={{ backgroundColor: match.hex }} aria-hidden="true">&emsp;</span> Use {choices.color[match.color]}
        </button>
      </div>}
      <p>Choose the cut, curl, hairline and straightened length yourself. Zero length means a shaved scalp.</p>
      <div className="am-photo-fields">{choice("color", "Color")}{choice("style", "Cut")}</div>
      <div className="am-photo-fields">{choice("curl", "Curl")}{choice("hairline", "Hairline")}</div>
      <NumberField label="Longest strand (mm)" value={value.length} max={1500}
        change={(length) => { if (length !== undefined) onChange({ ...value, length }); }} />
      <button type="button" onClick={() => { move({}); onChange(initial); }}>Reset hair</button>
    </div>
  </div>;
}
