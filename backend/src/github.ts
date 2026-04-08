import axios from "axios";
import { GitHubFileDiff, GitHubPRData } from "./types.js";

const GITHUB_API_BASE = "https://api.github.com";

export async function fetchPRDiff(
  owner: string,
  repo: string,
  prNumber: number,
  githubToken: string
): Promise<GitHubFileDiff[]> {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/pulls/${prNumber}/files`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      params: {
        per_page: 100,
      },
    });

    return response.data as GitHubFileDiff[];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to fetch PR files: ${error.response?.status} ${error.response?.statusText}`
      );
    }
    throw error;
  }
}

export async function fetchPRDetails(
  owner: string,
  repo: string,
  prNumber: number,
  githubToken: string
): Promise<GitHubPRData> {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/pulls/${prNumber}`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
        "X-Github-Api-Version": "2022-11-28",
      },
    });

    const data = response.data;

    return {
      owner,
      repo,
      prNumber,
      prTitle: data.title,
      prAuthor: data.user.login,
      prAuthorAvatar: data.user.avatar_url,
      branch: data.head.ref,
      baseBranch: data.base.ref,
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to fetch PR details: ${error.response?.status} ${error.response?.statusText}`
      );
    }
    throw error;
  }
}

export function extractAddedLines(patch: string | undefined): string[] {
  if (!patch) return [];

  const lines = patch.split("\n");
  const addedLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("+") && !line.startsWith("+++")) {
      // Remove the leading +
      addedLines.push(line.slice(1));
    }
  }

  return addedLines;
}

export function buildDiffContext(file: GitHubFileDiff): string {
  // Build a minimal context for Claude
  return `
File: ${file.filename}
Changes: +${file.additions} -${file.deletions}
Status: ${file.status}

Diff:
${file.patch || "(binary file)"}
`;
}
