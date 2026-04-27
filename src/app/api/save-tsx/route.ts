import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  try {
    const { code } = await req.json();

    if (!code) {
      return NextResponse.json({ error: "TSX code is required" }, { status: 400 });
    }

    const projectsDir = path.join(process.cwd(), "projects");
    try {
      await fs.access(projectsDir);
    } catch {
      await fs.mkdir(projectsDir, { recursive: true });
    }

    const safeName = "manual_video";
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `${safeName}_${timestamp}.tsx`;
    const filepath = path.join(projectsDir, filename);

    await fs.writeFile(filepath, code, "utf-8");

    return NextResponse.json({ success: true, filepath });
  } catch (error: any) {
    console.error("Save TSX error:", error);
    return NextResponse.json({ error: error.message || "Failed to save TSX code" }, { status: 500 });
  }
}
