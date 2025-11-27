import React, { memo, useCallback } from "react";
import { COLORS } from "./constants";
import type { Item } from "./types";

interface DraggableItemProps {
  item: Item;
  index: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const ShapeItem: React.FC<DraggableItemProps> = memo(
  ({ item, index, isSelected, onSelect }) => {
    const handleClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onSelect(item.id);
      },
      [item.id, onSelect]
    );

    return (
      <div
        id={item.id}
        className={`draggable-item rect ${isSelected ? "selected" : ""}`}
        onClick={handleClick}
        style={{
          transform: `translate(${item.x}px, ${item.y}px)`,
          width: `${item.width}px`,
          height: `${item.height}px`,
          backgroundColor: COLORS[index % COLORS.length],
          zIndex: `${100 + index}`,
        }}
        data-x={item.x}
        data-y={item.y}
      >
        {index}
      </div>
    );
  }
);

export default ShapeItem;
