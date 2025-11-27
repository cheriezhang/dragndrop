import type { DragEvent, InteractEvent, ResizeEvent } from "@interactjs/types";
import interact from "interactjs";
import { SNAP_THRESHOLD } from "./constants";
import type {
  AlignItem,
  Item,
  ItemInteraction,
  Rect,
  SnapItem,
  TemplateInteraction,
} from "./types";

// 创建新组件
const createComponent = (x: number, y: number): Item => {
  return {
    id: `draggable-${Date.now()}`,
    x,
    y,
    width: 100,
    height: 100,
  };
};

// 获取对齐位置,只需要调整x
export const getAlignPosition = (
  currentItem: Item,
  otherItems: Item[]
): Item => {
  const { x } = currentItem;
  let snapX = x;

  const allAlignEdges: AlignItem[] = [];

  otherItems.forEach((otherItem) => {
    // 跳过当前item
    if (otherItem.id === currentItem.id) return;

    const leftDistance = Math.abs(x - otherItem.x);

    if (leftDistance < SNAP_THRESHOLD) {
      allAlignEdges.push({
        distance: leftDistance,
        value: otherItem.x,
      });
    }
  });
  if (allAlignEdges.length !== 0) {
    let alignTo = allAlignEdges[0];
    // 否则使用距离最小的吸附
    for (const align of allAlignEdges) {
      if (align.distance < alignTo.distance) {
        alignTo = align;
      }
    }
    snapX = alignTo.value;
  }

  return {
    ...currentItem,
    x: snapX,
  };
};

// 获取吸附位置
export const getSnapPosition = (item: Item, otherItems: Item[]): Item => {
  const currentItem = getAlignPosition(item, otherItems);
  const { x, y, width, height } = currentItem;
  let snapX = x;
  let snapY = y;
  const currEdges = {
    left: x,
    right: x + width,
    top: y,
    bottom: y + height,
  };
  const allSnapDistance: SnapItem[] = [];

  otherItems.forEach((otherItem) => {
    // 跳过当前item
    if (otherItem.id === currentItem.id) return;

    const otherItemEdges = {
      left: otherItem.x,
      right: otherItem.x + otherItem.width,
      top: otherItem.y,
      bottom: otherItem.y + otherItem.height,
    };

    // 水平区间是否有重叠（用于上下吸附）
    const horizontalOverlap = !(
      currEdges.right < otherItemEdges.left ||
      currEdges.left > otherItemEdges.right
    );
    // 垂直区间是否有重叠（用于左右吸附）
    const verticalOverlap = !(
      currEdges.bottom < otherItemEdges.top ||
      currEdges.top > otherItemEdges.bottom
    );

    if (verticalOverlap && horizontalOverlap) {
      // 当前和item有重叠的部分，那么选择任意距离最近的边吸附
      const dt = Math.abs(currEdges.top - otherItemEdges.top);
      const db = Math.abs(currEdges.bottom - otherItemEdges.bottom);
      const dl = Math.abs(currEdges.left - otherItemEdges.left);
      const dr = Math.abs(currEdges.right - otherItemEdges.right);
      if ([dt, db].some((dir) => dir < SNAP_THRESHOLD)) {
        snapY =
          dt <= db
            ? otherItem.y
            : otherItem.y + otherItem.height - currentItem.height;
      }
      if ([dl, dr].some((dir) => dir < SNAP_THRESHOLD)) {
        snapX =
          dl <= dr
            ? otherItem.x
            : otherItem.x + otherItem.width - currentItem.width;
      }
      return {
        ...currentItem,
        x: snapX,
        y: snapY,
      };
    }

    const l2r = Math.abs(currEdges.left - otherItemEdges.right);
    const r2l = Math.abs(currEdges.right - otherItemEdges.left);
    const t2b = Math.abs(currEdges.top - otherItemEdges.bottom);
    const b2t = Math.abs(currEdges.bottom - otherItemEdges.top);

    if (!verticalOverlap && !horizontalOverlap) return;

    if (verticalOverlap) {
      // curr在右，prev在左 (当前元素左边界与其他元素右边界对齐)
      if (l2r < SNAP_THRESHOLD) {
        allSnapDistance.push({
          distance: l2r,
          direction: "x",
          value: otherItemEdges.right,
        });
      }
      if (r2l < SNAP_THRESHOLD) {
        // curr在左，prev在右
        allSnapDistance.push({
          distance: r2l,
          direction: "x",
          value: otherItemEdges.left - currentItem.width,
        });
      }
    }
    if (horizontalOverlap) {
      // curr在上，prev在下
      if (b2t < SNAP_THRESHOLD) {
        allSnapDistance.push({
          distance: b2t,
          direction: "y",
          value: otherItemEdges.top - currentItem.height,
        });
      }
      // curr在下，prev在上
      if (t2b < SNAP_THRESHOLD) {
        allSnapDistance.push({
          distance: t2b,
          direction: "y",
          value: otherItemEdges.bottom,
        });
      }
    }
  });

  // 在所有吸附选项中选择最优的
  if (allSnapDistance.length !== 0) {
    let snapTo = allSnapDistance[0];
    // 否则使用距离最小的吸附
    for (const snap of allSnapDistance) {
      if (snap.distance < snapTo.distance) {
        snapTo = snap;
      }
    }

    if (snapTo.direction === "x") {
      snapX = snapTo.value;
    } else {
      snapY = snapTo.value;
    }
  }

  return {
    ...currentItem,
    x: snapX,
    y: snapY,
  };
};

