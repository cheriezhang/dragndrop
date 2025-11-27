import type { ResizeEvent } from "@interactjs/types";
import interact from "interactjs";
import type { Item, ItemInteraction } from "../types";
import { isInCanvas } from "./drag";

// 处理缩放移动
const handleResizeMove = (event: ResizeEvent) => {
  Object.assign(event.target.style, {
    width: `${event.rect.width}px`,
    height: `${event.rect.height}px`,
  });
};

// 处理缩放结束
const handleResizeEnd = (
  event: ResizeEvent,
  item: Item,
  setItems: React.Dispatch<React.SetStateAction<Item[]>>,
  canvasRect: DOMRect
) => {
  // 检查缩放后的元素是否完全在画布内
  if (isInCanvas(event.rect as DOMRect, canvasRect)) {
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? {
              ...i,
              width: event.rect.width,
              height: event.rect.height,
            }
          : i
      )
    );
  } else {
    // 回退到原始宽高
    event.target.style.width = `${item.width}px`;
    event.target.style.height = `${item.height}px`;
  }
};

// 设置项目缩放事件
export const setupItemResize = (props: ItemInteraction) => {
  const { item, setItems, canvasRect } = props;

  interact(`#${item.id}`).resizable({
    edges: { top: false, left: false, bottom: true, right: true },
    invert: "none",
    listeners: {
      move: handleResizeMove,
      end: (event) => handleResizeEnd(event, item, setItems, canvasRect),
    },
  });
};

// 清理项目缩放事件
export const cleanupItemResize = (itemId: string) => {
  interact(`#${itemId}`).unset();
};
