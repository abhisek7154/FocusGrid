"use client";

import { useEffect, useMemo, useState } from "react";
import Quadrant from "./Quadrant";

export default function MatrixWidget({
  quadrants,
  tasksByQuadrant,
  onAddTask,
  onToggleTask,
  onClearAllTasks,
  onClearQuadrantTasks,
  totalTasks,
  completedTasks,
  hasCustomBackground,
  highContrastGlass,
  anchorClass = "md:left-4 md:top-24"
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const widgetAnchorClass = anchorClass;

  // Allow quick keyboard close while the panel is open.
  useEffect(() => {
    if (!isExpanded) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") setIsExpanded(false);
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isExpanded]);

  const previewCount = useMemo(
    () => Object.values(tasksByQuadrant).reduce((sum, list) => sum + list.length, 0),
    [tasksByQuadrant]
  );

  const pendingCount = Math.max(totalTasks - completedTasks, 0);

  // Keep the matrix readable on both custom backgrounds and the default light canvas.
  const matrixGlassContrast = hasCustomBackground ? (highContrastGlass ? "strong" : "normal") : "strong";

  const compactCardClass = hasCustomBackground
    ? highContrastGlass
      ? `z-30 w-full rounded-xl border border-white/85 bg-white/78 p-3 text-left shadow-sm backdrop-blur-xl transition-[opacity,transform] duration-220 ease-out hover:scale-[1.01] md:fixed md:w-56 md:rounded-2xl md:shadow-md ${widgetAnchorClass}`
      : `z-30 w-full rounded-xl border border-white/50 bg-white/20 p-3 text-left shadow-sm backdrop-blur-xl transition-[opacity,transform] duration-220 ease-out hover:scale-[1.01] md:fixed md:w-56 md:rounded-2xl md:shadow-md ${widgetAnchorClass}`
    : `z-30 w-full rounded-xl border border-gray-200 bg-white/85 p-3 text-left shadow-sm backdrop-blur-xl transition-[opacity,transform] duration-220 ease-out hover:scale-[1.01] md:fixed md:w-56 md:rounded-2xl md:shadow-md ${widgetAnchorClass}`;

  const compactTitleClass =
    hasCustomBackground && !highContrastGlass ? "text-sm font-semibold text-white" : "text-sm font-semibold text-gray-900";

  const compactMetaClass =
    hasCustomBackground && !highContrastGlass ? "mt-1 text-xs text-white/90" : "mt-1 text-xs text-gray-600";

  const dotClass =
    hasCustomBackground && !highContrastGlass ? "h-1.5 w-1.5 rounded-full bg-white/90" : "h-1.5 w-1.5 rounded-full bg-gray-700";

  const panelClass = hasCustomBackground
    ? highContrastGlass
      ? "w-full max-w-full max-h-[82vh] overflow-y-auto rounded-xl border border-white/85 bg-white/72 p-3 shadow-sm backdrop-blur-xl md:w-[min(980px,calc(100vw-2rem))] md:rounded-2xl md:p-4 md:shadow-md"
      : "w-full max-w-full max-h-[82vh] overflow-y-auto rounded-xl border border-white/50 bg-white/18 p-3 shadow-sm backdrop-blur-xl md:w-[min(980px,calc(100vw-2rem))] md:rounded-2xl md:p-4 md:shadow-md"
    : "w-full max-w-full max-h-[82vh] overflow-y-auto rounded-xl border border-gray-200 bg-white/92 p-3 shadow-sm backdrop-blur-xl md:w-[min(980px,calc(100vw-2rem))] md:rounded-2xl md:p-4 md:shadow-md";

  const panelTitleClass =
    hasCustomBackground && !highContrastGlass ? "text-base font-semibold text-white" : "text-base font-semibold text-gray-900";

  const panelMetaClass =
    hasCustomBackground && !highContrastGlass ? "text-xs text-white/90" : "text-xs text-gray-600";

  const closeButtonClass =
    hasCustomBackground && !highContrastGlass
      ? "h-10 rounded-xl border border-white/60 bg-white/25 px-3 py-1 text-sm font-medium text-white transition hover:bg-white/35"
      : "h-10 rounded-xl border border-gray-300 bg-white/90 px-3 py-1 text-sm font-medium text-gray-700 transition hover:bg-white";

  const clearButtonClass =
    hasCustomBackground && !highContrastGlass
      ? "h-10 rounded-xl border border-rose-300/70 bg-rose-500/40 px-3 py-1 text-sm font-semibold text-white transition hover:bg-rose-500/55"
      : "h-10 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1 text-sm font-semibold text-rose-700 transition hover:bg-rose-100";

  return (
    <>
      {/* Compact floating trigger in the top-left corner. */}
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className={`${compactCardClass} ${
          isExpanded ? "pointer-events-none opacity-0 scale-95" : "opacity-100 scale-100"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className={compactTitleClass}>Eisenhower Matrix</p>
          <span className={compactMetaClass}>{previewCount}</span>
        </div>

        <p className={compactMetaClass}>
          {completedTasks} done | {pendingCount} pending
        </p>

        <div className="mt-2 flex items-center gap-1.5">
          <span className={dotClass} />
          <span className={dotClass} />
          <span className={dotClass} />
          <span className={dotClass} />
        </div>
      </button>

      {/* Expanded panel overlays the page and closes on outside click. */}
      <div
        onClick={() => setIsExpanded(false)}
        className={`fixed inset-0 z-40 transition-opacity duration-220 ease-out ${
          isExpanded ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="absolute inset-0 bg-black/15 backdrop-blur-[1px]" />

        <section
          onClick={(event) => event.stopPropagation()}
          className={`absolute left-3 right-3 top-[8.5rem] origin-top transition-[transform,opacity] duration-220 ease-out will-change-transform md:right-auto md:origin-top-left ${widgetAnchorClass} ${
            isExpanded
              ? "translate-y-0 scale-100 opacity-100"
              : "-translate-y-2 scale-[0.98] opacity-0 md:scale-95"
          } ${panelClass}`}
        >
          <header className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className={panelTitleClass}>Eisenhower Matrix</h2>
              <p className={panelMetaClass}>
                {completedTasks} completed out of {totalTasks} tasks
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button type="button" onClick={onClearAllTasks} className={clearButtonClass}>
                Clear All
              </button>
              <button type="button" onClick={() => setIsExpanded(false)} className={closeButtonClass}>
                Close
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-6">
            {quadrants.map((quadrant) => (
              <Quadrant
                key={quadrant.id}
                title={quadrant.title}
                subtitle={quadrant.subtitle}
                accentClass={quadrant.accentClass}
                surfaceClass={quadrant.surfaceClass}
                dotClass={quadrant.dotClass}
                subtitleClass={quadrant.subtitleClass}
                buttonClass={quadrant.buttonClass}
                tasks={tasksByQuadrant[quadrant.id]}
                onAddTask={(taskText) => onAddTask(quadrant.id, taskText)}
                onToggleTask={(taskId) => onToggleTask(quadrant.id, taskId)}
                onDeleteAllTasks={() => onClearQuadrantTasks(quadrant.id)}
                useGlass
                glassContrast={matrixGlassContrast}
              />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
