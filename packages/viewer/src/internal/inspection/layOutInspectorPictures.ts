/**
 * Lay equal pictures out on an area.
 *
 * Several rows and columns stay as they are. One row or column of pictures is
 * laid out in the number of columns that gives the largest pictures, the fewest
 * at a tie. Each picture keeps its aspect, stands in the middle of its place
 * and has its caption under it. A single picture fills the area.
 */
export function layOutInspectorPictures(
  props: ILayOutInspectorPicturesProps,
): IInspectorPictureLayout {
  const { area, picture, caption }: typeof props = props;
  const count: number = props.rows * props.columns;
  if (count === 1)
    return {
      width: area.width,
      height: area.height,
      places: [{ left: 0, top: 0 }],
    };
  function grid(columns: number): IGrid {
    const rows: number = Math.ceil(count / columns);
    const width: number = (area.width - GAP * (columns - 1)) / columns;
    const height: number = (area.height - GAP * (rows - 1)) / rows - caption;
    return {
      columns,
      place: { width, height },
      scale: Math.min(width / picture.width, height / picture.height),
    };
  }
  let best: IGrid = grid(props.columns);
  if (props.rows === 1 || props.columns === 1) {
    best = grid(1);
    for (let columns: number = 2; columns <= count; ++columns) {
      const next: IGrid = grid(columns);
      if (next.scale > best.scale) best = next;
    }
  }
  const { columns, place, scale }: IGrid = best;
  const width: number = Math.floor(scale * picture.width);
  const height: number = Math.floor(scale * picture.height);
  return {
    width,
    height,
    places: Array.from({ length: count }, (_, index: number): IPlace => {
      const column: number = index % columns;
      const row: number = Math.floor(index / columns);
      return {
        left: column * (place.width + GAP) + (place.width - width) / 2,
        top: row * (place.height + caption + GAP) + (place.height - height) / 2,
      };
    }),
  };
}

/** The line of the page's background between two pictures, CSS pixels. */
const GAP: number = 1;

interface ILayOutInspectorPicturesProps {
  /** The area, CSS pixels. */
  readonly area: ISize;

  /** The raster of one picture, whose aspect each keeps. */
  readonly picture: ISize;

  /** Number of rows of the table the pictures form. */
  readonly rows: number;

  /** Number of its columns. */
  readonly columns: number;

  /** Height of the caption under each of several pictures, CSS pixels. */
  readonly caption: number;
}

/** Where equal pictures stand on an area, CSS pixels. */
interface IInspectorPictureLayout extends ISize {
  /** The upper left corner of each picture, row by row. */
  readonly places: readonly IPlace[];
}

interface ISize {
  readonly width: number;
  readonly height: number;
}

interface IPlace {
  readonly left: number;
  readonly top: number;
}

/** The places a number of columns gives. */
interface IGrid {
  readonly columns: number;

  /** Room for one picture without its caption. */
  readonly place: ISize;

  /** CSS pixels per pixel of the picture's raster. */
  readonly scale: number;
}
