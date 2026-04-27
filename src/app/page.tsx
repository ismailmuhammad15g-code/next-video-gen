"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowRight, Loader2, Video, AlertCircle, Code, Download, Library, Trash2 } from "lucide-react";

type RenderStatus = "idle" | "generating_code" | "rendering" | "completed" | "error";
type TabType = "ai" | "tsx";

export default function Home() {
  const [tab, setTab] = useState<TabType>("ai");
  const [prompt, setPrompt] = useState("");
  const [tsxCode, setTsxCode] = useState("");
  const [videoName, setVideoName] = useState("");
  const [status, setStatus] = useState<RenderStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [gallery, setGallery] = useState<{name: string, url: string, date: string}[]>([]);
  const [isLoadingGallery, setIsLoadingGallery] = useState(true);
  const [isFixing, setIsFixing] = useState(false);
  const [fixStatus, setFixStatus] = useState<"thinking" | "fixing" | "idle">("idle");
  const [successMsg, setSuccessMsg] = useState("");
  
  const videoRef = useRef<HTMLVideoElement>(null);

  const fetchGallery = async () => {
    try {
      const res = await fetch("/api/gallery");
      const data = await res.json();
      if (data.success) {
        setGallery(data.videos);
      }
    } catch (e) {
      console.error("Failed to fetch gallery", e);
    } finally {
      setIsLoadingGallery(false);
    }
  };

  useEffect(() => {
    fetchGallery();
  }, []);

  const handleRenderProcess = async (filepath: string) => {
    setStatus("rendering");
    setProgress(10);
    setMessage("Preparing renderer...");

    const renderRes = await fetch("/api/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filepath }),
    });

    const renderData = await renderRes.json();
    
    if (!renderRes.ok) {
      throw new Error(renderData.error || "Failed to start render");
    }

    const { taskId } = renderData;

    // Poll for status
    const pollInterval = setInterval(async () => {
      try {
        const statusRes = await fetch(`/api/status/${taskId}`);
        const statusData = await statusRes.json();

        if (statusData.status === "error") {
          clearInterval(pollInterval);
          throw new Error(statusData.error || "Rendering failed");
        }

        setProgress(statusData.progress || 10);
        setMessage(statusData.message || "Rendering...");

        if (statusData.status === "completed") {
          clearInterval(pollInterval);
          setStatus("completed");
          setProgress(100);
          setMessage("Video is ready");
          setVideoUrl(statusData.videoUrl);
          fetchGallery(); // Refresh gallery
        }
      } catch (err: any) {
        clearInterval(pollInterval);
        setStatus("error");
        setErrorMsg(err.message || "Unknown error during polling");
      }
    }, 1000);
  };

  const handleAISubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || status === "generating_code" || status === "rendering") return;

    setStatus("generating_code");
    setProgress(5);
    setMessage("Drafting AI code...");
    setErrorMsg("");
    setVideoUrl(null);

    try {
      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, videoName }),
      });
      
      const genData = await genRes.json();
      
      if (!genRes.ok) {
        throw new Error(genData.error || "Failed to generate code (Gemini API Error)");
      }

      await handleRenderProcess(genData.filepath);
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setErrorMsg(err.message || "An unexpected error occurred");
      setProgress(0);
    }
  };

  const handleTSXSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tsxCode.trim() || status === "rendering") return;

    setStatus("generating_code"); // Using same initial state to trigger UI changes
    setProgress(5);
    setMessage("Saving TSX code...");
    setErrorMsg("");
    setVideoUrl(null);

    try {
      const saveRes = await fetch("/api/save-tsx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: tsxCode, videoName }),
      });
      
      const saveData = await saveRes.json();
      
      if (!saveRes.ok) {
        throw new Error(saveData.error || "Failed to save TSX code");
      }

      await handleRenderProcess(saveData.filepath);
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setErrorMsg(err.message || "An unexpected error occurred");
      setProgress(0);
    }
  };

  const handleFixCode = async () => {
    if (!tsxCode.trim() || isFixing) return;
    
    setIsFixing(true);
    setFixStatus("thinking");
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/fix-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: tsxCode, error: errorMsg }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fix code");
      
      setFixStatus("fixing");
      // Artificial delay to show "Fixing" state for better UX
      await new Promise(r => setTimeout(r, 1000));

      setTsxCode(data.fixedCode);
      setTab("tsx");
      setStatus("idle");
      setErrorMsg("");
      setSuccessMsg("✨ AI has successfully analyzed and fixed your code! You can now try rendering again.");
      
      // Clear success msg after 5s
      setTimeout(() => setSuccessMsg(""), 5000);
      
    } catch (err: any) {
      setErrorMsg("AI Fix failed: " + err.message);
    } finally {
      setIsFixing(false);
      setFixStatus("idle");
    }
  };

  const handleDeleteVideo = async (videoName: string) => {
    if (!confirm(`Are you sure you want to delete ${videoName}? This will remove it from local storage and GitHub.`)) return;

    try {
      const res = await fetch("/api/delete-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: videoName }),
      });
      if (res.ok) {
        fetchGallery();
      } else {
        const data = await res.json();
        alert("Failed to delete: " + data.error);
      }
    } catch (e) {
      console.error("Delete error", e);
      alert("An error occurred while deleting.");
    }
  };

  return (
    <main className="container flex flex-col items-center" style={{ minHeight: "100vh", padding: "4rem 2rem" }}>
      <div className="w-full" style={{ maxWidth: "800px" }}>
        
        <header className="text-center" style={{ marginBottom: "2rem" }}>
          <div className="flex items-center justify-center gap-2" style={{ marginBottom: "1rem" }}>
            <Video size={32} />
          </div>
          <h1>Video Studio</h1>
          <p style={{ fontSize: "1.125rem", color: "var(--gray-300)" }}>
            Professional Remotion generation tool.
          </p>
          <div style={{ marginTop: "1rem" }}>
            <a href="/docs" className="btn-secondary" style={{ marginTop: 0 }}>
              <Code size={18} />
              API Documentation
            </a>
          </div>
        </header>

        <div className="input-wrapper fade-in" style={{ marginBottom: "1.5rem" }}>
          <input
            type="text"
            className="prompt-input"
            style={{ borderRadius: "12px" }}
            placeholder="Video Project Name (e.g., MyEpicVideo)"
            value={videoName}
            onChange={(e) => setVideoName(e.target.value)}
            disabled={status === "generating_code" || status === "rendering"}
          />
        </div>

        <div className="tabs-container fade-in">
          <button 
            className={`tab-btn ${tab === 'ai' ? 'active' : ''}`}
            onClick={() => setTab('ai')}
          >
            AI Generator
          </button>
          <button 
            className={`tab-btn ${tab === 'tsx' ? 'active' : ''}`}
            onClick={() => setTab('tsx')}
          >
            TSX Compiler
          </button>
        </div>

        {successMsg && (
          <div className="card fade-in" style={{ marginBottom: "1.5rem", borderColor: "#00ff88", background: "rgba(0, 255, 136, 0.05)", color: "#00ff88", padding: "1rem" }}>
            <p style={{ margin: 0, fontWeight: 500 }}>{successMsg}</p>
          </div>
        )}

        {tab === 'ai' && (
          <form onSubmit={handleAISubmit} className="input-wrapper fade-in">
            <input
              type="text"
              className="prompt-input"
              placeholder="A cinematic title sequence with smooth fade-ins..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={status === "generating_code" || status === "rendering"}
              autoFocus
            />
            <button 
              type="submit" 
              className="submit-btn"
              disabled={!prompt.trim() || status === "generating_code" || status === "rendering"}
            >
              {status === "generating_code" || status === "rendering" ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <ArrowRight size={20} />
              )}
            </button>
          </form>
        )}

        {tab === 'tsx' && (
          <form onSubmit={handleTSXSubmit} className="fade-in">
            <textarea
              className="code-input"
              placeholder={`import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";\n\nexport const compositionConfig = {\n  id: "MyVideo",\n  durationInSeconds: 5,\n  fps: 30,\n  width: 1920,\n  height: 1080,\n};\n\nexport default function Component() {\n  return <AbsoluteFill style={{background: 'white'}}></AbsoluteFill>\n}`}
              value={tsxCode}
              onChange={(e) => setTsxCode(e.target.value)}
              disabled={status === "generating_code" || status === "rendering"}
              spellCheck={false}
            />
            {tsxCode.length > 5000 && (
              <p className="text-xs text-center mb-4" style={{ color: "var(--gray-300)" }}>
                Warning: Large script detected. Rendering may take longer than usual.
              </p>
            )}
            <div className="flex justify-center">
              <button 
                type="submit" 
                className="btn-primary"
                disabled={!tsxCode.trim() || status === "generating_code" || status === "rendering"}
              >
                {status === "generating_code" || status === "rendering" ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Rendering...
                  </>
                ) : (
                  <>
                    <Code size={20} />
                    Compile TSX
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {(status === "generating_code" || status === "rendering" || status === "completed") && (
          <div className="progress-container fade-in">
            <div className="flex items-center justify-between" style={{ marginBottom: "0.5rem" }}>
              <span className="progress-text" style={{ margin: 0, fontWeight: 500 }}>
                {message}
              </span>
              <span className="progress-text" style={{ margin: 0, color: "var(--gray-300)" }}>
                {Math.round(progress)}%
              </span>
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="card fade-in flex flex-col gap-4" style={{ marginTop: "2rem", borderColor: "#ef4444", color: "#ef4444", background: "rgba(239, 68, 68, 0.05)" }}>
            <div className="flex items-center gap-4">
              <AlertCircle size={24} />
              <p style={{ margin: 0, color: "inherit", flex: 1 }}>{errorMsg}</p>
            </div>
            {(tab === 'tsx' || tsxCode) && (
              <button 
                onClick={handleFixCode}
                className="btn-secondary"
                disabled={isFixing}
                style={{ alignSelf: "flex-end", borderColor: "#ef4444", color: "#ef4444", background: "white" }}
              >
                {isFixing ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    {fixStatus === "thinking" ? "Thinking... (Analyzing)" : "Fixing... (Applying Patch)"}
                  </>
                ) : (
                  <>
                    <Video size={16} />
                    Fix with AI (ling-2.6)
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {status === "completed" && videoUrl && (
          <div className="fade-in text-center" style={{ marginTop: "2rem" }}>
            <div className="player-container" style={{ margin: "0 auto 1.5rem" }}>
              <video 
                ref={videoRef}
                src={videoUrl} 
                controls 
                autoPlay 
                loop
              />
            </div>
            <a href={videoUrl} download className="btn-secondary">
              <Download size={20} />
              Download Video
            </a>
          </div>
        )}
        
        {/* Library Gallery Section */}
        <section style={{ marginTop: "5rem", paddingTop: "3rem", borderTop: "1px solid var(--gray-200)" }}>
          <header className="flex items-center gap-2 mb-6" style={{ marginBottom: "2rem" }}>
            <Library size={24} />
            <h2 style={{ margin: 0 }}>Library Gallery</h2>
          </header>
          
          {isLoadingGallery ? (
            <div className="flex justify-center p-8">
              <Loader2 className="animate-spin text-gray-400" size={32} />
            </div>
          ) : gallery.length === 0 ? (
            <div className="text-center p-8" style={{ color: "var(--gray-300)" }}>
              <p>No videos generated yet.</p>
            </div>
          ) : (
            <div className="gallery-grid">
              {gallery.map((video, idx) => (
                <div key={idx} className="gallery-item card fade-in" style={{ animationDelay: `${idx * 0.1}s` }}>
                  <video 
                    src={video.url} 
                    controls 
                    className="gallery-video"
                    preload="metadata"
                  />
                  <div className="gallery-info p-4">
                    <p className="truncate text-sm font-medium" style={{ margin: "0 0 0.5rem 0" }} title={video.name}>
                      {video.name}
                    </p>
                    <div className="flex justify-between items-center">
                      <span className="text-xs" style={{ color: "var(--gray-300)" }}>
                        {new Date(video.date).toLocaleDateString()}
                      </span>
                      <a href={video.url} download className="text-xs flex items-center gap-1 hover:underline">
                        <Download size={14} /> Download
                      </a>
                      <button 
                        onClick={() => handleDeleteVideo(video.name)}
                        className="text-xs flex items-center gap-1 text-red-500 hover:text-red-700"
                        style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "#ef4444" }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
