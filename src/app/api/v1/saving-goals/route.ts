import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { createSavingGoalSchema } from "@/lib/validations";
import { createSavingGoal, listSavingGoals } from "@/services/saving-goal.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const goals = await listSavingGoals(session.userId);
    return apiSuccess(goals);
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
    const parsed = createSavingGoalSchema.parse(body);
    const created = await createSavingGoal(session.userId, parsed);
    return apiSuccess(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
