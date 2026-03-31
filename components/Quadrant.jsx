import TaskInput from "./TaskInput";
import TaskItem from "./TaskItem";

export default function Quadrant({
  title,
  subtitle,
  accentClass,
  surfaceClass,
  dotClass,
  subtitleClass,
  buttonClass,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteAllTasks,
  useGlass = false,
  glassContrast = "normal"
}) {
  const isStrongGlass = glassContrast === "strong";
  const cardClass = useGlass
    ? isStrongGlass
      ? `relative w-full min-h-[180px] rounded-xl border border-white/85 border-l-4 ${accentClass} bg-white/72 p-3 shadow-sm backdrop-blur-md md:min-h-[250px] md:p-4 md:shadow-md`
      : `relative w-full min-h-[180px] rounded-xl border border-white/45 border-l-4 ${accentClass} bg-white/24 p-3 shadow-sm backdrop-blur-md md:min-h-[250px] md:p-4 md:shadow-md`
    : `relative w-full min-h-[180px] rounded-xl border border-gray-200 border-l-4 ${accentClass} ${surfaceClass} p-3 shadow-sm md:min-h-[250px] md:p-4 md:shadow-md`;

  const titleTextClass = useGlass
    ? isStrongGlass
      ? "text-gray-900"
      : "text-white"
    : "text-gray-900";
  const subtitleTextClass = useGlass
    ? isStrongGlass
      ? "text-gray-700"
      : "text-white/90"
    : subtitleClass;
  const placeholderClass = useGlass
    ? isStrongGlass
      ? "rounded-md border border-dashed border-white/90 px-2 py-2 text-center text-xs text-gray-700"
      : "rounded-md border border-dashed border-white/55 px-2 py-2 text-center text-xs text-white"
    : "rounded-md border border-dashed border-gray-300 px-2 py-2 text-center text-xs text-gray-500";

  const handleDeleteAllTasks = () => {
    if (typeof onDeleteAllTasks !== "function") return;
    if (window.confirm("Delete all tasks in this quadrant?")) {
      onDeleteAllTasks();
    }
  };

  return (
    <article className={cardClass}>
      <button
        type="button"
        onClick={handleDeleteAllTasks}
        className="absolute right-2 top-2 h-10 rounded-md bg-red-500 px-2 py-1 text-xs text-white transition hover:bg-red-600 active:scale-95 md:text-sm"
      >
        Delete All
      </button>

      {/* Colorful but simple quadrant heading block. */}
      <header className="mb-2 pr-24">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
          <h2 className={`text-sm font-semibold ${titleTextClass}`}>{title}</h2>
        </div>
        <p className={`text-xs uppercase tracking-wide ${subtitleTextClass}`}>{subtitle}</p>
      </header>

      <TaskInput
        onAddTask={onAddTask}
        useGlass={useGlass}
        glassContrast={glassContrast}
        buttonClass={buttonClass}
      />

      <div className="max-h-[40vh] overflow-y-auto pr-1">
        {tasks.length === 0 ? (
          <p className={placeholderClass}>No tasks yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={() => onToggleTask(task.id)}
                useGlass={useGlass}
                glassContrast={glassContrast}
              />
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
