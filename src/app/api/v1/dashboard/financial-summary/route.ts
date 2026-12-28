import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { dashboardMonthSchema } from "@/lib/validations";
import { getFinancialSummary } from "@/services/dashboard.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const url = new URL(request.url);
    const monthParam = url.searchParams.get("month") ?? undefined;
    const month = dashboardMonthSchema.parse(monthParam);

    const summary = await getFinancialSummary(session.userId, month);
    return apiSuccess(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
