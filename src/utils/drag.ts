import type { DragEvent, InteractEvent } from "@interactjs/types";
import interact from "interactjs";
import type { Item, ItemInteraction } from "../types";
import { getSnapPosition } from "./snap";

// 检查元素是否完全在画布内
export const isInCanvas = (rect: DOMRect, canvasRect: DOMRect): boolean => {
  return (
    rect.top >= canvasRect.top &&
    rect.right <= canvasRect.right &&
    rect.bottom <= canvasRect.bottom &&
    rect.left >= canvasRect.left
  );
};

// 处理项目拖拽开始
const handleItemDragStart = (event: DragEvent, item: Item) => {
  console.log("drag start");
  const target = event.target as HTMLElement;
  target.dataset.x = `${item.x}`;
  target.dataset.y = `${item.y}`;
  target.classList.add("selected");
};

// 处理项目拖拽移动
const handleItemDragMove = (event: DragEvent, item: Item) => {
  const target = event.target as HTMLElement;
  let x = parseFloat(target.dataset.x || `${item.x}`);
  let y = parseFloat(target.dataset.y || `${item.y}`);

  x += event.dx;
  y += event.dy;

  target.style.transform = `translate(${x}px, ${y}px)`;
  target.dataset.x = `${x}`;
  target.dataset.y = `${y}`;
};

// 处理项目拖拽结束
const handleItemDragEnd = (
  event: InteractEvent & DragEvent,
  item: Item,
  items: Item[],
  setItems: React.Dispatch<React.SetStateAction<Item[]>>,
  canvasRect: DOMRect
) => {
  const originX = parseFloat(event.target.dataset.x!);
  const originY = parseFloat(event.target.dataset.y!);

  if (isInCanvas(event.rect as DOMRect, canvasRect)) {
    const relativeX = event.rect.left - canvasRect.left;
    const relativeY = event.rect.top - canvasRect.top;

    // 添加吸附逻辑
    const { x, y } = getSnapPosition(
      { ...item, x: relativeX, y: relativeY },
      items
    );
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, x, y } : i))
    );

    event.target.style.transform = `translate(${x}px, ${y}px)`;
    event.target.dataset.x = `${x}`;
    event.target.dataset.y = `${y}`;
  } else {
    // 回退到原始位置
    event.target.style.transform = `translate(${originX}px, ${originY}px)`;
  }
  event.target.classList.remove("selected");
};

// 设置项目拖拽事件
export const setupItemDraggable = (props: ItemInteraction) => {
  const { item, items, setItems, canvasRect } = props;

  interact(`#${item.id}`).draggable({
    inertia: true,
    modifiers: [
      interact.modifiers.restrictRect({
        restriction: "parent",
        endOnly: true,
      }),
    ],
    listeners: {
      start: (event) => handleItemDragStart(event, item),
      move: (event) => handleItemDragMove(event, item),
      end: (event) =>
        handleItemDragEnd(event, item, items, setItems, canvasRect),
    },
  });
};

// 清理项目拖拽事件
export const cleanupItemDraggable = (itemId: string) => {
  interact(`#${itemId}`).unset();
};
