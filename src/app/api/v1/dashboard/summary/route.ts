import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { dashboardMonthSchema } from "@/lib/validations";
import { getDashboardSummary } from "@/services/dashboard.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { searchParams } = new URL(request.url);
    const rawMonth = searchParams.get("month") ?? undefined;
    const month = dashboardMonthSchema.parse(rawMonth);

    const summary = await getDashboardSummary(session.userId, month);
    return apiSuccess(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
