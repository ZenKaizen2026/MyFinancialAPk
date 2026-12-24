import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isServiceError } from "@/lib/service-error";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function apiSuccessWithMeta<T, M>(data: T, meta: M, status = 200) {
  return NextResponse.json({ data, meta }, { status });
}

export function apiError(code: ApiErrorCode, message: string, status: number) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (isServiceError(error)) {
    return apiError(error.code, error.message, error.status);
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    const message = firstIssue?.message ?? "Data yang dikirim tidak valid.";
    return apiError("VALIDATION_ERROR", message, 400);
  }

  if (error instanceof SyntaxError) {
    return apiError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  console.error("[API_ERROR]", error);
  return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server. Coba lagi nanti.", 500);
}
