import { NextResponse } from "next/server";
import { getTasks } from "@/lib/tasks";

export async function GET(req: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const resolvedParams = await params;
  const tasks = getTasks();
  const task = tasks.get(resolvedParams.taskId);

  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  // To make it fully compatible with external clients, provide an absolute URL for the video
  // req.headers.get("host") handles localhost vs production domain
  const host = req.headers.get("host") || "localhost:3000";
  const protocol = req.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const baseUrl = `${protocol}://${host}`;

  return NextResponse.json({
    status: task.status,
    progress: task.progress,
    message: task.message,
    videoUrl: task.videoUrl ? `${baseUrl}${task.videoUrl}` : null,
    error: task.error
  });
}
