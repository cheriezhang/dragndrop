import interact from "interactjs";
import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import ShapeItem from "./ShapeItem";
import type { Item } from "./types";
import {
  cleanupItemDraggable,
  cleanupItemResize,
  cleanupTemplateDraggable,
  setupItemDraggable,
  setupItemResize,
  setupTemplateDraggable,
} from "./utils";

function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const canvasRef = useRef<HTMLDivElement>(null);
  const templateRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const canvasRectRef = useRef<DOMRect | null>(null);

  // 使用 useCallback 缓存事件处理函数
  const handleSelectItem = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  // click outside
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      // 如果点击的不是 item，取消选中
      const target = event.target as HTMLElement;
      const isItem = target.closest(".draggable-item");

      if (!isItem) {
        setSelectedId("");
      }
    };
    document.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  // 缓存画布矩形，避免重复查询 DOM
  useEffect(() => {
    const updateCanvasRect = () => {
      if (canvasRef.current) {
        canvasRectRef.current = canvasRef.current.getBoundingClientRect();
      }
    };

    updateCanvasRect();
    window.addEventListener("resize", updateCanvasRect);

    return () => {
      window.removeEventListener("resize", updateCanvasRect);
    };
  }, []);

  useEffect(() => {
    if (!templateRef.current || !canvasRef.current) return;
    const canvasRect =
      canvasRectRef.current || canvasRef.current.getBoundingClientRect();

    // 设置模板拖拽（只需要设置一次）
    setupTemplateDraggable({
      items,
      setItems,
      ghostRef,
      canvasRect,
    });

    // 设置画布为放置区域
    interact(".canvas").dropzone({
      accept: ".draggable-item",
      overlap: 1,
    });

    items.forEach((item) => {
      setupItemDraggable({ item, items, setItems, canvasRect });
      setupItemResize({ item, items, setItems, canvasRect });
    });

    return () => {
      cleanupTemplateDraggable();
      interact(".canvas").unset();
      items.forEach((item) => {
        cleanupItemDraggable(item.id);
        cleanupItemResize(item.id);
      });
    };
  }, [items]);

  return (
    <div className="wrapper">
      <div id="shapes" className="shapes">
        <h3>Templates</h3>
        <div
          ref={templateRef}
          id="template"
          className="draggable-template rect"
          data-x={0}
          data-y={0}
        />
      </div>
      <div ref={canvasRef} id="canvas" className="canvas">
        <h3>Drag & Drop Here</h3>
        {items.map((item, idx) => (
          <ShapeItem
            key={item.id}
            item={item}
            index={idx}
            isSelected={selectedId === item.id}
            onSelect={handleSelectItem}
          />
        ))}
      </div>
    </div>
  );
}

export default App;
