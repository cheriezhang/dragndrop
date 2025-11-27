import { SNAP_THRESHOLD } from "../constants";
import type { AlignItem, Item, SnapItem } from "../types";

// 获取对齐位置，只需要调整x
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
    // 使用距离最小的吸附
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
      // 当前和item有重叠的部分，选择任意距离最近的边吸附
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
    // 使用距离最小的吸附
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
