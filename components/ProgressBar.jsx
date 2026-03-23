export default function ProgressBar({
  completedTasks,
  totalTasks,
  completionPercent,
  useGlass = false,
  glassContrast = "normal"
}) {
  const isStrongGlass = glassContrast === "strong";
  const cardClass = useGlass
    ? isStrongGlass
      ? "rounded-2xl border border-white/55 bg-white/52 px-4 py-3 shadow-[0_8px_26px_rgba(15,23,42,0.18)] backdrop-blur-xl"
      : "rounded-2xl border border-white/30 bg-white/[0.14] px-4 py-3 shadow-[0_8px_26px_rgba(2,8,25,0.22)] backdrop-blur-xl"
    : "rounded-2xl border border-gray-200/90 bg-white/95 px-4 py-3 shadow-sm";

  const titleClass = useGlass
    ? isStrongGlass
      ? "text-sm font-semibold text-gray-900"
      : "text-sm font-semibold text-white"
    : "text-sm font-semibold text-gray-900";
  const textClass = useGlass
    ? isStrongGlass
      ? "mt-1 text-xs text-gray-700"
      : "mt-1 text-xs text-white/90"
    : "mt-1 text-xs text-gray-600";
  const trackClass = useGlass
    ? isStrongGlass
      ? "mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/42"
      : "mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/24"
    : "mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200";
  const fillClass = useGlass
    ? "h-full rounded-full bg-gradient-to-r from-sky-200/95 via-cyan-200/95 to-emerald-200/95 transition-[width] duration-500 ease-out"
    : "h-full rounded-full bg-blue-600 transition-[width] duration-500 ease-out";

  return (
    <section className={cardClass}>
      <h2 className={titleClass}>Task Progress</h2>
      <p className={textClass}>
        {completedTasks} / {totalTasks} tasks completed ({completionPercent}%)
      </p>

      <div className={trackClass}>
        <div style={{ width: `${completionPercent}%` }} className={fillClass} />
      </div>
    </section>
  );
}
