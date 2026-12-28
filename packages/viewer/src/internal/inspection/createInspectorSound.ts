import type { IAutoMovieMixFilmSound } from "@automovie/interface";
import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { createAudioSource } from "../playback/createAudioSource";
import type { IInspectorSound } from "./IInspectorSound";
import { messageOfInspectorError } from "./messageOfInspectorError";

/**
 * Join a subject's soundtrack to the playhead.
 *
 * The soundtrack is mixed once, when the sound is first turned on. While it
 * sounds, the playhead follows the audio device, so picture and sound share
 * one clock. Whatever moves the playhead apart from playback itself, a seek, a
 * pause or another speed, range or mode, starts the sound again at the second
 * the playhead then stands on, and the picture waits until it sounds.
 */
export function createInspectorSound(
  props: ICreateInspectorSoundProps,
): IInspectorSound {
  const { playhead, report }: ICreateInspectorSoundProps = props;
  let on: boolean = false;
  let disposed: boolean = false;
  let context: AudioContext | undefined;
  let source: Required<AutoMovieViewerTransport.IAudio> | undefined;
  let preparing: boolean = false;
  let phase: "silent" | "starting" | "sounding" = "silent";
  let generation: number = 0;
  let heard: number = 0;
  let followed: AutoMovieViewerInspectorPlayhead.ISnapshot | undefined;
  let notice: string | null = null;

  function silence(): void {
    ++generation;
    source?.pause();
    phase = "silent";
  }

  function fail(error: unknown): void {
    on = false;
    silence();
    report({ status: "off", message: messageOfInspectorError(error) });
  }

  async function prepare(): Promise<void> {
    preparing = true;
    report({ status: "preparing", message: null });
    try {
      context ??= props.open();
      const mixed: IInspectorSoundtrack = await props.mix();
      if (disposed) return;
      const buffer: AudioBuffer =
        "pcm" in mixed
          ? fillAudioBuffer(context, mixed.pcm, mixed.channels, mixed.sampleRate)
          : await context.decodeAudioData(mixed.wav.slice().buffer);
      if (disposed) return;
      notice = mixed.notice;
      source = createAudioSource({
        context,
        decoded: { [TRACK]: { buffer, digest: mixed.sha256 } },
        cues: [
          {
            ...{ id: TRACK, asset: TRACK, digest: mixed.sha256 },
            ...{ clock: "film", start: 0, offset: 0, duration: null },
            ...{ rate: 1, gain: 1, pan: 0 },
          },
        ],
      });
      report({ status: on ? "on" : "off", message: notice });
    } catch (error: unknown) {
      if (!disposed) fail(error);
    } finally {
      preparing = false;
    }
  }

  function restart(
    from: AutoMovieViewerInspectorPlayhead.ISnapshot,
    player: Required<AutoMovieViewerTransport.IAudio>,
  ): void {
    silence();
    if (!from.playing) return;
    phase = "starting";
    const own: number = generation;
    player
      .play(
        playhead.cursor,
        from.rate,
        from.mode === "loop"
          ? { start: from.interval[0], end: from.interval[1] }
          : undefined,
      )
      .then((): void => {
        if (own !== generation) return;
        phase = "sounding";
        heard = 0;
      })
      .catch((error: unknown): void => {
        if (own === generation && !disposed) fail(error);
      });
  }

  return {
    turn: (value: boolean): void => {
      if (disposed || value === on) return;
      on = value;
      followed = undefined;
      if (!value) silence();
      if (source !== undefined)
        report({ status: value ? "on" : "off", message: notice });
      else if (preparing)
        report({ status: value ? "preparing" : "off", message: null });
      else if (value) void prepare();
    },
    advance: (wallSeconds: number): void => {
      if (!on || source === undefined) {
        playhead.advance(wallSeconds);
        return;
      }
      const before: AutoMovieViewerInspectorPlayhead.ISnapshot =
        playhead.getSnapshot();
      if (followed === undefined || moves(followed, before))
        restart(before, source);
      followed = before;
      if (phase === "starting") return;
      if (phase === "silent") playhead.advance(wallSeconds);
      else {
        const now: number = source.elapsed();
        if (now <= heard) return;
        playhead.advance(now - heard);
        heard = now;
      }
      followed = playhead.getSnapshot();
      if (!followed.playing && phase === "sounding") silence();
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      ++generation;
      phase = "silent";
      const owned: typeof source = source;
      source = undefined;
      AutoMovieRenderSceneRenderMode.restoreState([
        // The source silences itself before it releases what it mixed.
        (): void => owned?.dispose(),
        (): void => {
          // A device that a page or a browser has closed before refuses again.
          void context?.close().catch((): void => {});
        },
      ]);
    },
  };
}

/** Name of the one cue, the whole mixed soundtrack. */
const TRACK: string = "soundtrack";

/** Whether something other than playback changed what plays. */
function moves(
  last: AutoMovieViewerInspectorPlayhead.ISnapshot,
  next: AutoMovieViewerInspectorPlayhead.ISnapshot,
): boolean {
  return (
    last.jump !== next.jump ||
    last.playing !== next.playing ||
    last.rate !== next.rate ||
    last.mode !== next.mode ||
    last.interval[0] !== next.interval[0] ||
    last.interval[1] !== next.interval[1]
  );
}

/**
 * Fill a Web Audio buffer directly from interleaved float32 PCM without
 * encoding, hashing, copying or decoding a 16-bit WAVE stream.
 */
function fillAudioBuffer(
  context: AudioContext,
  pcm: Float32Array,
  channels: number,
  sampleRate: number,
): AudioBuffer {
  const frames: number = Math.floor(pcm.length / channels);
  const buffer: AudioBuffer = context.createBuffer(channels, frames, sampleRate);
  if (channels === 1) {
    buffer.getChannelData(0).set(pcm.subarray(0, frames));
    return buffer;
  }
  for (let c: number = 0; c < channels; ++c) {
    const channel: Float32Array = buffer.getChannelData(c);
    for (let f: number = 0; f < frames; ++f)
      channel[f] = pcm[f * channels + c]!;
  }
  return buffer;
}

/** A mixed soundtrack and what the mix left out, if anything. */
type IInspectorSoundtrack =
  | (Pick<IAutoMovieMixFilmSound.IResult, "wav" | "sha256"> & {
      readonly notice: string | null;
    })
  | {
      /** Interleaved float32 PCM mix, played directly without 16-bit rounding. */
      readonly pcm: Float32Array;
      /** Samples per second. */
      readonly sampleRate: number;
      /** Channel count of `pcm`. */
      readonly channels: number;
      /** Digest identifying the soundtrack cue. */
      readonly sha256: string;
      /** Missing-sound notice, or null. */
      readonly notice: string | null;
    };

interface ICreateInspectorSoundProps {
  /** The playhead moved. */
  readonly playhead: AutoMovieViewerInspectorPlayhead;

  /** Open the audio device; called once, when the sound is first turned on. */
  readonly open: () => AudioContext;

  /** Mix the subject's soundtrack. */
  readonly mix: () => Promise<IInspectorSoundtrack>;

  /** Hear what the sound does. */
  readonly report: (state: IAutoMovieViewerInspectorScene.ISoundState) => void;
}
