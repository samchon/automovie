/** One text or edge of a page that is too pale for its ground. */
export interface IContrastFinding {
  /** What it is on the page, such as `p.am-muted`. */
  element: string;

  /** What is too pale: its text, its edge, or its focus ring. */
  part: "text" | "edge" | "ring";

  /** The theme and the state it was measured in, such as `dark, hovered`. */
  state: string;

  /** The foreground as measured, 0 to 255 for each channel. */
  front: number[];

  /** The ground it stands on. */
  back: number[];

  /** Their contrast ratio. */
  ratio: number;

  /** The least ratio it must reach. */
  least: number;
}

/** What one page was found to show. */
export interface IContrastReport {
  /** How many texts, edges and rings were measured. */
  measured: number;

  /** The texts whose ground is a picture, which this cannot measure. */
  overPicture: number;

  /** What is too pale, each once. */
  findings: IContrastFinding[];
}

/**
 * Measure the contrast of everything the open page shows, in the light and the
 * dark theme, at rest, with every element hovered, and with every element
 * focused. No colour is listed anywhere: what is shown is measured on the
 * ground it is shown on.
 *
 * The bounds are those of WCAG 2.2, success criteria 1.4.3 and 1.4.11: 4.5 for
 * text, 3 for large text, for the edge of a field and of what is selected, and
 * for the focus ring. A disabled control has none, as there.
 *
 * It runs inside the browser, so it refers to nothing outside itself.
 */
