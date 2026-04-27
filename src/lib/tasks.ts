export type RenderTask = {
  id: string;
  status: 'running' | 'completed' | 'error';
  progress: number;
  message: string;
  logs: string[];
  videoUrl: string | null;
  error: string | null;
};

declare global {
  var renderTasks: Map<string, RenderTask>;
}

export const getTasks = () => {
  if (!global.renderTasks) {
    global.renderTasks = new Map<string, RenderTask>();
  }
  return global.renderTasks;
};
