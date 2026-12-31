import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { financialHealthQuerySchema } from "@/lib/validations";
import { getFinancialHealthReport } from "@/services/financial-health.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { searchParams } = new URL(request.url);
    const rawParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      if (value.trim() !== "") {
        rawParams[key] = value;
      }
    });

    const query = financialHealthQuerySchema.parse(rawParams);
    const report = await getFinancialHealthReport(session.userId, query);
    return apiSuccess(report);
  } catch (error) {
    return handleApiError(error);
  }
}