// 检查元素是否完全在画布内（没有任何部分超出）
const isInCanvas = (rect: Required<Rect>, canvasRect: DOMRect): boolean => {
  return (
    rect.top >= canvasRect.top &&
    rect.right <= canvasRect.right &&
    rect.bottom <= canvasRect.bottom &&
    rect.left >= canvasRect.left
  );
};

export const setupTemplateDraggable = (props: TemplateInteraction) => {
  const { items, setItems, canvasRect, ghostRef } = props;

  // 处理模板拖拽开始
  const handleTemplateDragStart = (event: InteractEvent) => {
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
  const handleTemplateDragMove = (event: DragEvent) => {
    const ghost = ghostRef.current;
    const target = event.target;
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
  const handleTemplateDragEnd = (event: DragEvent) => {
    const ghost = ghostRef.current;

    if (ghost && canvasRect) {
      ghost.style.opacity = "1";
      const relativeX = event.rect.left - canvasRect.left;
      const relativeY = event.rect.top - canvasRect.top;

      if (isInCanvas(event.rect, canvasRect)) {
        const newItem = createComponent(relativeX, relativeY);
        const { x, y } = getSnapPosition(newItem, items);
        setItems((prev) => [...prev, { ...newItem, x, y }]);
      }
      ghost.classList.remove("ghost");
      ghostRef.current?.remove();
      ghostRef.current = null;
    }
  };
  interact(".draggable-template").draggable({
    inertia: true,
    listeners: {
      start: handleTemplateDragStart,
      move: handleTemplateDragMove,
      end: handleTemplateDragEnd,
    },
  });
};

export const setupItemDraggable = (props: ItemInteraction) => {
  const { item, items, setItems, canvasRect } = props;
  // 处理项目拖拽开始
  const handleItemDragStart = (event: DragEvent) => {
    const target = event.target;
    target.dataset.x = `${item.x}`;
    target.dataset.y = `${item.y}`;
    event.target.classList.add("selected");
  };

  // 处理项目拖拽移动
  const handleItemDragMove = (event: DragEvent) => {
    const target = event.target;
    let x = parseFloat(target.dataset.x || `${item.x}`);
    let y = parseFloat(target.dataset.y || `${item.y}`);

    x += event.dx;
    y += event.dy;
    event.target.style.transform = `translate(${x}px, ${y}px)`;

    target.dataset.x = `${x}`;
    target.dataset.y = `${y}`;
  };

  // 处理项目拖拽结束
  const handleItemDragEnd = (event: InteractEvent & DragEvent, item: Item) => {
    const originX = parseFloat(event.target.dataset.x!);
    const originY = parseFloat(event.target.dataset.y!);

    if (isInCanvas(event.rect, canvasRect!)) {
      const relativeX = event.rect.left - canvasRect!.left;
      const relativeY = event.rect.top - canvasRect!.top;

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
      event.target.style.transform = `translate(${originX}px, ${originY}px)`;
    }
    event.target.classList.remove("selected");
  };

  interact(`#${item.id}`).draggable({
    inertia: true,
    modifiers: [
      // 限制元素在 canvas 范围内
      interact.modifiers.restrictRect({
        restriction: "parent",
        endOnly: true,
      }),
    ],
    listeners: {
      start: (event) => handleItemDragStart(event),
      move: (event) => handleItemDragMove(event),
      end: (event) => handleItemDragEnd(event, item),
    },
  });
};

// 设置项目拖拽和缩放事件
export const setupItemResize = (props: Omit<ItemInteraction, "items">) => {
  const { item, setItems, canvasRect } = props;

  const handleItemResizeMove = (event: ResizeEvent) => {
    Object.assign(event.target.style, {
      width: `${event.rect.width}px`,
      height: `${event.rect.height}px`,
    });
  };

  const handleItemResizeEnd = (event: ResizeEvent) => {
    if (isInCanvas(event.rect, canvasRect!)) {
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

  interact(`#${item.id}`).resizable({
    edges: { top: false, left: false, bottom: true, right: true },
    invert: "none",

    listeners: {
      move: handleItemResizeMove,
      end: handleItemResizeEnd,
    },
  });
};
