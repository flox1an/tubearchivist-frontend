import { Fragment, useEffect, useRef, useState } from 'react';
import { ListChecks, LoaderCircle, Square } from 'lucide-react';
import stopTaskByName from '../api/actions/stopTaskByName';
import { useTaskStore } from '../stores/TaskStore';

const TaskMenu = () => {
  const tasks = useTaskStore(state => state.tasks);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !ref.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div className="task-menu" ref={ref}>
      <button
        className="icon-btn"
        title="Tasks"
        aria-label={tasks.length ? `Tasks, ${tasks.length} running` : 'Tasks'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {tasks.length ? <LoaderCircle className="task-spin" size={20} /> : <ListChecks size={20} />}
        {tasks.length > 0 && <span className="task-badge">{tasks.length}</span>}
      </button>
      {open && (
        <div className="task-popover" role="dialog" aria-label="Running tasks">
          {tasks.length === 0 && <p className="task-empty">No running tasks.</p>}
          {tasks.map(task => (
            <div className="task-item" key={task.id}>
              <div>
                <strong>{task.title}</strong>
                <p>
                  {Array.isArray(task.messages)
                    ? task.messages.map(message => (
                        <Fragment key={message}>
                          {message}
                          <br />
                        </Fragment>
                      ))
                    : task.messages}
                </p>
              </div>
              {task.api_stop && task.command !== 'STOP' && (
                <button
                  className="icon-btn"
                  aria-label="Stop task"
                  title="Stop task"
                  onClick={() => stopTaskByName(task.id)}
                >
                  <Square size={16} />
                </button>
              )}
              <div className="task-progress" style={{ width: `${task.progress * 100 || 0}%` }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TaskMenu;