export function measureContrast(): IContrastReport {
  type Colour = [number, number, number, number];
  const root: HTMLElement = document.documentElement;
  const wasDark: boolean = root.classList.contains("dark");
  const canvas: HTMLCanvasElement = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen: CanvasRenderingContext2D = canvas.getContext("2d", {
    willReadFrequently: true,
  })!;
  const known: Map<string, Colour> = new Map();
  const report: IContrastReport = { measured: 0, overPicture: 0, findings: [] };
  const seen: Set<string> = new Set();

  /** Read any CSS colour as sRGB, with its opacity from 0 to 1. */
  function read(css: string): Colour {
    let colour: Colour | undefined = known.get(css);
    if (colour === undefined) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = "#000";
      pen.fillStyle = css;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
      colour = [r!, g!, b!, a! / 255];
      known.set(css, colour);
    }
    return colour;
  }
  function over(front: Colour, back: Colour, opacity: number = 1): Colour {
    const a: number = front[3] * opacity;
    return [0, 1, 2]
      .map((i: number): number => front[i]! * a + back[i]! * (1 - a))
      .concat(1) as Colour;
  }
  function luminance(colour: Colour): number {
    const [r, g, b]: number[] = colour.slice(0, 3).map((value: number): number => {
      const v: number = value / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  }
  function contrast(a: Colour, b: Colour): number {
    const [low, high]: number[] = [luminance(a), luminance(b)].sort(
      (x: number, y: number): number => x - y,
    );
    return (high! + 0.05) / (low! + 0.05);
  }

  /**
   * Every ground an element may stand on, painted from the page inwards: one, or
   * one for each stop of a gradient. Null over a picture.
   */
  function grounds(element: Element | null): Colour[] | null {
    const layers: CSSStyleDeclaration[] = [];
    for (let at: Element | null = element; at !== null; at = at.parentElement)
      layers.push(getComputedStyle(at));
    let result: Colour[] = [[255, 255, 255, 1]];
    if (getComputedStyle(root).colorScheme.includes("dark"))
      result = [[18, 18, 18, 1]];
    for (const style of layers.reverse()) {
      const colour: Colour = read(style.backgroundColor);
      result = result.map((ground: Colour): Colour => over(colour, ground));
      const image: string = style.backgroundImage;
      if (image === "none") continue;
      if (image.includes("url(")) return null;
      const stops: string[] =
        image.match(/(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)/g) ?? [];
      if (stops.length !== 0)
        result = stops.flatMap((stop: string): Colour[] =>
          result.map((ground: Colour): Colour => over(read(stop), ground)),
        );
    }
    return result;
  }

  function name(element: Element): string {
    const classes: string = [...element.classList]
      .filter((each: string): boolean => !each.startsWith("am-measured-"))
      .slice(0, 3)
      .map((each: string): string => `.${each}`)
      .join("");
    return `${element.tagName.toLowerCase()}${classes}`;
  }
  function judge(
    element: Element,
    part: IContrastFinding["part"],
    front: Colour,
    opacity: number,
    back: Colour[],
    least: number,
    state: string,
  ): void {
    ++report.measured;
    for (const ground of back) {
      const shown: Colour = over(front, ground, opacity);
      const ratio: number = contrast(shown, ground);
      if (ratio >= least) continue;
      const finding: IContrastFinding = {
        element: name(element),
        part,
        state,
        front: shown.slice(0, 3).map(Math.round),
        back: ground.slice(0, 3).map(Math.round),
        ratio,
        least,
      };
      const key: string = `${finding.element} ${part} ${finding.front} ${finding.back}`;
      if (!seen.has(key)) report.findings.push(finding);
      seen.add(key);
      return;
    }
  }

  /** How opaque an element is drawn, 0 when it is not shown. */
  function shownOpacity(element: Element): number {
    const box: DOMRect = element.getBoundingClientRect();
    // A label only for assistive technology is clipped to a point.
    if (box.width <= 1 || box.height <= 1) return 0;
    if (getComputedStyle(element).visibility !== "visible") return 0;
    let opacity: number = 1;
    for (let at: Element | null = element; at !== null; at = at.parentElement)
      opacity *= Number(getComputedStyle(at).opacity);
    return opacity;
  }

  const FIELD: string =
    "select, textarea, input:not([type=range], [type=checkbox], [type=radio], [type=file], [type=hidden])";
  const SELECTED: string =
    "[aria-selected=true], [aria-pressed=true], [aria-current]:not([aria-current=false])";
  const FOCUSABLE: string =
    "a[href], button, input, select, textarea, summary, canvas, [tabindex]";

  function measure(state: string, focused: boolean): void {
    for (const element of document.body.querySelectorAll("*")) {
      // The text of a drawing stands on its shapes, which have no ground here.
      if (element.closest("svg, script, style, noscript, template") !== null)
        continue;
      if (element.closest(":disabled, [aria-disabled=true]") !== null) continue;
      const opacity: number = shownOpacity(element);
      if (opacity === 0) continue;
      const style: CSSStyleDeclaration = getComputedStyle(element);

      if (focused) {
        if (
          element.matches(FOCUSABLE) &&
          style.outlineStyle !== "none" &&
          parseFloat(style.outlineWidth) > 0
        ) {
          const around: Colour[] | null = grounds(element.parentElement);
          if (around !== null)
            judge(element, "ring", read(style.outlineColor), opacity, around, 3, state);
        }
        continue;
      }

      const typed: HTMLInputElement | HTMLTextAreaElement | null =
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement
          ? element
          : null;
      const texts: string[] = [];
      if (
        [...element.childNodes].some(
          (node: ChildNode): boolean =>
            node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== "",
        ) ||
        typed?.matches(FIELD)
      )
        texts.push(style.color);
      if (typed !== null && typed.placeholder !== "" && typed.value === "")
        texts.push(getComputedStyle(element, "::placeholder").color);
      if (texts.length !== 0) {
        const back: Colour[] | null = grounds(element);
        if (back === null) ++report.overPicture;
        else {
          const size: number = parseFloat(style.fontSize);
          const large: boolean =
            size >= 24 || (size >= 56 / 3 && Number(style.fontWeight) >= 700);
          for (const text of texts)
            judge(element, "text", read(text), opacity, back, large ? 3 : 4.5, state);
        }
      }

      if (!element.matches(`${FIELD}, ${SELECTED}`)) continue;
      const around: Colour[] | null = grounds(element.parentElement);
      const inside: Colour[] | null = grounds(element);
      if (around === null || inside === null) continue;
      // A filled control shows its edge by its own ground.
      if (
        around.every((ground: Colour, i: number): boolean =>
          contrast(ground, inside[i] ?? inside[0]!) >= 3)
      )
        continue;
      const edges: Colour[] = (["Top", "Right", "Bottom", "Left"] as const)
        .filter(
          (side): boolean =>
            style[`border${side}Style`] !== "none" &&
            parseFloat(style[`border${side}Width`]) > 0,
        )
        .map((side): Colour => read(style[`border${side}Color`]))
        .filter((colour: Colour): boolean => colour[3] > 0);
      // What is selected may be marked by its text or its ground instead.
      if (edges.length === 0 && !element.matches(FIELD)) continue;
      const strongest: Colour = edges.reduce(
        (best: Colour, edge: Colour): Colour =>
          contrast(over(edge, around[0]!), around[0]!) >
          contrast(over(best, around[0]!), around[0]!)
            ? edge
            : best,
        [0, 0, 0, 0],
      );
      judge(element, "edge", strongest, opacity, around, 3, state);
    }
  }

  // A state of the pointer or the keyboard cannot be set from a script, so each
  // rule that waits for one gets a twin beside it that waits for a class.
  const STATES: readonly [pseudo: RegExp, mark: string][] = [
    [/(?<!\\):hover\b/g, "am-measured-hover"],
    [/(?<!\\):focus-visible\b/g, "am-measured-focus"],
  ];
  const added: [CSSStyleSheet | CSSGroupingRule, number][] = [];
  function twin(owner: CSSStyleSheet | CSSGroupingRule): void {
    for (let i: number = 0; i < owner.cssRules.length; ++i) {
      const rule: CSSRule = owner.cssRules[i]!;
      if (rule instanceof CSSStyleRule) {
        let selector: string = rule.selectorText;
        for (const [pseudo, mark] of STATES)
          selector = selector.replace(pseudo, `.${mark}`);
        if (selector !== rule.selectorText) {
          owner.insertRule(`${selector} { ${rule.style.cssText} }`, i + 1);
          added.push([owner, ++i]);
        }
        // Rules nested in this one.
        twin(rule as unknown as CSSGroupingRule);
      } else if (rule instanceof CSSGroupingRule) twin(rule);
    }
  }
  function mark(name: string, on: boolean): void {
    for (const element of document.body.querySelectorAll("*"))
      element.classList.toggle(name, on);
  }

  // A colour on its way to another is not measured.
  const still: HTMLStyleElement = document.createElement("style");
  still.textContent =
    "*, *::before, *::after { transition: none !important; animation: none !important; }";
  document.head.append(still);
  for (const sheet of document.styleSheets) twin(sheet);
  try {
    for (const dark of [false, true]) {
      root.classList.toggle("dark", dark);
      const theme: string = dark ? "dark" : "light";
      measure(theme, false);
      mark("am-measured-hover", true);
      measure(`${theme}, hovered`, false);
      mark("am-measured-hover", false);
      mark("am-measured-focus", true);
      measure(`${theme}, focused`, true);
      mark("am-measured-focus", false);
    }
  } finally {
    root.classList.toggle("dark", wasDark);
    for (const [owner, index] of added.reverse()) owner.deleteRule(index);
    still.remove();
  }
  return report;
}
