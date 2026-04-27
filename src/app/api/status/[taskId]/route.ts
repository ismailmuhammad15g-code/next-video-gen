import { NextResponse } from "next/server";
import { getTasks } from "@/lib/tasks";

export async function GET(req: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const resolvedParams = await params;
  const tasks = getTasks();
  const task = tasks.get(resolvedParams.taskId);

  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json({
    status: task.status,
    progress: task.progress,
    message: task.message,
    videoUrl: task.videoUrl,
    error: task.error
  });
}
