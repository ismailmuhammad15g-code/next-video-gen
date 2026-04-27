import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const githubToken = process.env.GITHUB_TOKEN;
    const githubOwner = process.env.GITHUB_OWNER;
    const githubRepo = process.env.GITHUB_REPO;

    let videos: { name: string; url: string; date: string }[] = [];

    // Fetch from GitHub if configured
    if (githubToken && githubOwner && githubRepo) {
      const ghUrl = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/videos`;
      const ghRes = await fetch(ghUrl, {
        headers: {
          "Authorization": `Bearer ${githubToken}`,
          "Accept": "application/vnd.github.v3+json"
        }
      });

      if (ghRes.ok) {
        const ghData = await ghRes.json();
        if (Array.isArray(ghData)) {
          videos = ghData
            .filter((item: any) => item.name.endsWith('.mp4'))
            .map((item: any) => ({
              name: item.name,
              url: item.download_url,
              date: new Date().toISOString(), // GitHub content API doesn't return created date easily, use current or omit
            }));
          
          return NextResponse.json({ success: true, source: "github", videos });
        }
      }
    }

    // Fallback to local 'public/renders' folder
    const rendersDir = path.join(process.cwd(), "public", "renders");
    try {
      const files = await fs.readdir(rendersDir);
      
      for (const file of files) {
        if (file.endsWith(".mp4")) {
          const stats = await fs.stat(path.join(rendersDir, file));
          videos.push({
            name: file,
            url: `/renders/${file}`,
            date: stats.birthtime.toISOString(),
          });
        }
      }

      // Sort newest first
      videos.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    } catch (err) {
      // If directory doesn't exist, just return empty array
      console.log("No local renders directory found or error reading it.");
    }

    return NextResponse.json({ success: true, source: "local", videos });

  } catch (error: any) {
    console.error("Gallery API error:", error);
    return NextResponse.json({ error: "Failed to fetch gallery" }, { status: 500 });
  }
}
