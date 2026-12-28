"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  MyFinancialIcon,
  type MyFinancialIconName,
} from "@/components/icons/my-financial-icon";
import { PageHeader } from "@/components/layout/page-header";
import { useFinance } from "@/components/providers/finance-provider";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { resolveCategoryIcon, type Category } from "@/lib/types";
import { categoryFormSchema, type CategoryFormValues } from "@/lib/validations";

const CATEGORY_TABS = [
  { value: "EXPENSE", label: "Pengeluaran" },
  { value: "INCOME", label: "Pemasukan" },
] as const;

const ICON_OPTIONS: readonly { value: MyFinancialIconName; label: string }[] = [
  { value: "cat-food", label: "Makanan & Minuman" },
  { value: "cat-transport", label: "Transportasi" },
  { value: "cat-bills", label: "Tagihan & Utilitas" },
  { value: "cat-shopping", label: "Belanja" },
  { value: "cat-health", label: "Kesehatan" },
  { value: "cat-salary", label: "Gaji & Pemasukan" },
  { value: "nav-expenses", label: "Lainnya" },
];

/**
 * Halaman Manajemen Kategori (`/categories`) dengan Modal Akrilik Tambah/Edit Kategori.
 */
export default function CategoriesPage() {
  const { categories, createCategory, updateCategory, deleteCategory } = useFinance();

  const [activeType, setActiveType] = React.useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = React.useState<Category | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = React.useState(false);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      type: "EXPENSE",
      icon: "cat-food",
    },
  });

  const visibleCategories = React.useMemo(
    () => categories.filter((c) => c.type === activeType),
    [categories, activeType]
  );

  const openCreate = () => {
    setEditingCategory(null);
    form.reset({
      name: "",
      type: activeType,
      icon: activeType === "INCOME" ? "cat-salary" : "cat-food",
    });
    setModalOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditingCategory(category);
    form.reset({
      name: category.name,
      type: category.type,
      icon: resolveCategoryIcon(category.name, category.icon) as CategoryFormValues["icon"],
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    if (editingCategory) {
      const res = await updateCategory(editingCategory.id, {
        name: values.name,
        icon: values.icon ?? null,
      });
      if (!res.ok) {
        toast.error("Gagal memperbarui kategori", { description: res.message });
        return;
      }
      toast.success("Kategori berhasil diperbarui");
    } else {
      const res = await createCategory({
        name: values.name,
        type: values.type,
        icon: values.icon ?? null,
      });
      if (!res.ok) {
        toast.error("Gagal menambah kategori", { description: res.message });
        return;
      }
      toast.success(`Kategori "${values.name}" ditambahkan`);
    }
    setModalOpen(false);
  };

  const confirmDeleteCategory = async () => {
    if (!deletingCategory) return;
    setIsDeletingCategory(true);
    const res = await deleteCategory(deletingCategory.id);
    setIsDeletingCategory(false);
    if (!res.ok) {
      toast.error("Kategori tidak dapat dihapus", {
        description: res.message,
      });
      return;
    }
    toast.success(`Kategori "${deletingCategory.name}" dihapus`);
    setDeletingCategory(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Pengaturan Kategori"
        title="Kategori Transaksi"
        showMonthPicker={false}
        action={
          <Button variant="primary" onClick={openCreate}>
            <MyFinancialIcon name="act-add-plus" size={16} />
            <span>Tambah Kategori</span>
          </Button>
        }
      />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <Tabs
          value={activeType}
          onValueChange={setActiveType}
          options={CATEGORY_TABS}
          aria-label="Filter tipe kategori"
        />
        <p className="text-xs text-[var(--muted-foreground)] tabular-nums">
          {visibleCategories.length} kategori {activeType === "INCOME" ? "pemasukan" : "pengeluaran"}
        </p>
      </div>

      {visibleCategories.length === 0 ? (
        <Card variant="default">
          <EmptyState
            title="Belum ada kategori"
            description="Tambahkan kategori baru agar transaksi lebih rapi dan mudah dianalisis."
            actionLabel="Tambah Kategori"
            onAction={openCreate}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleCategories.map((cat) => (
            <Card
              key={cat.id}
              variant="default"
              className="flex items-center justify-between gap-3 p-5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={
                    cat.type === "INCOME"
                      ? "flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--income-bg)] text-[var(--income)]"
                      : "flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-tile)] bg-[var(--surface-subtle)] text-[var(--primary)]"
                  }
                >
                  <MyFinancialIcon
                    name={resolveCategoryIcon(cat.name, cat.icon)}
                    size={20}
                  />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {cat.name}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Badge variant={cat.type === "INCOME" ? "income" : "expense"}>
                      {cat.type === "INCOME" ? "Pemasukan" : "Pengeluaran"}
                    </Badge>
                    {cat.isDefault && <Badge variant="neutral">Bawaan</Badge>}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => openEdit(cat)}>
                  Ubah
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[var(--expense)] hover:bg-[var(--expense-bg)] hover:text-[var(--expense)]"
                  onClick={() => setDeletingCategory(cat)}
                >
                  Hapus
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Akrilik Kategori */}
      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingCategory ? "Ubah Kategori" : "Tambah Kategori Baru"}
        description="Atur pengelompokan pemasukan dan pengeluaran sesuai kebutuhanmu."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              form="category-form"
              variant="primary"
              isLoading={form.formState.isSubmitting}
              loadingText="Menyimpan..."
            >
              <span>{editingCategory ? "Simpan Perubahan" : "Simpan Kategori"}</span>
            </Button>
          </>
        }
      >
        <form
          id="category-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div>
            <Label htmlFor="cat-name">Nama Kategori</Label>
            <Input
              id="cat-name"
              placeholder="Mis. Kopi & Nongkrong, Investasi"
              hasError={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError message={form.formState.errors.name?.message} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="cat-type">Tipe</Label>
              <Select
                id="cat-type"
                disabled={Boolean(editingCategory)}
                {...form.register("type")}
              >
                <option value="EXPENSE">Pengeluaran</option>
                <option value="INCOME">Pemasukan</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="cat-icon">Ikon</Label>
              <Select id="cat-icon" {...form.register("icon")}>
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </form>
      </Dialog>
      {/* Pop-up Konfirmasi Hapus Kategori */}
      <ConfirmDeleteDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        title="Hapus Kategori?"
        itemName={deletingCategory?.name}
        description="Kategori yang sudah dihapus tidak dapat dikembalikan. Kategori yang masih digunakan oleh transaksi tidak dapat dihapus."
        isDeleting={isDeletingCategory}
        onConfirm={confirmDeleteCategory}
      />
    </div>
  );
}
