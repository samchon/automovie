/** Every requested local component of one resolved node under a fixed parent. */
export interface IExportFrameTarget {
  /** Source frame key. */
  readonly node: string;
  /** Recipient's parent key in the same world frame. */
  readonly parent: string | null;
  /** Slots in the provider's channel order, including aliases. */
  readonly slots: number[];
}
