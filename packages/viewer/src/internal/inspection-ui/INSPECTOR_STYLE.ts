/**
 * How the inspector looks. Every rule is under the class `automovie-inspector`
 * in the cascade layer `automovie`, so a host's rule outside a layer wins, and
 * the named properties change a colour or a size everywhere it is used.
 *
 * `light-dark` takes the first colour in a light page and the second in a dark
 * one, as `color-scheme` says. Only colours that are data stand on elements.
 */
export const INSPECTOR_STYLE: string = `
@layer automovie {
  .automovie-inspector {
    color-scheme: light dark;
    --am-text: light-dark(#222, #eee);
    --am-muted: light-dark(#666, #aaa);
    --am-line: light-dark(#ddd, #444);
    --am-surface: light-dark(#fff, #1b1b1b);
    --am-canvas: #222;
    --am-error: light-dark(#c00, #ff7b72);
    --am-warning: light-dark(#a60, #e3a008);
    --am-accent: #e0f;
    --am-control: 1.25em;
    --am-tick: 0.6em;
    --am-side: minmax(18em, 24em);
    container: automovie-inspector / inline-size;
    inline-size: 100%;
    color: var(--am-text);
    background: var(--am-surface);
    font-family: sans-serif;
    font-size: 0.8125rem;
  }
  .automovie-inspector :is(button, input, select) { font: inherit; }
  .automovie-inspector p { margin-block: 0.3em; }
  .automovie-inspector :is(ul, ol) { margin: 0; }
  .automovie-inspector fieldset { min-inline-size: 0; margin: 0; padding: 0; border: 0; }
  .automovie-inspector fieldset > legend,
  .automovie-inspector .am-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .automovie-inspector .am-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1em;
  }
  @container automovie-inspector (min-width: 56em) {
    .automovie-inspector .am-layout { grid-template-columns: minmax(0, 1fr) var(--am-side); }
    .automovie-inspector .am-side { overflow-y: auto; max-block-size: 100vh; }
  }

  .automovie-inspector .am-picture { position: relative; }
  .automovie-inspector .am-canvas {
    display: block;
    inline-size: 100%;
    background: var(--am-canvas);
    line-height: 1.5;
  }
  .automovie-inspector .am-canvas[data-empty] { block-size: 16em; }
  .automovie-inspector .am-loading {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    color: #fff;
    pointer-events: none;
  }
  .automovie-inspector .am-labels {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    overflow: hidden;
    pointer-events: none;
    font-family: monospace;
    font-size-adjust: cap-height 1;
  }
  .automovie-inspector .am-labels rect { fill: #000; }
  .automovie-inspector .am-labels text { fill: #fff; }
  .automovie-inspector .am-frame { position: absolute; pointer-events: none; }
  .automovie-inspector .am-refused {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 0.5em;
    overflow: auto;
    background: var(--am-canvas);
    color: #ff7b72;
    pointer-events: auto;
  }
  .automovie-inspector .am-caption {
    position: absolute;
    inset-block-start: 100%;
    inset-inline: 0;
    block-size: 1.5em;
    padding: 0;
    border: 0;
    overflow: hidden;
    background: none;
    color: #eee;
    font-size: inherit;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
    pointer-events: auto;
  }
  .automovie-inspector [aria-pressed="true"] { font-weight: 600; }
  .automovie-inspector .am-pick {
    position: absolute;
    translate: -50% -50%;
    box-sizing: border-box;
    min-inline-size: 2em;
    padding: 0 0.3em;
    border: 0.15em solid #fff;
    border-radius: 1em;
    outline: 1px solid #000;
    background: var(--am-accent);
    color: #000;
    font: 0.8em / 1.7 monospace;
    text-align: center;
    pointer-events: none;
  }

  .automovie-inspector .am-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6em;
    margin-block: 0.5em;
  }
  .automovie-inspector .am-scrubber { flex: 1 1 14em; min-inline-size: 0; }
  .automovie-inspector .am-clock { font-variant-numeric: tabular-nums; }
  .automovie-inspector .am-slider {
    position: relative;
    block-size: var(--am-control);
    cursor: pointer;
    touch-action: pan-y;
    user-select: none;
  }
  .automovie-inspector .am-slider::before {
    content: "";
    position: absolute;
    inset-inline: 0;
    inset-block: calc(50% - 0.2em);
    border: 1px solid var(--am-muted);
    border-radius: 0.2em;
  }
  .automovie-inspector .am-slider:focus-visible { outline: 2px solid var(--am-text); outline-offset: 2px; }
  .automovie-inspector .am-slider[aria-disabled="true"] { cursor: default; opacity: 0.5; }
  .automovie-inspector .am-thumb {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: calc(var(--am-share) * (100% - var(--am-control)));
    inline-size: var(--am-control);
    block-size: var(--am-control);
    border-radius: 50%;
    background: var(--am-text);
  }
  .automovie-inspector .am-ticks {
    position: relative;
    block-size: 1.1em;
    margin-inline: calc(var(--am-control) / 2);
  }
  .automovie-inspector .am-tick {
    position: absolute;
    inset-inline-start: calc(var(--am-share) * 100%);
    margin-inline-start: calc(var(--am-tick) / -2);
    inline-size: var(--am-tick);
    block-size: 100%;
    padding: 0;
    border: 1px solid var(--am-muted);
    border-radius: 0.15em;
    background: var(--am-surface);
    cursor: pointer;
  }
  .automovie-inspector .am-tick[data-shared] { background: var(--am-muted); }
  .automovie-inspector .am-tick-size { position: absolute; inline-size: var(--am-tick); visibility: hidden; }
  .automovie-inspector .am-number { inline-size: 6em; }

  .automovie-inspector .am-section { padding-block: 0.5em; border-block-start: 1px solid var(--am-line); }
  .automovie-inspector .am-section > summary { cursor: pointer; font-weight: 600; }
  .automovie-inspector .am-section > div { padding-block-start: 0.5em; }
  .automovie-inspector .am-section > summary > span { font-weight: normal; }
  .automovie-inspector .am-line { display: block; }
  .automovie-inspector .am-gap { margin-block-end: 0.5em; }
  .automovie-inspector .am-plain { list-style: none; padding: 0; }
  .automovie-inspector .am-ordered { padding-inline-start: 1.6em; }
  .automovie-inspector .am-entry { padding-block-end: 0.3em; }
  .automovie-inspector .am-mono { font-family: monospace; }
  .automovie-inspector .am-muted { color: var(--am-muted); }
  .automovie-inspector .am-warning { color: var(--am-warning); }
  .automovie-inspector .am-error { color: var(--am-error); white-space: pre-line; }
  .automovie-inspector .am-message { white-space: pre-line; }
  .automovie-inspector .am-search { box-sizing: border-box; inline-size: 100%; }
  .automovie-inspector .am-copy { display: flex; align-items: center; gap: 0.3em; }
  .automovie-inspector .am-copy > input { flex: 1 1 auto; min-inline-size: 0; font-family: monospace; }

  .automovie-inspector .am-color {
    display: inline-block;
    inline-size: 0.8em;
    block-size: 0.8em;
    margin-inline-end: 0.4em;
    forced-color-adjust: none;
  }
  .automovie-inspector .am-row {
    display: grid;
    grid-template-columns: repeat(var(--am-columns), var(--am-control)) auto;
    align-items: center;
    column-gap: 0.35em;
  }
  .automovie-inspector .am-head {
    align-items: end;
    margin-block-end: 0.2em;
    border-block-end: 1px solid var(--am-line);
    color: var(--am-muted);
  }
  .automovie-inspector .am-head > .am-column { writing-mode: vertical-rl; rotate: 180deg; font-size: 0.85em; }
  .automovie-inspector .am-row > input { margin: auto; }
  .automovie-inspector .am-name {
    white-space: nowrap;
    padding-inline-start: calc(var(--am-depth) * 1em);
  }
  .automovie-inspector .am-path { font-weight: bold; }
  .automovie-inspector .am-path[data-drawn] { font-weight: normal; }
  .automovie-inspector .am-disclosure {
    inline-size: var(--am-control);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  .automovie-inspector span.am-disclosure { display: inline-block; cursor: default; }
  .automovie-inspector .am-swatch {
    position: relative;
    display: block;
    block-size: var(--am-control);
    border: 1px solid var(--am-muted);
    forced-color-adjust: none;
  }
  .automovie-inspector .am-swatch > input {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    margin: 0;
    padding: 0;
    opacity: 0;
    cursor: pointer;
  }
  .automovie-inspector .am-swatch:focus-within { outline: 2px solid var(--am-text); outline-offset: 1px; }
  .automovie-inspector .am-swatch[data-unread] {
    background: repeating-linear-gradient(45deg, var(--am-line) 0 0.2em, var(--am-surface) 0.2em 0.4em);
  }
  .automovie-inspector .am-swatch[data-override]::after {
    content: "";
    position: absolute;
    inset-block-start: -0.25em;
    inset-inline-end: -0.25em;
    inline-size: 0.5em;
    block-size: 0.5em;
    border-radius: 50%;
    background: var(--am-text);
    pointer-events: none;
  }
}
`;
