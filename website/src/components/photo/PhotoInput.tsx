import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import type { IPhotoDetection } from "../../recovery/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../recovery/structures/IPhotoDetectorResult";
import type { IPhotoRegion } from "../../recovery/structures/IPhotoRegion";
import type { IPhotoSilhouette } from "../../recovery/structures/IPhotoSilhouette";
import { PhotoEditor } from "./PhotoEditor";
import type { IMarks, IPhotoSheet } from "./photoMarks";
import type { PhotoSession } from "./PhotoSession";

interface IProps {
  active: boolean;
  sheet: IPhotoSheet;
  session: PhotoSession;
  update: (marks: IMarks) => void;
  guide: (mask: IPhotoSilhouette | null, face: IPhotoDetection["face"]) => void;
  remove: () => void;
}

export function PhotoInput({ active, sheet, session, update, guide, remove }: IProps): ReactElement | null {
  const [result, setResult] = useState<IPhotoDetectorResult<IPhotoDetection>>();
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  const [face, setFace] = useState<IPhotoRegion | null>(null);

  function cancel(): void {
    request.current?.abort();
    request.current = null;
    setPending(false);
  }

  useEffect(() => {
    if (!active) cancel();
    return (): void => { request.current?.abort(); };
  }, [active]);

  async function detect(): Promise<void> {
    if (!face) return;
    const current: AbortController = new AbortController();
    request.current = current;
    setResult(undefined);
    if (sheet.silhouette || sheet.face) guide(null, null);
    setPending(true);
    try {
      const found = await session.read(sheet.file, face, current.signal);
      if (current.signal.aborted) return;
      setResult(found);
      if (found.success &&
          found.value.width === face.width && found.value.height === face.height)
        guide(found.value.person?.silhouette ?? null, found.value.face);
    } catch {
      if (!current.signal.aborted)
        setResult({ success: false, reason: "worker", message: "Unable to load the detector. You can still mark the photo manually." });
    } finally {
      if (request.current === current) {
        request.current = null;
        setPending(false);
      }
    }
  }

  if (!active) return null;
  return <>
    <div className="am-photo-actions">
      <strong>{sheet.file.name}</strong>
      {pending
        ? <button type="button" onClick={cancel}>Cancel detection</button>
        : <button type="button" onClick={detect} disabled={!face}>Find guides</button>}
      <button type="button" onClick={remove}>Remove photo</button>
    </div>
    {pending && <p role="status">Loading the models and finding guides on this device…</p>}
    {result && !result.success && <p role="alert">{result.message}</p>}
    <PhotoEditor sheet={sheet} detection={result?.success ? result.value : null} update={update}
      ready={setFace} />
  </>;
}
