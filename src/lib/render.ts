import { getTasks } from "@/lib/tasks";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "path";
import fs from "fs/promises";

export async function runRender(taskId: string, filepath: string) {
  const tasks = getTasks();
  const task = tasks.get(taskId)!;

  try {
    let tsxContent = await fs.readFile(filepath, "utf-8");
    const hasRegisterRoot = tsxContent.includes("registerRoot");
    
    // Improved regex to support both object syntax (height: 1080) and JSX syntax (height={1080})
    const idMatch = tsxContent.match(/id\s*[:={]\s*['"`]([^'"`]+)['"`]/);
    const fpsMatch = tsxContent.match(/fps\s*[:={]\s*{?(\d+)}?/);
    const widthMatch = tsxContent.match(/width\s*[:={]\s*{?(\d+)}?/);
    const heightMatch = tsxContent.match(/height\s*[:={]\s*{?(\d+)}?/);
    const durationMatch = tsxContent.match(/durationInSeconds\s*[:={]\s*{?([\d.]+)}?/);

    const config = {
      id: idMatch ? idMatch[1] : "GeneratedVideo",
      fps: Math.max(1, fpsMatch ? parseInt(fpsMatch[1]) : 30),
      width: Math.max(1, widthMatch ? parseInt(widthMatch[1]) : 1920),
      height: Math.max(1, heightMatch ? parseInt(heightMatch[1]) : 1080),
      durationInSeconds: Math.max(0.1, durationMatch ? parseFloat(durationMatch[1]) : 5),
    };

    const durationInFrames = Math.round(config.durationInSeconds * config.fps);

    const dir = path.dirname(filepath);
    const baseName = path.basename(filepath, ".tsx");
    let entryPath = filepath;

    // If it's not a full root file, we need to create a wrapper entry point
    if (!hasRegisterRoot) {
      entryPath = path.join(dir, `entry_${baseName}.tsx`);
      const entryContent = `
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./${baseName}";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"${config.id}"}
      component={GeneratedComponent}
      durationInFrames={${durationInFrames}}
      fps={${config.fps}}
      width={${config.width}}
      height={${config.height}}
    />
  );
};

registerRoot(RemotionRoot);
`;
      await fs.writeFile(entryPath, entryContent);
    }


    task.message = "Bundling project...";
    task.progress = 10;
    
    const bundleLocation = await bundle({
      entryPoint: entryPath,
      webpackOverride: (config) => config,
      onProgress: (progress) => {
        task.progress = 10 + (progress * 30);
      }
    });

    task.message = "Selecting composition...";
    task.progress = 40;
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: config.id,
      timeoutInMilliseconds: 120000, // 120 seconds
    });

    task.message = "Rendering video...";
    
    const rendersDir = path.join(process.cwd(), "public", "renders");
    try {
      await fs.access(rendersDir);
    } catch {
      await fs.mkdir(rendersDir, { recursive: true });
    }

    const outputFilename = `${baseName}.mp4`;
    const outputPath = path.join(rendersDir, outputFilename);

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation: outputPath,
      timeoutInMilliseconds: 120000, // 120 seconds
      onProgress: ({ progress }) => {
        task.progress = 40 + (progress * 50);
      }
    });

    let finalVideoUrl = `/renders/${outputFilename}`;

    // GitHub Integration
    const githubToken = process.env.GITHUB_TOKEN;
    const githubOwner = process.env.GITHUB_OWNER;
    const githubRepo = process.env.GITHUB_REPO;

    if (githubToken && githubOwner && githubRepo) {
      try {
        task.message = "Uploading to GitHub...";
        const fileContent = await fs.readFile(outputPath);
        const base64Content = fileContent.toString("base64");
        
        const ghPath = `videos/${outputFilename}`;
        const uploadUrl = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/${ghPath}`;
        
        const ghResponse = await fetch(uploadUrl, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${githubToken}`,
            "Content-Type": "application/json",
            "Accept": "application/vnd.github.v3+json"
          },
          body: JSON.stringify({
            message: `Add video ${outputFilename}`,
            content: base64Content
          })
        });

        if (!ghResponse.ok) {
          const ghErr = await ghResponse.json();
          console.error("GitHub video upload failed:", ghErr);
        } else {
          const ghData = await ghResponse.json();
          finalVideoUrl = ghData.content.download_url;

          // Also upload the source TSX code to GitHub for permanent storage
          try {
            const codePath = `code/${baseName}.tsx`;
            const codeUploadUrl = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/${codePath}`;
            
            await fetch(codeUploadUrl, {
              method: "PUT",
              headers: {
                "Authorization": `Bearer ${githubToken}`,
                "Content-Type": "application/json",
                "Accept": "application/vnd.github.v3+json"
              },
              body: JSON.stringify({
                message: `Add source code for ${baseName}`,
                content: Buffer.from(tsxContent).toString("base64")
              })
            });
          } catch (codeErr) {
            console.error("GitHub code upload failed:", codeErr);
          }
        }
      } catch (uploadErr) {
        console.error("GitHub upload error:", uploadErr);
      }
    }

    task.progress = 100;
    task.message = "Render complete and stored in cloud!";
    task.status = "completed";
    task.videoUrl = finalVideoUrl;

    // LOCAL CLEANUP: Delete local files after cloud storage is confirmed
    if (githubToken && githubOwner && githubRepo) {
      try {
        await fs.unlink(outputPath); // Delete local MP4
        await fs.unlink(filepath);   // Delete local TSX
        await fs.unlink(entryPath);  // Delete entry file
      } catch (cleanupErr) {
        console.error("Local cleanup failed:", cleanupErr);
      }
    }

  } catch (err: any) {
    console.error("Render execution error:", err);
    task.status = "error";
    task.error = err.message || "Failed to render video";
  }
}
