import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawCall,
  IAutoMovieDrawnMouth,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionViewNamed,
  IAutoMovieMark,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/IAutoMovieRenderSectionRenderer";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/IAutoMovieRenderViewerSubjectBounds";
import { AutoMovieRenderDialogueMouthRecorder } from "../dialogue-audio/AutoMovieRenderDialogueMouthRecorder";
import { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderReplaceDrawInspectionProps } from "../../draw/IAutoMovieRenderReplaceDrawInspectionProps";
import { replaceDrawInspection } from "./replaceDrawInspection";

/**
 * The draw page's placement of its subject: the current inspection, the framing
 * boxes of fitted views and the dialogue mouths handed to the subject.
 *
 * Every placement it makes is a shot planned by
 * `AutoMovieRenderDraw.planPicture` and placed on its own entry clock by
 * `placeDrawLayer`: the drawn second and each framing or trail time as the shot
 * its own picture shows. Trail segments stop at a change in the displayed
 * playback entry.
 *
 * `inspect` ends the current inspection before placement, so a subject may
 * replace its objects during a seek, samples all `trail` patterns of the
 * request in one pass, places the drawn second, calls the caller's observation
 * of the settled scene and binds a fresh inspection to the resulting objects
 * with their current marks and sampled trails. `frame` places and inspects each
 * framing second of a fitted view and frames the union of what the inspection
 * leaves drawn, or its focus, measured once per view text, selection and span
 * of seconds. `restore` ends the current inspection before the host places the
 * scene itself.
 *
 * `speak` hands a subject with `speak` the film's dialogue mouths through an
 * `AutoMovieRenderDialogueMouthRecorder`, whose record is cleared right before
 * the drawn second is placed, so `mouths` are what the subject read for that
 * second.
 */
export class AutoMovieRenderDrawPlacement {
  /**
   * Restore the prior inspection, place the current subject, and inspect the
   * graph that placement produced.
   */
  public static replaceInspection(
    props: IAutoMovieRenderReplaceDrawInspectionProps,
  ): Promise<IAutoMovieRenderInspectionHandle> {
    return replaceDrawInspection(props);
  }
  /**
   * The current inspection, or null when none is applied.
   */
  private applied_: IAutoMovieRenderInspectionHandle | null = null;

  /**
   * Framing boxes, one per view text, selection and span of seconds.
   */
  private readonly framings_: Map<
    string,
    IAutoMovieRenderViewerSubjectBounds | null
  > = new Map();

  /**
   * The dialogue mouths handed to the subject, which record what it reads.
   */
  private spoken_: AutoMovieRenderDialogueMouthRecorder | null = null;

  /**
   * Hold the subject, its name, which a refused plan names, and the renderer
   * the inspection measures with.
   */
  public constructor(
    private readonly name: string,
    private readonly scene: IAutoMovieRenderDrawScene,
    private readonly renderer: IAutoMovieRenderSectionRenderer,
  ) {}

  /** Hand a subject with `speak` the mouths of `track`. */
  public speak(track: IAutoMovieDialogueMouthTrack): void {
    if (this.scene.speak === undefined) return;
    this.spoken_ = new AutoMovieRenderDialogueMouthRecorder(track);
    this.scene.speak(this.spoken_.mouths);
  }

  /** The mouths read for the drawn second, or undefined without `speak`. */
  public mouths(): IAutoMovieDrawnMouth[] | undefined {
    return this.spoken_?.drawn();
  }

  /** End the current inspection before the host places the scene itself. */
  public restore(): void {
    this.applied_?.restore();
    this.applied_ = null;
  }

