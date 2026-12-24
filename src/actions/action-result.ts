import { ZodError } from "zod";
import type { ApiErrorCode } from "@/lib/api-response";
import { isServiceError } from "@/lib/service-error";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ApiErrorCode; message: string } };

export function actionError(code: ApiErrorCode, message: string): ActionResult<never> {
  return { ok: false, error: { code, message } };
}

export function handleActionError(error: unknown): ActionResult<never> {
  if (isServiceError(error)) {
    return actionError(error.code, error.message);
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return actionError(
      "VALIDATION_ERROR",
      firstIssue?.message ?? "Data yang dikirim tidak valid.",
    );
  }

  console.error("[SERVER_ACTION_ERROR]", error);
  return actionError("INTERNAL_ERROR", "Terjadi kesalahan pada server. Coba lagi nanti.");
}
