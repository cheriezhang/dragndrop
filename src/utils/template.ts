import type { DragEvent, InteractEvent } from "@interactjs/types";
import interact from "interactjs";
import type { Item, TemplateInteraction } from "../types";
import { getSnapPosition } from "./snap";

// 创建新组件
const createComponent = (x: number, y: number) => {
  return {
    id: `draggable-${Date.now()}`,
    x,
    y,
    width: 100,
    height: 100,
  };
};

// 检查元素是否完全在画布内
import { isInCanvas } from "./drag";

// 处理模板拖拽开始
const handleTemplateDragStart = (
  event: InteractEvent,
  ghostRef: React.RefObject<HTMLDivElement | null>
) => {
  const ghost = event.target.cloneNode(true) as HTMLDivElement;
  ghost.classList.add("ghost");
  ghost.style.transform = `translate(0px, 0px)`;
  event.target.dataset.x = `0`;
  event.target.dataset.y = `0`;

  const template = document.getElementById("template")!;
  template.style.position = "relative";
  template.appendChild(ghost);
  ghostRef.current = ghost;
};

// 处理模板拖拽移动
const handleTemplateDragMove = (
  event: DragEvent,
  ghostRef: React.RefObject<HTMLDivElement | null>
) => {
  const ghost = ghostRef.current;
  const target = event.target as HTMLElement;
  let x = parseFloat(target.dataset.x || `0`);
  let y = parseFloat(target.dataset.y || `0`);

  if (ghost) {
    x += event.dx;
    y += event.dy;
    ghost.style.zIndex = "1000";
    ghost.style.transform = `translate(${x}px, ${y}px)`;
    // 更新 dataset
    target.dataset.x = `${x}`;
    target.dataset.y = `${y}`;
  }
};

// 处理模板拖拽结束
const handleTemplateDragEnd = (
  event: DragEvent,
  items: Item[],
  setItems: React.Dispatch<React.SetStateAction<Item[]>>,
  canvasRect: DOMRect,
  ghostRef: React.RefObject<HTMLDivElement | null>
) => {
  const ghost = ghostRef.current;

  if (ghost && canvasRect) {
    ghost.style.opacity = "1";
    const relativeX = event.rect.left - canvasRect.left;
    const relativeY = event.rect.top - canvasRect.top;

    if (isInCanvas(event.rect as DOMRect, canvasRect)) {
      const newItem = createComponent(relativeX, relativeY);
      const { x, y } = getSnapPosition(newItem, items);
      setItems((prev) => [...prev, { ...newItem, x, y }]);
    }
    ghost.classList.remove("ghost");
    ghostRef.current?.remove();
    ghostRef.current = null;
  }
};

// 设置模板拖拽事件
export const setupTemplateDraggable = (props: TemplateInteraction) => {
  const { items, setItems, canvasRect, ghostRef } = props;

  interact(".draggable-template").draggable({
    inertia: true,
    listeners: {
      start: (event) => handleTemplateDragStart(event, ghostRef),
      move: (event) => handleTemplateDragMove(event, ghostRef),
      end: (event) =>
        handleTemplateDragEnd(event, items, setItems, canvasRect, ghostRef),
    },
  });
};

// 清理模板拖拽事件
export const cleanupTemplateDraggable = () => {
  interact(".draggable-template").unset();
};
