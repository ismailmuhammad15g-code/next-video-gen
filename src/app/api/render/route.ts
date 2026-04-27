import { NextResponse } from "next/server";
import { getTasks } from "@/lib/tasks";
import { runRender } from "@/lib/render";

export const maxDuration = 300; 

export async function POST(req: Request) {
  try {
    const { filepath } = await req.json();

    if (!filepath) {
      return NextResponse.json({ error: "Filepath is required" }, { status: 400 });
    }

    const taskId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    const tasks = getTasks();
    
    tasks.set(taskId, {
      id: taskId,
      status: 'running',
      progress: 0,
      message: 'Preparing project...',
      logs: [],
      videoUrl: null,
      error: null
    });

    runRender(taskId, filepath).catch(err => {
      console.error("Background render error:", err);
      const task = tasks.get(taskId);
      if (task) {
        task.status = 'error';
        task.error = err.message || "Unknown error during render";
      }
    });

    return NextResponse.json({ success: true, taskId });
  } catch (error: any) {
    console.error("Render API error:", error);
    return NextResponse.json({ error: error.message || "Failed to start render" }, { status: 500 });
  }
}