  /**
   * Place the shot the picture at `seconds` shows, its trails included, and
   * bind a fresh inspection of `request`, calling `onPlaced` on the settled
   * scene with its placed entry before the inspection changes it. An observer
   * that visits other seconds can clear their mouth reads before restoring
   * this placement. `onTrails` receives the samples used for the marks when
   * the request finds a trail. Pass the picture's admitted `preparedPlacement`
   * when a compositor has already planned this second. Otherwise a refused
   * plan rejects before placement.
   */
  public async inspect(
    request: IAutoMovieInspectionRequest,
    seconds: number,
    onPlaced?: (
      placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
      clearMouths: () => void,
    ) => void,
    onTrails?: (trails: readonly IAutoMovieInspectionTrail[]) => void,
    preparedPlacement?: AutoMovieRenderDraw.IPlanPicture["placed"],
  ): Promise<IAutoMovieRenderInspectionHandle> {
    const previous: IAutoMovieRenderInspectionHandle | null = this.applied_;
    this.applied_ = null;
    const handle: IAutoMovieRenderInspectionHandle =
      await AutoMovieRenderDrawPlacement.replaceInspection({
        previous,
        scene: this.scene.scene,
        request,
        renderer: this.renderer,
        markKinds: this.scene.markKinds,
        references: this.scene.references,
        place: (): Promise<IAutoMovieMark[]> =>
          this.place(request, seconds, preparedPlacement, onPlaced, onTrails),
      });
    this.applied_ = handle;
    return handle;
  }

  /** The framing box of a fitted view over the call's seconds. */
  public async frame(
    call: IAutoMovieDrawCall,
    view: IAutoMovieInspectionViewNamed,
  ): Promise<IAutoMovieRenderViewerSubjectBounds | null> {
    const key: string = JSON.stringify([
      call.view,
      call.request.parts,
      call.request.hide,
      call.request.surface,
      call.request.marks,
      call.request.trail,
      call.request.reach,
      call.request.ticks,
      call.frame,
    ]);
    if (this.framings_.has(key)) return this.framings_.get(key)!;
    let union: IAutoMovieRenderViewerSubjectBounds | null = null;
    for (const seconds of call.frame) {
      const handle: IAutoMovieRenderInspectionHandle = await this.inspect(
        call.request,
        seconds,
      );
      union = unite(union, handle.bounds(view.focus));
    }
    this.framings_.set(key, union);
    return union;
  }

  /**
   * The subject placed at a second, with its own marks and the trails the
   * request asks for there.
   */
  private async place(
    request: IAutoMovieInspectionRequest,
    seconds: number,
    preparedPlacement: AutoMovieRenderDraw.IPlanPicture["placed"] | undefined,
    onPlaced?: (
      placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
      clearMouths: () => void,
    ) => void,
    onTrails?: (trails: readonly IAutoMovieInspectionTrail[]) => void,
  ): Promise<IAutoMovieMark[]> {
    const scene: IAutoMovieRenderDrawScene = this.scene;
    const readMarks: IAutoMovieRenderDrawScene["marks"] =
      AutoMovieRenderDraw.prepareInspectionMarks(scene, request);
    const placed: AutoMovieRenderDraw.IPlanPicture["placed"] =
      preparedPlacement === undefined
        ? AutoMovieRenderDraw.planPicture(this.name, scene, seconds).placed
        : preparedPlacement;
    const name: string = this.name;
    function seek(at: number): Promise<void> {
      return AutoMovieRenderDraw.placeAutoMovieDrawLayer(
        name,
        scene,
        placed,
        at,
      );
    }
    const trails: IAutoMovieInspectionTrail[] =
      request.trail.length === 0
        ? []
        : await AutoMovieRenderDraw.samplePlayedTrails(
            this.name,
            scene,
            request,
            seconds,
          );

    const clearMouths = (): void => this.spoken_?.clear();
    clearMouths();
    await seek(seconds);
    onPlaced?.(placed, clearMouths);
    const marks: IAutoMovieMark[] = [
      ...(readMarks?.(seconds) ?? []),
      ...AutoMovieRenderInspection.markTrails(trails, seconds),
    ];
    if (trails.length !== 0) onTrails?.(trails);
    return marks;
  }
}

/**
 * The smallest box holding two boxes, either of which may be absent.
 */
function unite(
  a: IAutoMovieRenderViewerSubjectBounds | null,
  b: IAutoMovieRenderViewerSubjectBounds | null,
): IAutoMovieRenderViewerSubjectBounds | null {
  if (a === null || b === null) return a ?? b;
  return {
    min: {
      x: Math.min(a.min.x, b.min.x),
      y: Math.min(a.min.y, b.min.y),
      z: Math.min(a.min.z, b.min.z),
    },
    max: {
      x: Math.max(a.max.x, b.max.x),
      y: Math.max(a.max.y, b.max.y),
      z: Math.max(a.max.z, b.max.z),
    },
  };
}
