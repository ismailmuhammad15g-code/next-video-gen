import React from 'react';

export default function Docs() {
  return (
    <main className="container flex flex-col items-center" style={{ minHeight: "100vh", padding: "4rem 2rem" }}>
      <div className="w-full" style={{ maxWidth: "800px" }}>
        
        <header className="text-left" style={{ marginBottom: "3rem" }}>
          <h1>Developer API</h1>
          <p style={{ fontSize: "1.125rem", color: "var(--gray-300)" }}>
            Easily integrate our Video Generator into your own applications.
          </p>
        </header>

        <section style={{ marginBottom: "3rem" }}>
          <h2>1. Create Video Endpoint</h2>
          <p>
            Start a new video generation task. You can either provide a text prompt to generate AI video code, or provide raw TSX code directly.
          </p>
          <div className="card" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
            <p style={{ margin: 0, fontWeight: 600, fontFamily: "monospace" }}>
              POST /api/v1/create
            </p>
          </div>
          
          <h3 style={{ marginTop: "1.5rem", marginBottom: "0.5rem" }}>Payload (Prompt Mode)</h3>
          <pre className="code-block" style={{ background: "var(--gray-100)", padding: "1rem", borderRadius: "var(--radius-md)", overflowX: "auto" }}>
            <code style={{ fontFamily: "monospace" }}>
{`{
  "type": "prompt",
  "content": "A cinematic title sequence..."
}`}
            </code>
          </pre>

          <h3 style={{ marginTop: "1.5rem", marginBottom: "0.5rem" }}>Payload (TSX Mode)</h3>
          <pre className="code-block" style={{ background: "var(--gray-100)", padding: "1rem", borderRadius: "var(--radius-md)", overflowX: "auto" }}>
            <code style={{ fontFamily: "monospace" }}>
{`{
  "type": "tsx",
  "content": "import { AbsoluteFill } from 'remotion';\\n\\nexport const compositionConfig = { id: 'Test', durationInSeconds: 2, fps: 30, width: 1080, height: 1080 };\\n\\nexport default () => <AbsoluteFill style={{background: 'black'}} />"
}`}
            </code>
          </pre>

          <h3 style={{ marginTop: "1.5rem", marginBottom: "0.5rem" }}>Example Request (JavaScript)</h3>
          <pre className="code-block" style={{ background: "var(--gray-100)", padding: "1rem", borderRadius: "var(--radius-md)", overflowX: "auto" }}>
            <code style={{ fontFamily: "monospace" }}>
{`const response = await fetch("https://your-domain.com/api/v1/create", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ type: "prompt", content: "Cool animation" })
});

const data = await response.json();
console.log(data.taskId); // "xyz123"`}
            </code>
          </pre>
        </section>

        <section style={{ marginBottom: "3rem" }}>
          <h2>2. Poll Task Status</h2>
          <p>
            Use the <code>taskId</code> to poll the server for rendering progress. 
            When completed, it will return the absolute URL to the generated MP4.
          </p>
          <div className="card" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
            <p style={{ margin: 0, fontWeight: 600, fontFamily: "monospace" }}>
              GET /api/v1/status/[taskId]
            </p>
          </div>
          
          <h3 style={{ marginTop: "1.5rem", marginBottom: "0.5rem" }}>Response Payload</h3>
          <pre className="code-block" style={{ background: "var(--gray-100)", padding: "1rem", borderRadius: "var(--radius-md)", overflowX: "auto" }}>
            <code style={{ fontFamily: "monospace" }}>
{`{
  "status": "completed", // "running", "completed", or "error"
  "progress": 100,       // 0 to 100
  "message": "Render complete!",
  "videoUrl": "https://your-domain.com/renders/video_gen_2026.mp4",
  "error": null
}`}
            </code>
          </pre>

          <h3 style={{ marginTop: "1.5rem", marginBottom: "0.5rem" }}>Example Request (JavaScript)</h3>
          <pre className="code-block" style={{ background: "var(--gray-100)", padding: "1rem", borderRadius: "var(--radius-md)", overflowX: "auto" }}>
            <code style={{ fontFamily: "monospace" }}>
{`const checkStatus = async (taskId) => {
  const response = await fetch(\`https://your-domain.com/api/v1/status/\${taskId}\`);
  const data = await response.json();
  
  if (data.status === 'completed') {
    console.log("Video is ready at:", data.videoUrl);
  } else if (data.status === 'error') {
    console.error("Failed:", data.error);
  } else {
    console.log(\`Progress: \${data.progress}%\`);
    // Poll again after 1-2 seconds
    setTimeout(() => checkStatus(taskId), 1000);
  }
};`}
            </code>
          </pre>
        </section>

        <footer style={{ marginTop: "4rem", borderTop: "1px solid var(--gray-200)", paddingTop: "2rem", display: "flex", justifyContent: "space-between" }}>
          <a href="/" className="btn-secondary" style={{ marginTop: 0 }}>
            Back to Studio
          </a>
        </footer>
      </div>
    </main>
  );
}
