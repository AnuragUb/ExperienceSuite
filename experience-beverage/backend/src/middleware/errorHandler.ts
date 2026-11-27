import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/errors";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid JSON" } });
    return;
  }
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(JSON.stringify({ level: "error", msg: "unhandled error", error: message }));
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong" } });
}
