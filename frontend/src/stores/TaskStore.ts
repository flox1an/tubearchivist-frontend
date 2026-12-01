import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import loadNotifications, { NotificationResponseType } from '../api/loader/loadNotifications';

type TaskState = { tasks: NotificationResponseType; tick: number };

export const useTaskStore = create<TaskState>(() => ({ tasks: [], tick: 0 }));

const ids = (tasks: NotificationResponseType) => tasks.map(task => task.id).join();

// Fetches the running tasks now. `tick` advances only when a task starts or finishes.
export const pollTasks = async () => {
  const { data } = await loadNotifications();
  if (!data) return;
  const { tasks, tick } = useTaskStore.getState();
  useTaskStore.setState({ tasks: data, tick: ids(data) === ids(tasks) ? tick : tick + 1 });
};

// Mount once, in the app shell.
export const useTaskPolling = () => {
  useEffect(() => {
    const poll = () => {
      if (!document.hidden) pollTasks();
    };
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, []);
};

// Runs `callback` when a task starts or finishes (not on mount).
export const useOnTasksTick = (callback: () => void) => {
  const tick = useTaskStore(state => state.tick);
  const seen = useRef(tick);
  useEffect(() => {
    if (seen.current === tick) return;
    seen.current = tick;
    callback();
  });
};

export const useTaskRunning = (group: string) =>
  useTaskStore(state => state.tasks.some(task => task.group === group));
