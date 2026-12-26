import type { Page } from "playwright-core";

import { GalleryAddress } from "../../gallery/GalleryAddress";
import { GalleryArchetype } from "../../gallery/package/GalleryArchetype";
import { GalleryCatalogue } from "../../gallery/package/GalleryCatalogue";
import type { IGalleryCatalogue } from "../../gallery/structures/IGalleryCatalogue";
import type { IGalleryRequest } from "../../gallery/structures/IGalleryRequest";
import type { IGalleryView } from "../../gallery/structures/IGalleryView";

/** One archetype address the browser opens and what its page must show. */
interface IArchetypeCase {
  /** What the case is, for the log. */
  name: string;

  /** The address under the site's root. */
  path: string;

  /** The address it must end on. */
  arrives?: string;

  /** Selectors that must match. */
  shows: string[];

  /** Selectors that must match nothing. */
  lacks: string[];

  /** The most WebGL contexts the page may create. */
  contexts?: number;

  /** A check that needs the rendered picture. */
  check?: (page: Page, problems: string[]) => Promise<void>;
}

/** One form of a displayed producer with what its page lists. */
interface IForm {
  request: IGalleryRequest;
  view: GalleryArchetype.IBuilt["view"];
}

/** A drawn archetype. */
const DRAWN: string = '.am-viewport[aria-busy="false"] canvas';

/** What no archetype's page may show. */
const FAILED: string[] = [".am-viewport-error"];

/**
 * The archetype pages a browser opens, one for each thing such a page can show.
 *
 * Each takes the first archetype that has the thing. `checkArchetypeAliases`
 * checks every archetype without a browser.
 *
 * @returns The cases.
 * @throws {Error} When no archetype has one of the things.
 */
export function archetypeSmokeCases(): readonly IArchetypeCase[] {
  const catalogue: IGalleryCatalogue = GalleryCatalogue.catalogue();
  const forms: Iterator<IForm> = formsOf(catalogue);
  const read: IForm[] = [];
  /** The first form that has a thing; forms are built only as far as one is needed. */
  function first<Found>(thing: string, find: (form: IForm) => Found | undefined): [IForm, Found] {
    for (let index: number = 0; ; ++index) {
      if (index === read.length) {
        const next: IteratorResult<IForm> = forms.next();
        if (next.done === true) throw new Error(`No archetype has ${thing}`);
        read.push(next.value);
      }
      const found: Found | undefined = find(read[index]!);
      if (found !== undefined) return [read[index]!, found];
    }
  }

  const [drawn, band] = first("a drawn dimension", ({ view }: IForm) =>
    view.dimensions.find(({ minimum, maximum }: IGalleryView.IDimension): boolean => maximum > minimum),
  );
  const [derived, single] = first("a dimension without a band", ({ view }: IForm) =>
    view.dimensions.find(({ minimum, maximum }: IGalleryView.IDimension): boolean => maximum === minimum),
  );
  const [jointed, state] = first("a joint that moves", ({ request, view }: IForm) => movedState(request, view));
  const [varied, key] = first("several forms", ({ request }: IForm): string | undefined =>
    catalogue.groups
      .flatMap(({ subjects }: IGalleryCatalogue.IGroup): IGalleryCatalogue.ISubject[] => subjects)
      .find(({ id, variants }: IGalleryCatalogue.ISubject): boolean => id === request.subject && variants.length > 1)
      ?.variantKey,
  );

  const moved: string = GalleryAddress.encode({ ...jointed.request, state });
  const plain: string = GalleryAddress.encode(drawn.request);
  return [
    {
      name: "an archetype opens with its drawn dimensions",
      path: `archetypes/${plain}`,
      shows: [DRAWN, `aside[aria-label="Details"] td:text-is("${band.name}")`],
      lacks: FAILED,
      contexts: 1,
    },
    {
      name: "a dimension without a band shows as a single value",
      path: `archetypes/${GalleryAddress.encode(derived.request)}`,
      shows: [
        DRAWN,
        `aside[aria-label="Details"] tr:has(td:text-is("${single.name}")) .am-band-text:text-is("Single value")`,
      ],
      lacks: FAILED,
      contexts: 1,
    },
    {
      name: "the choice of a form carries the name of its parameter",
      path: `archetypes/${GalleryAddress.encode(varied.request)}`,
      shows: [
        DRAWN,
        `aside[aria-label="Details"] .am-label:text-is("${key[0]!.toUpperCase()}${key.slice(1)}")`,
      ],
      lacks: FAILED,
      contexts: 1,
    },
    {
      name: "an archetype opens with a moved joint and its marks",
      path: `archetypes/${moved}`,
      shows: [
        DRAWN,
        ".am-viewport-tag",
        'aside[aria-label="Details"] [role="group"][aria-label="Details view"]',
      ],
      lacks: FAILED,
      check: checkLabels,
    },
    {
      name: "the former archetype address arrives with its query",
      path: `objects/${plain}`,
      arrives: `archetypes/${plain}`,
      shows: [DRAWN],
      lacks: FAILED,
    },
    ...replaced(catalogue),
  ];
}

