import {
  AutoMovieHumanF1FaceCentres as C,
  AutoMovieHumanF1FacePriors as P,
} from "@automovie/human";

/**
 * The head's parts as the fit will take them, as far as they go before the fit tool exports its part record: each part's path, the
 * direction its chart starts from, its layout's kind and its clip, all built from landmarks by `AutoMovieHumanF1FaceCentres`
 * (`packages/human/docs/techniques/face-one-shot.md`, The design).
 *
 * The clips are complementary by construction: the eye keeps the skin inside its orbit's cylinder, the lips the skin inside their wedge,
 * and the wall keeps what neither keeps above the ring, reading the same two surfaces with the opposite sign. So no skin is fitted twice
 * and none is left out, which `FamilyConicFace.ts --divides` counts on the reference's vertices. A paired part is declared on +Z only;
 * the wall, which is fitted as one half, reads a -Z point through its reflection.
 *
 * Where two parts' surfaces overlap, one keeps the skin by declaration. Beside the nose's root the eye's cylinder and the nose's plane
 * both hold the medial upper lid, which is the eye's: the nose's clip leaves the orbit's skin out. Under the columella the nose's plane
 * and the lips' wedge both hold subnasale, which is the nose's: the lips' clip leaves the nose's skin out. `--divides` counts every vertex
 * two parts keep and every vertex none keeps.
 *
 * The auricle is not a part here: its root surface is the joints batch's. The wall leaves out the skin inside the auricle's outline
 * (`auricle`) when one is given, so it runs on under the ear without reading it. The stations each family ends at are read on the skin
 * when it is fitted.
 */
export namespace FamilyConicHeadParts {
  /** A point or a direction in the reference frame, mm. */
  export type V = [number, number, number];

  /** The landmarks the parts are built from, on +Z and the median plane. */
  export interface ILandmarks {
    /** The root of the nose on the median profile. */
    nasion: V;

    /** The +Z alar base: the facial insertion of the ala, on the crease where it meets the cheek. */
    alarBase: V;

    /** Where the columella meets the upper lip. */
    subnasale: V;

    /** The middle of the lips' line. */
    stomion: V;

    /** The +Z mouth corner. */
    cheilion: V;

    /** The deepest point of the sulcus under the lower lip. */
    sublabiale: V;

    /** The corner between the floor under the jaw and the neck's front. */
    cervical: V;

    /** The +Z globe's centre. */
    globe: V;

    /** The +Z inner canthus. */
    endocanthion: V;

    /** The +Z outer canthus. */
    exocanthion: V;
  }

  /** One part as the fit will take it. */
  export interface IPart {
    /** The family's name. */
    name: string;

    /** The path's two centres, mm: its sections are square to the line through them. */
    centres: [V, V];

    /**
     * The stations the family's face runs over along its path, mm from its first centre. The eye, the lips and the nose run from one
     * centre to the other; the wall starts at the ring and ends where the skin does, at the crown, which is read on the skin when it is
     * fitted and is null here.
     */
    domain: [number, number | null];

    /** The direction the chart's phase 0 starts from. */
    up: V;

    /** The section layout's kind: `bilateral` for a part the median plane halves, `inflected` for one with grooves along its path. */
    layout: "bilateral" | "inflected";

    /**
     * Whether a point is this part's skin. A point exactly on a surface is the part's whose surface it is (the nose's on its plane, the
     * eye's on its cylinder, the lips' on their wedge) and never a neighbour's, so every point above the ring is exactly one part's: the
     * eye's where it stands on or inside its cylinder; else the nose's on or inside the nose's surface; else the lips' on or inside their
     * wedge; else the wall's.
     */
    keeps: (p: V) => boolean;

    /** How far a point stands outside the part's own skin, mm, positive outside. */
    outside: (p: V) => number;
  }

  /**
   * The +Z auricle as the wall leaves it out: the ear's frame and the auricle's outline, its helix's and its plate's points, in the reference
   * frame.
   */
  export interface IAuricle {
    /** The ear's frame: its origin at tragion and its axes, the third square to the auricle's plate and out of the head. */
    frame: { origin: V; axes: [V, V, V] };

    /** Points round the auricle's free edge. */
    outline: V[];
  }

  /** How far the wall's path runs past the head's origin, mm: past the crown, where the skin ends and the family closes in a tip. */
  export const PAST_ORIGIN_MM: number = 160;

