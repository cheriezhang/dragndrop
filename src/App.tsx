import interact from "interactjs";
import { useEffect, useRef, useState } from "react";
import "./App.css";

type Item = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type AlignItem = {
  distance: number;
  value: number;
};

type SnapItem = AlignItem & {
  direction: "x" | "y";
};

const SNAP_THRESHOLD = 50; // 吸附阈值（像素）
const COLORS = [
  "#5470C6",
  "#91CC75",
  "#FAC858",
  "#EE6666",
  "#73C0DE",
  "#3BA272",
  "#FC8452",
];

function App() {
  const [items, setItems] = useState<Item[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const templateRef = useRef<HTMLDivElement>(null);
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
  const getAlignPosition = (currentItem: Item, otherItems: Item[]): Item => {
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
  const getSnapPosition = (item: Item, otherItems: Item[]): Item => {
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

  useEffect(() => {
    if (!templateRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const canvasRect = canvas.getBoundingClientRect();

    const position = { x: 0, y: 0 };
    interact(".draggable-template").draggable({
      inertia: true,
      listeners: {
        start(event) {
          position.x = 0;
          position.y = 0;
          const ghost = event.target.cloneNode(true) as HTMLElement;
          ghost.style.opacity = "0.5";
          ghost.style.zIndex = "9999";
          ghost.style.position = "absolute";
          ghost.style.pointerEvents = "none";
          ghost.style.transform = `translate(${position.x}px, ${position.y}px)`;
          // 确保ghost元素在template容器内但具有最高z-index
          const template = document.getElementById("template")!;
          template.style.position = "relative";
          template.appendChild(ghost);
          event.interaction.data = { ghost }; // interaction保存自定义数据
        },
        move(event) {
          const ghost = event.interaction.data?.ghost;
          if (ghost) {
            position.x += event.dx;
            position.y += event.dy;
            ghost.style.zIndex = "1000";
            ghost.style.transform = `translate(${position.x}px, ${position.y}px)`;
          }
        },
        end(event) {
          const ghost = event.interaction.data?.ghost;
          if (ghost && canvas) {
            ghost.style.opacity = "1";
            const relativeX = event.rect.left - canvasRect.left;
            const relativeY = event.rect.top - canvasRect.top;
            // 确保组件在画布边界内才能放置
            // TODO add scrollTop
            if (
              event.rect.top > canvasRect.top &&
              event.rect.right < canvasRect.right &&
              event.rect.bottom < canvasRect.bottom &&
              event.rect.left > canvasRect.left
            ) {
              const newItem = createComponent(relativeX, relativeY);
              const { x, y } = getSnapPosition(newItem, items);

              setItems((prev) => [...prev, { ...newItem, x, y }]);
            }
            document.getElementById("template")!.removeChild(ghost);
          }
        },
      },
    });
    interact(".canvas").dropzone({
      accept: ".draggable-item",
      overlap: 1,
    });

    items.forEach((item) => {
      // 获取当前位置
      let position = { x: item.x, y: item.y };

      interact(`#${item.id}`)
        .draggable({
          inertia: true,
          listeners: {
            start(event) {
              position = { x: item.x, y: item.y };
              event.target.classList.add("selected");
            },
            move(event) {
              // 暂时放到新位置
              position.x += event.dx;
              position.y += event.dy;
              event.target.style.transform = `translate(${position.x}px, ${position.y}px)`;
            },
            end(event) {
              // 如果还在画布上
              if (
                event.rect.top > canvasRect.top &&
                event.rect.right < canvasRect.right &&
                event.rect.bottom < canvasRect.bottom &&
                event.rect.left > canvasRect.left
              ) {
                const relativeX = event.rect.left - canvasRect.left;
                const relativeY = event.rect.top - canvasRect.top;

                const { x, y } = getSnapPosition(
                  { ...item, x: relativeX, y: relativeY },
                  items
                );
                // 更新items状态
                setItems((prev) =>
                  prev.map((i) => (i.id === item.id ? { ...i, x, y } : i))
                );
              } else {
                // 放置回原位置
                event.target.style.transform = `translate(${item.x}px, ${item.y}px)`;
              }
              event.target.classList.remove("selected");
            },
          },
        })
        .resizable({
          edges: {
            top: true,
            left: true,
            bottom: true,
            right: true,
          },
          invert: "none",
          listeners: {
            move: function (event) {
              let { x, y } = item;

              x = (x || 0) + event.deltaRect.left;
              y = (y || 0) + event.deltaRect.top;
              // 如果还在画布上
              if (
                event.rect.top > canvasRect.top &&
                event.rect.right < canvasRect.right &&
                event.rect.bottom < canvasRect.bottom &&
                event.rect.left > canvasRect.left
              ) {
                Object.assign(event.target.style, {
                  width: `${event.rect.width}px`,
                  height: `${event.rect.height}px`,
                  transform: `translate(${x}px, ${y}px)`,
                });
                Object.assign(event.target.dataset, { x, y });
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
              }
            },
          },
        });
    });

    return () => {
      interact(".draggable-template").unset();
      interact(".canvas").unset();
    };
  }, [items]);

  return (
    <>
      <div className="wrapper">
        <div id="shapes" className="shapes">
          <h3>Templates</h3>
          <div
            ref={templateRef}
            id="template"
            className="draggable-template rect"
          />
        </div>
        <div ref={canvasRef} id="canvas" className="canvas">
          <h3>Drag & Drop Here</h3>
          {items.map((item, idx) => (
            <div
              key={item.id}
              id={item.id}
              className={`draggable-item rect`}
              style={{
                transform: `translate(${item.x}px, ${item.y}px)`,
                width: `${item.width}px`,
                height: `${item.height}px`,
                backgroundColor: COLORS[idx % COLORS.length],
                zIndex: `${100 + idx}`,
              }}
              data-x={item.x}
              data-y={item.y}
            >
              {idx}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default App;
