export default function TaskItem({ task, onToggle, useGlass = false, glassContrast = "normal" }) {
  const isStrongGlass = glassContrast === "strong";
  const rowClass = useGlass
    ? isStrongGlass
      ? "flex items-start gap-2 rounded-md border border-white/90 bg-white/78 px-2 py-1.5 backdrop-blur-md"
      : "flex items-start gap-2 rounded-md border border-white/45 bg-white/24 px-2 py-1.5 backdrop-blur-md"
    : "flex items-start gap-2 rounded-md border border-gray-200 bg-white px-2 py-1.5";

  const textClass = task.completed
    ? useGlass
      ? isStrongGlass
        ? "text-gray-500 line-through"
        : "text-white/70 line-through"
      : "text-gray-400 line-through"
    : useGlass
      ? isStrongGlass
        ? "text-gray-900"
        : "text-white"
      : "text-gray-800";

  const checkboxClass = useGlass
    ? isStrongGlass
      ? "mt-0.5 h-5 w-5 cursor-pointer rounded border-gray-400 bg-white text-blue-600 focus:ring-1 focus:ring-blue-500"
      : "mt-0.5 h-5 w-5 cursor-pointer rounded border-white/70 bg-white text-blue-600 focus:ring-1 focus:ring-white"
    : "mt-0.5 h-5 w-5 cursor-pointer rounded border-gray-300 text-blue-600 focus:ring-1 focus:ring-blue-500";

  return (
    <li className={rowClass}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={onToggle}
        className={checkboxClass}
      />
      <span className={`break-words text-sm leading-snug ${textClass}`}>{task.text}</span>
    </li>
  );
}
