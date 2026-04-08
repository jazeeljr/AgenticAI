import { Request, Response, NextFunction } from "express";

export interface AuthenticatedRequest extends Request {
  apiKey?: string;
}

export function apiKeyAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const apiKey = req.headers["x-api-key"] as string;

  if (!apiKey) {
    res.status(401).json({ error: "Missing x-api-key header" });
    return;
  }

  const expectedKey = process.env.API_KEY;
  if (!expectedKey) {
    console.error("API_KEY environment variable not set");
    res.status(500).json({ error: "Server misconfiguration" });
    return;
  }

  if (apiKey !== expectedKey) {
    res.status(403).json({ error: "Invalid API key" });
    return;
  }

  req.apiKey = apiKey;
  next();
}
