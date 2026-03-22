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
      ? "rounded-lg border border-white/85 bg-white/74 p-4 shadow-sm backdrop-blur-md"
      : "rounded-lg border border-white/45 bg-white/24 p-4 shadow-sm backdrop-blur-md"
    : "rounded-lg border border-gray-200 bg-white p-4 shadow-sm";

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
      ? "mt-3 h-2 w-full overflow-hidden rounded-full bg-white/65"
      : "mt-3 h-2 w-full overflow-hidden rounded-full bg-white/35"
    : "mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-200";
  const fillClass = useGlass
    ? "h-full rounded-full bg-gradient-to-r from-sky-200 via-cyan-200 to-emerald-200 transition-all duration-300"
    : "h-full rounded-full bg-blue-600 transition-all duration-300";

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
