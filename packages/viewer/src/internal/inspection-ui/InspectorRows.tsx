import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type JSX,
  type ReactNode,
  type RefObject,
} from "react";

import { releaseInspectorSteps } from "../inspection/releaseInspectorSteps";
import { prepareInspectorRowOffsets } from "./prepareInspectorRowOffsets";
import { selectInspectorRows } from "./selectInspectorRows";

/**
 * A list of any length of which only the rows near the view are in the page.
 *
 * It takes no scroll area of its own: whatever part of the page scrolls, the
 * rows drawn follow what of the list the window shows. Two spacers keep the
 * list's length, each row says its place in the whole, and the row being read
 * stays where it is when rows are added before it. Focus that moves to the next
 * row scrolls to it as in any list, since the rows after the view are drawn.
 */
export function InspectorRows<T>(props: IInspectorRowsProps<T>): JSX.Element {
  const { rows, id } = props;
  const list: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const [heights] = useState<Map<string, number>>(
    (): Map<string, number> => new Map(),
  );
  const [area, setArea] = useState<IArea>({ top: 0, view: 0 });
  const [measureVersion, measured] = useReducer(
    (count: number): number => count + 1,
    0,
  );
  // The row at the top of the view, by name, since rows before it may be added.
  const anchor: RefObject<IHeld | null> = useRef<IHeld | null>(null);

  useEffect((): (() => void) | undefined => {
    const element: HTMLDivElement | null = list.current;
    if (element === null) return undefined;
    const page: Document = element.ownerDocument;
    const view: Window = page.defaultView ?? window;
    function look(): void {
      const top: number = Math.max(0, -element!.getBoundingClientRect().top);
      setArea((last: IArea): IArea => {
        if (last.top === top && last.view === view.innerHeight) return last;
        anchor.current = null;
        return { top, view: view.innerHeight };
      });
    }
    look();
    // A scroll event does not bubble, and any element around may scroll.
    page.addEventListener("scroll", look, { capture: true, passive: true });
    view.addEventListener("resize", look);
    const observer: ResizeObserver | undefined =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver((): void => {
            look();
            measured();
          });
    observer?.observe(element);
    return (): void =>
      releaseInspectorSteps([
        (): void =>
          page.removeEventListener("scroll", look, { capture: true }),
        (): void => view.removeEventListener("resize", look),
        (): void => observer?.disconnect(),
      ]);
  }, []);

  const names: string[] = useMemo(
    (): string[] => rows.map(id),
    [rows, id],
  );
  const offsets: Float64Array = useMemo(
    (): Float64Array =>
      prepareInspectorRowOffsets(
        names.map((name: string): number | undefined => heights.get(name)),
        area.view,
      ),
    [names, heights, measureVersion, area.view],
  );
  const held: number =
    anchor.current === null ? -1 : names.indexOf(anchor.current.name);
  const plan: ReturnType<typeof selectInspectorRows> = selectInspectorRows(
    offsets,
    area.top,
    area.view,
    held === -1 ? null : { index: held, within: anchor.current!.within },
  );

  useLayoutEffect((): void => {
    const element: HTMLDivElement | null = list.current;
    if (element === null) return;
    anchor.current =
      plan.anchor === null
        ? null
        : { name: names[plan.anchor.index]!, within: plan.anchor.within };
    let changed: boolean = false;
    for (const row of element.children) {
      const name: string | undefined = (row as HTMLElement).dataset.row;
      const { height }: DOMRect = row.getBoundingClientRect();
      // A row inside a closed section has no height to keep.
      if (name === undefined || height === 0 || heights.get(name) === height)
        continue;
      heights.set(name, height);
      changed = true;
    }
    const moved: number = plan.top - area.top;
    if (moved !== 0) {
      scrollBy(element, moved);
      setArea({ ...area, top: plan.top });
    }
    if (changed) measured();
  });

  return (
    <div
      ref={list}
      role="list"
      aria-label={props.label}
      style={{ overflowAnchor: "none" }}
    >
      <div role="presentation" style={{ height: plan.before }} />
      {rows.slice(plan.first, plan.end).map(
        (row: T, index: number): JSX.Element => (
          <div
            key={names[plan.first + index]}
            data-row={names[plan.first + index]}
            role="listitem"
            aria-setsize={rows.length}
            aria-posinset={plan.first + index + 1}
          >
            {props.children(row)}
          </div>
        ),
      )}
      <div role="presentation" style={{ height: plan.after }} />
    </div>
  );
}

/** Scroll what scrolls the element, its nearest scrolling parent or the page. */
function scrollBy(element: HTMLElement, distance: number): void {
  const view: Window = element.ownerDocument.defaultView ?? window;
  let parent: HTMLElement | null = element.parentElement;
  while (
    parent !== null &&
    (parent.scrollHeight <= parent.clientHeight ||
      !["auto", "scroll"].includes(view.getComputedStyle(parent).overflowY))
  )
    parent = parent.parentElement;
  (parent ?? element.ownerDocument.scrollingElement)?.scrollBy(0, distance);
}

/** What of the list the window shows. */
interface IArea {
  /** Distance from the list's start to the window's top, CSS pixels. */
  readonly top: number;

  /** The window's height, CSS pixels. */
  readonly view: number;
}

/** The named row at the top of the view. */
interface IHeld {
  /** The row's name. */
  readonly name: string;

  /** Distance from the row's start to the view's, CSS pixels. */
  readonly within: number;
}

interface IInspectorRowsProps<T> {
  /** Names the list for a screen reader. */
  label: string;

  /** Every row. */
  rows: readonly T[];

  /** A row's name, its own and the same in every drawing. */
  id: (row: T, index: number) => string;

  /** Draw one row; space between rows is padding inside it. */
  children: (row: T) => ReactNode;
}
