export type Item = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type AlignItem = {
  distance: number;
  value: number;
};

export type SnapItem = AlignItem & {
  direction: "x" | "y";
};

export type Rect = { top: number; right: number; bottom: number; left: number };

type BaseInteraction = {
  items: Item[];
  setItems: React.Dispatch<React.SetStateAction<Item[]>>;
  canvasRect: DOMRect | null;
};

export type ItemInteraction = BaseInteraction & {
  item: Item;
};

export type TemplateInteraction = BaseInteraction & {
  ghostRef: React.RefObject<HTMLDivElement | null>;
};
