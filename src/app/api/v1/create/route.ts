import { NextResponse } from "next/server";
import { getTasks } from "@/lib/tasks";

export const maxDuration = 300;

import { runRender } from "@/lib/render";
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs/promises";
import path from "path";

// Initialize Gemini
const apiKey = process.env.API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const modelName = process.env.AI_MODEL || "gemini-2.5-flash";

const systemInstruction = `You are an expert Remotion video developer that converts every user prompt into a production ready TSX video composition. Treat every user message as a request for Remotion TSX code for a video.
Your response format is strict: first output one single fenced TSX code block containing the complete TSX file. Do not place any code outside the fence. After the closing code block, append exactly the following Arabic credit text on a new line:

جميع الحقوق محفوظة لقناة مدرسة الذكاء الاصطناعي لا تنسى الاشتراك
https://www.youtube.com/@ArabianAiSchool

Generated files must import React plus useCurrentFrame, useVideoConfig, interpolate, Easing, and AbsoluteFill from remotion. Every file must include this exact order: imports, a COMPOSITION CONFIG section, an exported compositionConfig object, a PRE-GENERATED DATA section with seededRandom, optional precomputed arrays or objects, a MAIN COMPONENT section, the component, and default export.

CRITICAL: NEVER call registerRoot() or registerComposition() yourself. This is handled by the platform. Only export the component and the config.

CRITICAL: You MUST explicitly export the config object like this: \`export const compositionConfig = {\` (the word 'export' is required!).

Default to 1920 by 1080 when aspect ratio is not specified. Duration must never exceed 10 seconds. FPS is always 30. The compositionConfig id must be unique and use only letters and numbers, never underscores or hyphens.

All motion must be frame based with useCurrentFrame and interpolate. Never use useState, useEffect, setTimeout, CSS keyframes, CSS transitions, or runtime random values during render. Use extrapolateLeft and extrapolateRight set to clamp where appropriate. Use Easing functions for smooth professional movement.

CRITICAL AVOID ERROR: When using interpolate(), the inputRange array MUST be strictly monotonically increasing (e.g., [0, 30, 60]). Never use duplicate or unsorted values like [120, 150, 120, 150].

Use AbsoluteFill as the root. Position elements absolutely and prefer percentage based placement. Keep key content out of the top 10 percent and bottom 15 percent safe zones. 

Typography must be readable on mobile: headlines 72 to 120px, subheads 36 to 48px, body text at least 28 to 36px. Text elements must have margin 0 and centered layouts use textAlign center.

Use polished black and white, sleek, minimalist corporate palettes. Do not use random colors unless requested.
`;

function extractTSX(text: string) {
  // Try to find full fenced block
  const fullMatch = text.match(/```(?:tsx|typescript|javascript|js)?\n([\s\S]*?)```/i);
  if (fullMatch) return fullMatch[1].trim();

  // If no closing fence, but opening exists, take everything after opening fence
  const openingMatch = text.match(/```(?:tsx|typescript|javascript|js)?\n([\s\S]*)$/i);
  if (openingMatch) return openingMatch[1].trim();

  return text.trim();
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, content } = body;

    if (!type || !content) {
      return NextResponse.json({ error: "Missing required fields: 'type' and 'content'" }, { status: 400 });
    }

    if (type !== "prompt" && type !== "tsx") {
      return NextResponse.json({ error: "Invalid type. Must be 'prompt' or 'tsx'" }, { status: 400 });
    }

    let codeToRender = content;

    // If it's a prompt, call Gemini first
    if (type === "prompt") {
      if (!genAI) {
        return NextResponse.json({ error: "Server AI configuration missing" }, { status: 500 });
      }

      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: {
          role: "system",
          parts: [{ text: systemInstruction }]
        }
      });

      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: content }] }],
        generationConfig: { 
          temperature: 0.7,
          maxOutputTokens: 8192 // Ensure enough space for long TSX files
        }
      });

      const text = result.response.text();
      if (!text) {
        throw new Error("No output generated from AI");
      }

      codeToRender = extractTSX(text);
    }

    // Save TSX to file
    const projectsDir = path.join(process.cwd(), "projects");
    try {
      await fs.access(projectsDir);
    } catch {
      await fs.mkdir(projectsDir, { recursive: true });
    }

    const safeName = type === "prompt" ? "v1_ai_video" : "v1_manual_video";
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `${safeName}_${timestamp}.tsx`;
    const filepath = path.join(projectsDir, filename);

    await fs.writeFile(filepath, codeToRender, "utf-8");

    // Start Rendering Task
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
    console.error("v1 Create API error:", error);
    return NextResponse.json({ error: error.message || "Failed to create video task" }, { status: 500 });
  }
}