  /** How far outside the auricle's outline the wall leaves the skin out, mm: the sulcus where the auricle leaves the head. */
  export const AURICLE_MARGIN_MM: number = 4;

  /** How deep under the auricle's plate the wall leaves the skin out, mm: past the concha's floor, short of the skull's far side. */
  export const AURICLE_DEPTH_MM: number = 30;

  /**
   * The auricle's outline as a signed measure, nonpositive inside: an elliptic cylinder square to the ear's plate, about the middle of the
   * outline's box in the plate, its semi-axes those of the box grown until every outline point stands `AURICLE_MARGIN_MM` inside, and
   * ended `AURICLE_DEPTH_MM` under the plate.
   *
   * @param auricle The ear's frame and the auricle's outline.
   */
  export function auricle(auricle: IAuricle): (p: V) => number {
    const { origin, axes } = auricle.frame;
    function local(p: V): V {
      const d: V = sub(p, origin);
      return [dot(d, axes[0]), dot(d, axes[1]), dot(d, axes[2])];
    }
    const points: V[] = auricle.outline.map(local);
    const xs: number[] = points.map((q: V): number => q[0]);
    const ys: number[] = points.map((q: V): number => q[1]);
    const centre: [number, number] = [
      (Math.min(...xs) + Math.max(...xs)) / 2,
      (Math.min(...ys) + Math.max(...ys)) / 2,
    ];
    const half: [number, number] = [
      (Math.max(...xs) - Math.min(...xs)) / 2,
      (Math.max(...ys) - Math.min(...ys)) / 2,
    ];
    // The box's own ellipse leaves its corners out; grow it uniformly until it holds every outline point, then by the margin.
    const grow: number = Math.max(
      1,
      ...points.map((q: V): number => Math.hypot((q[0] - centre[0]) / half[0], (q[1] - centre[1]) / half[1])),
    );
    const semi: [number, number] = [
      half[0] * grow + AURICLE_MARGIN_MM,
      half[1] * grow + AURICLE_MARGIN_MM,
    ];
    return (p: V): number => {
      const q: V = local(p);
      const inside: number = (Math.hypot((q[0] - centre[0]) / semi[0], (q[1] - centre[1]) / semi[1]) - 1) * Math.min(semi[0], semi[1]);
      return Math.max(inside, -(q[2] + AURICLE_DEPTH_MM));
    };
  }
  /**
   * The head's wall, the +Z eye and the lips.
   *
   * @param m The landmarks.
   * @param axes The head frame's X (forward), Y and Z (toward +Z).
   * @param origin The head's origin, the bitragion midpoint.
   * @param neck The neck's base centre, where the path to the head's origin starts.
   * @param ear The +Z auricle the wall leaves out; absent, the wall keeps the auricle's skin.
   */
  export function build(m: ILandmarks, axes: [V, V, V], origin: V, neck: V, ear?: IAuricle): IPart[] {
    const ring: C.IPlane = C.ring(neck, origin, m.cervical);
    const frame: ReturnType<typeof C.eye> = C.eye(
      m.globe,
      m.endocanthion,
      m.exocanthion,
      axes[0],
    );
    const orbit: (p: V) => number = C.orbit(frame);
    const mouth: C.IMuzzle = C.muzzle(m.stomion, m.cheilion, axes[0], axes[2]);
    const wedge: (p: V) => number = C.wedge(mouth, m.sublabiale, m.subnasale);
    const line: V = frame.axes[2];
    const tent: (p: V) => number = C.nasal(m.nasion, m.subnasale, m.alarBase);
    const pinna: (p: V) => number = ear === undefined
      ? (): number => 1
      : auricle(ear);
    const rise: V = sub(origin, ring.point);
    const crown: V = along(origin, rise, PAST_ORIGIN_MM / Math.hypot(...rise));

    // The nose's path: parallel to subnasale to nasion, through the median point as deep as the alar bases stand, and starting at
    // subnasale's level, so a station is the nasal surface's own distance along the line and the domain, subnasale's level to nasion's,
    // is the skin the surface keeps. Started level with the alar bases (7 mm higher on f1), the path missed the base below them and
    // ran past nasion's level, where its last 15 sections kept under three points.
    const bridge: V = sub(m.nasion, m.subnasale);
    const axis: V = along([0, 0, 0], bridge, 1 / Math.hypot(...bridge));
    const level: V = [m.alarBase[0], m.alarBase[1], 0];
    const root: V = along(level, axis, -dot(sub(level, m.subnasale), axis));
    // The lips' chart starts on the upper lip, halfway between stomion's and subnasale's directions about the mouth's line (f1: 19.4
    // degrees above the lips' line, labrale superius 20.6). The chart turns `v = u x t`, downward here, so the lips' line lies after the
    // first extreme, where a groove of the layout may stand; started on the line, the line was that extreme itself and no groove reached it.
    function square(p: V): V {
      const d: V = sub(p, mouth.frame.origin);
      const t: V = mouth.frame.axes[2];
      const q: V = along(d, t, -dot(d, t));
      return along([0, 0, 0], q, 1 / Math.hypot(...q));
    }
    const upper: V = square(m.subnasale);
    const seal: V = square(m.stomion);
    const bisector: V = [
      upper[0] + seal[0],
      upper[1] + seal[1],
      upper[2] + seal[2],
    ];
    const lipsUp: V = along([0, 0, 0], bisector, 1 / Math.hypot(...bisector));
    const parts: Omit<IPart, "domain">[] = [
      {
        name: "head",
        keeps: (p: V): boolean => dot(sub(p, ring.point), ring.normal) >= 0 && tent(p) > 0 && orbit([p[0], p[1], Math.abs(p[2])]) > 0 && wedge(p) > 0 && pinna([p[0], p[1], Math.abs(p[2])]) > 0,

        // The path runs on through the head's origin past the crown, so the wall's last section is the vault's and it closes in a tip.
        centres: [ring.point, crown],
        up: axes[0],
        layout: "bilateral",

        // The wall keeps what stands above the ring and inside none of the eye's cylinder, the auricle's (their twins' by reflection), the
        // lips' wedge and the nose's planes.
        outside: (p: V): number =>
          Math.max(-dot(sub(p, ring.point), ring.normal), -orbit([p[0], p[1], Math.abs(p[2])]), -wedge(p), -tent(p), -pinna([p[0], p[1], Math.abs(p[2])])),
      },
      {
        name: "nose",
        keeps: (p: V): boolean => tent(p) <= 0 && orbit([p[0], p[1], Math.abs(p[2])]) > 0,
        centres: [root, [root[0] + bridge[0], root[1] + bridge[1], root[2] + bridge[2]]],
        up: axes[0],
        layout: "bilateral",

        // Beside the nose's root the medial upper lids stand as far forward as the nose's plane (f1: x 107.5 to 108.2 at 1,596 to
        // 1,598 mm), across the medial canthal hollow behind it, so the skin both surfaces hold there is the eye's: kept by the nose,
        // its sections near nasion took a lid on each side and every ray from the path met the skin twice.
        outside: (p: V): number => Math.max(tent(p), -orbit([p[0], p[1], Math.abs(p[2])])),
      },
      {
        name: "eye",
        keeps: (p: V): boolean => orbit(p) <= 0,
        // The path runs over its clip's own extent: the orbit's cylinder reaches half the orbit's breadth either side of the globe's
        // centre along the canthal line, which is this path, so the path's ends are the cylinder's. Run on 8 mm past each canthus, the
        // eye's first and last 7 mm held no skin of its own (under three points a section) and its fields there were drawn from nothing;
        // a grown family was refused at the last station, its first arc not advancing round the path.
        centres: [along(m.globe, line, -P.ORBIT_BREADTH_MM / 2), along(m.globe, line, P.ORBIT_BREADTH_MM / 2)],
        up: frame.axes[0],
        layout: "inflected",
        outside: orbit,
      },
      {
        name: "lips",
        keeps: (p: V): boolean => tent(p) > 0 && orbit([p[0], p[1], Math.abs(p[2])]) > 0 && wedge(p) <= 0,
        centres: [along(mouth.frame.origin, mouth.frame.axes[2], -mouth.half), along(mouth.frame.origin, mouth.frame.axes[2], mouth.half)],
        up: lipsUp,
        layout: "inflected",

        // As the eye: under the columella the skin both surfaces hold is the nose's.
        outside: (p: V): number => Math.max(wedge(p), -tent(p)),
      },
    ];
    return parts.map(
      (one: Omit<IPart, "domain">): IPart => ({
        ...one,
        domain: [
          0,
          one.name === "head"
            ? null
            : Math.hypot(...sub(one.centres[1], one.centres[0])),
        ],
      }),
    );
  }
  function sub(a: V, b: V): V {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function dot(a: V, b: V): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function along(o: V, d: V, t: number): V {
    return [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]];
  }
}
