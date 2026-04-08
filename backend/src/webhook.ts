import crypto from "crypto";
import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import * as db from "./db.js";

export interface GitHubWebhookPayload {
  action: string;
  pull_request: {
    number: number;
    title: string;
    user: {
      login: string;
      avatar_url: string;
    };
    head: {
      ref: string;
    };
    base: {
      ref: string;
    };
    repository: {
      full_name: string;
      language: string;
    };
  };
  repository: {
    full_name: string;
    name: string;
  };
}

export function verifyGitHubSignature(
  req: Request,
  secret: string
): boolean {
  const signature = req.headers["x-hub-signature-256"] as string;
  if (!signature) {
    console.warn("No X-Hub-Signature-256 header found");
    return false;
  }

  const body = JSON.stringify(req.body);
  const hash = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");
  const expectedSignature = `sha256=${hash}`;

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

export async function handleGitHubWebhook(
  req: Request,
  res: Response
): Promise<void> {
  const payload = req.body as GitHubWebhookPayload;

  // Only process pull_request events
  if (req.headers["x-github-event"] !== "pull_request") {
    res.json({ received: true });
    return;
  }

  // Only process opened, synchronize, and reopened actions
  if (!["opened", "synchronize", "reopened"].includes(payload.action)) {
    res.json({ received: true });
    return;
  }

  try {
    const { pull_request: pr, repository } = payload;

    // Extract owner/repo from full_name
    const [owner, repoName] = pr.repository.full_name.split("/");

    // Create or get repository
    let repo = db.getRepository(pr.repository.full_name);
    if (!repo) {
      repo = db.createRepository(
        pr.repository.full_name,
        pr.repository.name || repoName,
        pr.repository.full_name,
        pr.repository.language || "unknown"
      );
    }

    // Skip if repository is not enabled
    if (!repo.enabled) {
      res.json({ received: true });
      return;
    }

    // Create PR Review
    const reviewId = `review_${uuidv4()}`;
    db.createPRReview(
      reviewId,
      repo.id,
      pr.repository.full_name,
      pr.number,
      pr.title,
      pr.user.login,
      pr.user.avatar_url,
      pr.head.ref,
      pr.base.ref
    );

    // Queue the analysis
    db.enqueueAnalysis(reviewId);

    console.log(`Queued analysis for PR #${pr.number} in ${pr.repository.full_name}`);

    res.json({ received: true });
  } catch (error) {
    console.error("Error handling GitHub webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