/** Marks must keep their labels inside the picture as the page narrows. */
async function checkLabels(page: Page, problems: string[]): Promise<void> {
  const original = page.viewportSize()!;
  for (const width of [390, original.width]) {
    await page.setViewportSize({ width, height: original.height });
    const findings: string[] = await page.evaluate(async (): Promise<string[]> => {
      await document.fonts.ready;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const picture: DOMRect = document.querySelector(".am-viewport-tags")!.getBoundingClientRect();
      const labels = Array.from(document.querySelectorAll(".am-viewport-tag"), (tag) => ({
        id: tag.textContent,
        box: tag.getBoundingClientRect(),
      }));
      const errors: string[] = [];
      if (!labels.length) errors.push("No labels");
      for (const [index, { id, box }] of labels.entries()) {
        if (!box.width || !box.height || box.left < picture.left || box.top < picture.top ||
            box.right > picture.right || box.bottom > picture.bottom)
          errors.push(`Clipped label: ${id}`);
        for (const other of labels.slice(0, index))
          if (box.left < other.box.right && box.right > other.box.left &&
              box.top < other.box.bottom && box.bottom > other.box.top)
            errors.push(`Overlapping labels: ${id}, ${other.id}`);
      }
      return errors;
    });
    for (const finding of findings) problems.push(`${width}px: ${finding}`);
  }
}

/** The first replaced producer whose forms became producers, and the first whose forms kept a choice. */
function replaced(catalogue: IGalleryCatalogue): IArchetypeCase[] {
  return [
    (variant: string): boolean => variant === "",
    (variant: string): boolean => variant !== "",
  ].flatMap((wanted: (variant: string) => boolean): IArchetypeCase[] => {
    for (const { id, variants } of catalogue.aliases ?? []) {
      const found: IGalleryCatalogue.IAliasVariant | undefined = variants.find(
        ({ variant }: IGalleryCatalogue.IAliasVariant): boolean => wanted(variant),
      );
      if (found === undefined) continue;
      const saved: IGalleryRequest = requestOf(id, found.id);
      return [
        {
          name: `the replaced producer ${id} opens ${found.subject} with its seed`,
          path: `archetypes/${GalleryAddress.encode(saved)}`,
          arrives: `archetypes/${GalleryAddress.encode({ ...saved, subject: found.subject, variant: found.variant })}`,
          shows: [DRAWN],
          lacks: FAILED,
          contexts: 1,
        },
      ];
    }
    return [];
  });
}

/** Build every form of the catalogue in its order, one when it is asked for. */
function* formsOf(catalogue: IGalleryCatalogue): Generator<IForm, void> {
  for (const { subjects } of catalogue.groups)
    for (const { id, variants } of subjects) {
      const request: IGalleryRequest = requestOf(id, variants[0]?.id ?? "");
      const built: ReturnType<typeof GalleryArchetype.build> = GalleryArchetype.build(request);
      if (built.success) yield { request, view: built.value.view };
    }
}

/** A form with a seed, its joints at rest and its sites drawn. */
function requestOf(subject: string, variant: string): IGalleryRequest {
  return { subject, variant, seed: 7, state: {}, affordances: true };
}

/** Half the travel of the first axis that the model takes, when it has one. */
function movedState(
  request: IGalleryRequest,
  view: GalleryArchetype.IBuilt["view"],
): Record<string, number> | undefined {
  for (const { axes } of view.joints)
    for (const { key, minimum, maximum } of axes) {
      if (maximum <= minimum) continue;
      const state: Record<string, number> = { [key]: (maximum > 0 ? maximum : minimum) / 2 };
      if (GalleryArchetype.build({ ...request, state }).success) return state;
    }
  return undefined;
}
