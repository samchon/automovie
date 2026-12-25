import type { IAutoMoviePlayback } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import type { AutoMovieViewerInspector } from "./AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorPanel } from "./IAutoMovieViewerInspectorPanel";

/**
 * What a page gives `AutoMovieViewerInspectorPage`: subjects, the first request and optional address and capture command wiring.
 */
export interface IAutoMovieViewerInspectorProps {
  /**
   * Preview rates the speed field suggests, in subject seconds per wall second.
   * The field takes any positive rate; an eighth to four times, each double the
   * one before, by default.
   */
  rates?: readonly number[];

  /**
   * Commands joined to the inspector's own; one with an own id replaces it, so
   * a host can move a key, and one with a `symbol` gets a button. Two commands
   * on one key are refused. Read once, at mount.
   */
  commands?: readonly AutoMovieViewerInspector.ICommand[];

  /**
   * Panels joined to the inspector's own in the column beside the picture. Two
   * panels with one id are refused. Create the list once, outside the
   * component, since a new panel object is drawn from the start.
   */
  panels?: readonly IAutoMovieViewerInspectorPanel[];

  /**
   * The subjects offered by name, the record a draw page's subject module gives; the request's `subject` key chooses one, and with one subject it may be left out.
   *
   * Each subject must keep its object identity across renders: the canvas mount is keyed on the chosen subject object, so a new object for the same name disposes the scene and builds it again. Create the record once, outside the component.
   */
  subjects: Readonly<Record<string, IAutoMovieRenderDrawSubject>>;

  /**
   * Read one production-relative file a subject's sound names, so the
   * inspector can play recorded sound. Without it only sound events are heard.
   * `AutoMovieViewerInspector.createSoundReader` gives one over HTTP.
   */
  readSound?: (path: string) => Promise<Uint8Array>;

  /**
   * Pixels a paused picture is drawn with per side of a pixel shown, for a
   * production delivered with another number than the draw page's own; a whole
   * number of 1 or more. Read at each mount of a subject.
   */
  supersample?: number;

  /** Address query text the inspector opens with, such as `location.search`; read once, at mount, by `AutoMovieViewerInspector.readAddress`. A text the grammar refuses, such as one with an unknown key, opens the request that asks for nothing, with the refusal shown. */
  initialText: string;

  /**
   * The command that captures what the page shows: an executable and its fixed
   * arguments, written for every shell the package knows, or a host's own
   * offers. `AutoMovieViewerInspector.offerCommand` puts one shell first. Omit
   * it when the host only offers an address.
   */
  captureCommand?:
    | readonly [string, ...string[]]
    | readonly AutoMovieViewerInspector.ICaptureCommandOffer[];

  /**
   * Hear the address text of the request after every change, and once at mount, so the page keeps its address equal to the request. `AutoMovieViewerInspector.createAddressWriter` gives one that writes through an injected `history`; without a listener the inspector touches no address.
   */
  onRequestChange?: (text: string) => void;

  /**
   * Take the inspector's playback once, at mount, to declare it on the window
   * as `IAutoMoviePlayback.IHost` says, so that a program can play and record
   * the page. `AutoMovieViewerInspector.mountPage` declares it by itself.
   */
  onPlayback?: (playback: IAutoMoviePlayback) => void;
}
