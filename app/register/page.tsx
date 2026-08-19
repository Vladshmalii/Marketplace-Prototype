import Link from "next/link";
import { RegisterForm } from "@/components/forms/RegisterForm";

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="n5-card p-8">
        <h1 className="text-xl font-semibold text-primary-700">Регистрация в N5Deal</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Публичная регистрация доступна для продавцов и покупателей.
        </p>
        <div className="mt-6">
          <RegisterForm />
        </div>
        <p className="mt-6 text-center text-sm text-ink-muted">
          Уже есть аккаунт?{" "}
          <Link href="/login" className="n5-focus font-medium text-primary-700 hover:underline">
            Войти
          </Link>
        </p>
      </div>
    </div>
  );
}
