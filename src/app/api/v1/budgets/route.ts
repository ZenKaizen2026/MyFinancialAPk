import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { budgetFilterSchema, createBudgetSchema } from "@/lib/validations";
import { createBudget, listBudgets } from "@/services/budget.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month") ?? undefined;
    const { month } = budgetFilterSchema.parse({ month: monthParam });

    const budgets = await listBudgets(session.userId, month);
    return apiSuccess(budgets);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const body: unknown = await request.json();
    const parsed = createBudgetSchema.parse(body);
    const created = await createBudget(session.userId, parsed);
    return apiSuccess(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
