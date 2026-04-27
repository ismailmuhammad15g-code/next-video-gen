import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  try {
    const { name } = await req.json(); // name is e.g. "myvideo.mp4"

    if (!name) {
      return NextResponse.json({ error: "Filename is required" }, { status: 400 });
    }

    const githubToken = process.env.GITHUB_TOKEN;
    const githubOwner = process.env.GITHUB_OWNER;
    const githubRepo = process.env.GITHUB_REPO;

    // 1. Delete from GitHub if configured
    if (githubToken && githubOwner && githubRepo) {
      const ghPath = `videos/${name}`;
      const ghUrl = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/${ghPath}`;

      // Get SHA first
      const getRes = await fetch(ghUrl, {
        headers: {
          "Authorization": `Bearer ${githubToken}`,
          "Accept": "application/vnd.github.v3+json"
        }
      });

      if (getRes.ok) {
        const fileData = await getRes.json();
        const sha = fileData.sha;

        // Delete request
        await fetch(ghUrl, {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${githubToken}`,
            "Content-Type": "application/json",
            "Accept": "application/vnd.github.v3+json"
          },
          body: JSON.stringify({
            message: `Delete video ${name}`,
            sha: sha
          })
        });
      }
    }

    // 2. Delete local render
    const rendersDir = path.join(process.cwd(), "public", "renders");
    const videoPath = path.join(rendersDir, name);
    try {
      await fs.unlink(videoPath);
    } catch (e) {
      console.log("Local video file not found or already deleted");
    }

    // 3. Delete local TSX project file (optional but cleaner)
    const baseName = name.replace(".mp4", "");
    const projectsDir = path.join(process.cwd(), "projects");
    const tsxPath = path.join(projectsDir, `${baseName}.tsx`);
    try {
      await fs.unlink(tsxPath);
      // Also delete entry file if exists
      await fs.unlink(path.join(projectsDir, `entry_${baseName}.tsx`));
    } catch (e) {
      console.log("Local TSX files not found or already deleted");
    }

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("Delete API error:", error);
    return NextResponse.json({ error: "Failed to delete video" }, { status: 500 });
  }
}
