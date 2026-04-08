import Anthropic from "@anthropic-ai/sdk";
import { ClaudeAnalysisResult, GitHubFileDiff, AnalysisSettings } from "./types.js";
import { buildDiffContext } from "./github.js";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a senior software engineer and security expert performing a thorough code review. 
You will be given a git diff for a single file. Analyze only the changed lines (lines starting with +).

You must respond with ONLY valid JSON — no markdown, no explanation, no code fences. 
Raw JSON only.

Return exactly this structure:
{
  "issues": [
    {
      "filePath": "exact/path/to/file.ts",
      "lineNumber": 42,
      "type": "bug" | "security" | "smell" | "architecture",
      "severity": "critical" | "warning" | "info",
      "title": "Short descriptive title under 80 characters",
      "explanation": "Clear explanation of why this is a problem in 1-3 sentences. Be specific about the risk or consequence.",
      "suggestion": "Concrete actionable fix in 1-3 sentences. Include a code snippet if helpful.",
      "confidence": 85
    }
  ],
  "summary": "A single paragraph summarizing the overall quality of this PR. Mention what was done well and what needs attention.",
  "qualityScore": 7.5
}

TYPE DEFINITIONS:
- "bug": Logic errors, null pointer risks, race conditions, off-by-one errors, incorrect comparisons
- "security": Hardcoded secrets, SQL injection, XSS, CSRF, insecure deserialization, path traversal, missing auth checks
- "smell": Long functions, deep nesting, duplicated code, magic numbers, poor naming, dead code
- "architecture": Tight coupling, missing abstractions, wrong layer responsibilities, violation of SOLID principles

SEVERITY DEFINITIONS:
- "critical": Can cause data loss, security breach, crashes in production, or data corruption
- "warning": Bad practice that will likely cause bugs, performance issues, or maintenance problems
- "info": Minor improvements, style issues, small optimizations that would improve quality

RULES:
- Only report issues on lines that are being added (+ lines in the diff)
- Do not report issues on removed lines (- lines) or context lines
- confidence is your certainty that this is actually a problem, from 0 to 100
- qualityScore is 0.0 to 10.0 reflecting overall PR quality (10 = perfect, 0 = dangerous)
- If no issues are found, return an empty issues array — do not invent problems
- Be specific: reference the actual variable names, function names, or patterns you see
- Do not report the same issue twice for the same line
- Focus only on categories that are enabled: {{ENABLED_CATEGORIES}}
- Skip any issue with confidence below: {{CONFIDENCE_THRESHOLD}}`;

export async function analyzeFileDiff(
  file: GitHubFileDiff,
  settings: AnalysisSettings
): Promise<ClaudeAnalysisResult> {
  // Build enabled categories string
  const enabledCategories = [
    settings.security && "security",
    settings.bugs && "bug",
    settings.smells && "smell",
    settings.architecture && "architecture",
  ]
    .filter(Boolean)
    .join(", ");

  // Replace template variables in system prompt
  const customSystemPrompt = SYSTEM_PROMPT.replace(
    "{{ENABLED_CATEGORIES}}",
    enabledCategories || "all"
  ).replace(
    "{{CONFIDENCE_THRESHOLD}}",
    settings.confidenceThreshold.toString()
  );

  const diffContext = buildDiffContext(file);

  try {
    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      system: customSystemPrompt,
      messages: [
        {
          role: "user",
          content: `Analyze this file diff:\n\n${diffContext}`,
        },
      ],
    });

    // Extract the text content
    const textContent = message.content.find((block) => block.type === "text");
    if (!textContent || textContent.type !== "text") {
      throw new Error("No text response from Claude");
    }

    // Parse JSON response - be careful here as the response might have markdown
    let jsonText = textContent.text;

    // Try to extract JSON if it's wrapped in markdown code blocks
    const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonText = jsonMatch[1];
    }

    const result = JSON.parse(jsonText) as ClaudeAnalysisResult;

    // Filter issues based on settings
    result.issues = result.issues.filter((issue) => {
      // Check if category is enabled
      if (issue.type === "security" && !settings.security) return false;
      if (issue.type === "bug" && !settings.bugs) return false;
      if (issue.type === "smell" && !settings.smells) return false;
      if (issue.type === "architecture" && !settings.architecture) return false;

      // Check confidence threshold
      if (issue.confidence < settings.confidenceThreshold) return false;

      return true;
    });

    return result;
  } catch (error) {
    console.error("Error analyzing file with Claude:", error);
    throw error;
  }
}

// Token estimation for chunking
export function estimateTokens(text: string): number {
  // Rough estimation: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4);
}

// Chunk large diffs to stay within token limits
export function chunkFilesForAnalysis(
  files: GitHubFileDiff[],
  maxTokensPerChunk: number = 8000
): GitHubFileDiff[][] {
  const chunks: GitHubFileDiff[][] = [];
  let currentChunk: GitHubFileDiff[] = [];
  let currentTokens = 0;

  for (const file of files) {
    const fileTokens = estimateTokens(buildDiffContext(file));

    if (currentTokens + fileTokens > maxTokensPerChunk && currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentTokens = 0;
    }

    currentChunk.push(file);
    currentTokens += fileTokens;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}
