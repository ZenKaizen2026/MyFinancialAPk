"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult, handleActionError } from "@/actions/action-result";
import { getRequiredSession } from "@/lib/auth";
import { createCategorySchema, updateCategorySchema } from "@/lib/validations";
import {
  type CategoryDTO,
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/services/category.service";

function revalidateCategoryPaths() {
  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
}

export async function createCategoryAction(
  input: unknown,
): Promise<ActionResult<CategoryDTO>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const parsed = createCategorySchema.parse(input);
    const category = await createCategory(session.userId, parsed);
    revalidateCategoryPaths();
    return { ok: true, data: category };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateCategoryAction(
  id: string,
  input: unknown,
): Promise<ActionResult<CategoryDTO>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const parsed = updateCategorySchema.parse(input);
    const category = await updateCategory(session.userId, id, parsed);
    revalidateCategoryPaths();
    return { ok: true, data: category };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCategoryAction(
  id: string,
): Promise<ActionResult<{ deletedId: string }>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const result = await deleteCategory(session.userId, id);
    revalidateCategoryPaths();
    return { ok: true, data: result };
  } catch (error) {
    return handleActionError(error);
  }
}
