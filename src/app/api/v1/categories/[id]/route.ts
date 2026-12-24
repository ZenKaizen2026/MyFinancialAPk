import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { updateCategorySchema } from "@/lib/validations";
import { deleteCategory, updateCategory } from "@/services/category.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateCategorySchema.parse(body);
    const category = await updateCategory(session.userId, id, parsed);
    return apiSuccess(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const result = await deleteCategory(session.userId, id);
    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
