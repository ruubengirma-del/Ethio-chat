import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Position {
  x: number;
  y: number;
}

interface DraggableFloatingPiPProps {
  storageKey: string;
  children: React.ReactNode;
  className?: string;
  /** Default bottom offset in px before user drags (used when no saved position exists). */
  defaultBottom?: number;
  /** Default right offset in px before user drags (used when no saved position exists). */
  defaultRight?: number;
  /** Minimum margin from viewport edges in px. */
  edgePadding?: number;
  /** Fixed z-index Tailwind class (e.g. 'z-[85]'). */
  zIndexClassName?: string;
}

const DRAG_THRESHOLD_PX = 6;

function readSavedPosition(storageKey: string): Position | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Position>;
    if (
      typeof parsed?.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed?.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // Ignore storage read errors (private mode, quota, etc.)
  }
  return null;
}

function writeSavedPosition(storageKey: string, pos: Position): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ x: Math.round(pos.x), y: Math.round(pos.y) }));
  } catch {
    // Ignore storage write errors
  }
}

export const DraggableFloatingPiP: React.FC<DraggableFloatingPiPProps> = ({
  storageKey,
  children,
  className = '',
  defaultBottom = 80,
  defaultRight = 12,
  edgePadding = 8,
  zIndexClassName = 'z-[85]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const clampPosition = useCallback(
    (pos: Position): Position => {
      const el = containerRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = el?.offsetWidth || 160;
      const height = el?.offsetHeight || 72;

      const minX = edgePadding;
      const maxX = Math.max(edgePadding, vw - width - edgePadding);
      const minY = edgePadding;
      const maxY = Math.max(edgePadding, vh - height - edgePadding);

      return {
        x: Math.min(Math.max(pos.x, minX), maxX),
        y: Math.min(Math.max(pos.y, minY), maxY),
      };
    },
    [edgePadding]
  );

  const computeDefaultPosition = useCallback((): Position => {
    const el = containerRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = el?.offsetWidth || 160;
    const height = el?.offsetHeight || 72;
    return clampPosition({
      x: vw - width - defaultRight,
      y: vh - height - defaultBottom,
    });
  }, [clampPosition, defaultBottom, defaultRight]);

  // Restore saved position (or default bottom-right) and keep clamped inside viewport
  useLayoutEffect(() => {
    const saved = readSavedPosition(storageKey);
    setPosition(saved ? clampPosition(saved) : computeDefaultPosition());
  }, [storageKey, clampPosition, computeDefaultPosition]);

  // Re-clamp on window resize, orientation change, or content size change
  useEffect(() => {
    const reclamp = () => {
      setPosition((prev) => (prev ? clampPosition(prev) : computeDefaultPosition()));
    };

    window.addEventListener('resize', reclamp);
    window.addEventListener('orientationchange', reclamp);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      observer = new ResizeObserver(reclamp);
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', reclamp);
      window.removeEventListener('orientationchange', reclamp);
      observer?.disconnect();
    };
  }, [clampPosition, computeDefaultPosition]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    // Let explicit action controls (Mute, Speaker, Hangup, PiP, etc.) handle their own taps
    if (target?.closest('[data-no-drag="true"], input, textarea, select, a')) {
      return;
    }

    const rect = containerRef.current?.getBoundingClientRect();
    const originX = position?.x ?? rect?.left ?? 0;
    const originY = position?.y ?? rect?.top ?? 0;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX,
      originY,
      moved: false,
    };
    suppressClickRef.current = false;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
      return;
    }

    if (!drag.moved) {
      drag.moved = true;
      setIsDragging(true);
    }

    const next = clampPosition({
      x: drag.originX + dx,
      y: drag.originY + dy,
    });
    setPosition(next);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const wasMoved = drag.moved;
    drag.active = false;
    drag.pointerId = -1;
    drag.moved = false;
    setIsDragging(false);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (wasMoved) {
      suppressClickRef.current = true;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const finalPos = clampPosition({
        x: drag.originX + dx,
        y: drag.originY + dy,
      });
      setPosition(finalPos);
      writeSavedPosition(storageKey, finalPos);
      // Clear click suppression right after the trailing click event fires
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const style: React.CSSProperties = position
    ? {
        left: `${position.x}px`,
        top: `${position.y}px`,
        touchAction: 'none',
      }
    : {
        right: `${defaultRight}px`,
        bottom: `${defaultBottom}px`,
        touchAction: 'none',
      };

  return (
    <div
      ref={containerRef}
      style={style}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClickCapture={handleClickCapture}
      className={`fixed ${zIndexClassName} select-none touch-none ${
        isDragging ? 'cursor-grabbing scale-[1.03] opacity-95' : 'cursor-grab'
      } transition-transform duration-100 ${className}`}
    >
      {children}
    </div>
  );
};
