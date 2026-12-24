"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult, handleActionError } from "@/actions/action-result";
import { getRequiredSession } from "@/lib/auth";
import { createTransactionSchema, updateTransactionSchema } from "@/lib/validations";
import {
  createTransaction,
  deleteTransaction,
  type TransactionDTO,
  updateTransaction,
} from "@/services/transaction.service";

function revalidateTransactionPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/cashflow");
  revalidatePath("/wallets");
  revalidatePath("/expenses");
}

export async function createTransactionAction(
  input: unknown,
): Promise<ActionResult<TransactionDTO>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const parsed = createTransactionSchema.parse(input);
    const transaction = await createTransaction(session.userId, parsed);
    revalidateTransactionPaths();
    return { ok: true, data: transaction };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateTransactionAction(
  id: string,
  input: unknown,
): Promise<ActionResult<TransactionDTO>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const parsed = updateTransactionSchema.parse(input);
    const transaction = await updateTransaction(session.userId, id, parsed);
    revalidateTransactionPaths();
    return { ok: true, data: transaction };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteTransactionAction(
  id: string,
): Promise<ActionResult<{ deletedId: string }>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const result = await deleteTransaction(session.userId, id);
    revalidateTransactionPaths();
    return { ok: true, data: result };
  } catch (error) {
    return handleActionError(error);
  }
}
