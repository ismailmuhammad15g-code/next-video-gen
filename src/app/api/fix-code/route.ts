import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { code, error } = await req.json();

    if (!code) {
      return NextResponse.json({ error: "Code is required" }, { status: 400 });
    }

    const apiKey = "sk-e5O-At9utOqNRYtPoKiw-fmB5wIEFlv3HbLRs7FbKlp4QGy5kIh4lafnE6b8PovUGjIivA9e";
    const endpoint = "https://api.routeway.ai/v1/chat/completions";

    const systemPrompt = `You are an expert Remotion developer. The user has a TSX video component that is failing with the following error: "${error}". 
Fix the code to make it compatible with Remotion. 
Ensure:
1. There is an exported compositionConfig object.
2. There is a default export of the main component.
3. No registerRoot() or registerComposition() calls (these will be handled by the platform).
4. All imports from 'remotion' are correct.
5. If the error is 'undefined passed to component prop', make sure the default export is the actual video component, not a wrapper.

Return ONLY the corrected TSX code within a markdown code block.`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "ling-2.6-flash:free",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Here is the broken code:\n\n${code}` }
        ],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error?.message || "Failed to call Fix AI");
    }

    const data = await response.json();
    const fixedText = data.choices[0].message.content;
    
    // Extract TSX from code block
    const codeMatch = fixedText.match(/```(?:tsx|typescript|javascript|js)?\n([\s\S]*?)```/i);
    const fixedCode = codeMatch ? codeMatch[1].trim() : fixedText.trim();

    return NextResponse.json({ success: true, fixedCode });

  } catch (err: any) {
    console.error("Fix AI error:", err);
    return NextResponse.json({ error: err.message || "Failed to fix code" }, { status: 500 });
  }
}
