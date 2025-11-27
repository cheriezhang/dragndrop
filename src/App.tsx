import interact from "interactjs";
import { useEffect, useRef, useState } from "react";
import "./App.css";
import { COLORS } from "./constants";
import type { Item } from "./types";
import {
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

  // Handle click outside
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

  useEffect(() => {
    if (!templateRef.current || !canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();

    setupTemplateDraggable({
      items,
      setItems,
      ghostRef,
      canvasRect,
    });

    interact(".canvas").dropzone({
      accept: ".draggable-item",
      overlap: 1,
    });

    items.forEach((item) => {
      setupItemDraggable({ item, items, setItems, canvasRect });
      setupItemResize({ item, setItems, canvasRect });
    });

    return () => {
      interact(".draggable-template").unset();
      interact(".canvas").unset();
      items.forEach((item) => {
        interact(`#${item.id}`).unset();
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
          <div
            key={item.id}
            id={item.id}
            className={`draggable-item rect ${
              selectedId === item.id ? "selected" : ""
            }`}
            onClick={() => setSelectedId(item.id)}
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
  );
}

export default App;
