"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, PasswordInput } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import {
  registerFormSchema,
  type RegisterFormValues,
} from "@/lib/validations";

/**
 * Halaman Registrasi (`/register`) dengan kartu `.surface-acrylic` + React Hook Form + Zod + Better Auth.
 */
export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const result = await signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (result.error) {
        setServerError(
          result.error.message || "Gagal mendaftarkan akun. Email mungkin sudah terdaftar."
        );
        return;
      }

      toast.success("Akun berhasil dibuat!", {
        description: `Selamat bergabung, ${values.name}. 7 kategori bawaan sudah disiapkan.`,
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Gagal terhubung ke server. Coba lagi beberapa saat.");
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--foreground)] flex flex-col justify-center items-center p-4 overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-canvas-wash"
      />

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-[var(--radius-modal)] surface-acrylic p-7 sm:p-8">
        <div className="mb-6 text-center">
          <Link
            href="/"
            className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)] font-semibold text-base"
          >
            MF
          </Link>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--foreground)]">
            Buat Akun MyFinancial
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Mulai kelola dompet dan arus kas pribadimu secara gratis.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-[var(--radius-input)] bg-[var(--expense-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--expense)]"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="reg-name">Nama Lengkap</Label>
            <Input
              id="reg-name"
              autoComplete="name"
              placeholder="Mis. Rifky Pratama"
              leftIcon={<User className="size-4" strokeWidth={1.75} />}
              hasError={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError message={form.formState.errors.name?.message} />
          </div>

          <div>
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              leftIcon={<Mail className="size-4" strokeWidth={1.75} />}
              hasError={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
            <FieldError message={form.formState.errors.email?.message} />
          </div>

          <div>
            <Label htmlFor="reg-password">Password</Label>
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              placeholder="Min. 8 karakter, huruf kapital & angka"
              leftIcon={<Lock className="size-4" strokeWidth={1.75} />}
              hasError={Boolean(form.formState.errors.password)}
              {...form.register("password")}
            />
            <FieldError message={form.formState.errors.password?.message} />
          </div>

          <div>
            <Label htmlFor="reg-confirm-password">Konfirmasi Password</Label>
            <PasswordInput
              id="reg-confirm-password"
              autoComplete="new-password"
              placeholder="Ulangi password yang sama"
              leftIcon={<ShieldCheck className="size-4" strokeWidth={1.75} />}
              hasError={Boolean(form.formState.errors.confirmPassword)}
              {...form.register("confirmPassword")}
            />
            <FieldError message={form.formState.errors.confirmPassword?.message} />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={form.formState.isSubmitting}
            loadingText="Membuat akun..."
            className="w-full mt-2"
          >
            Daftar Sekarang
          </Button>
        </form>

        <p className="mt-6 text-center text-xs sm:text-sm text-[var(--muted-foreground)]">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--primary)] hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
