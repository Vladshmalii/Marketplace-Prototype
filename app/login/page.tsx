import Link from "next/link";
import { LoginForm } from "@/components/forms/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto max-w-sm py-6">
      <div className="n5-card p-8">
        <h1 className="text-xl font-semibold text-primary-700">Вход в N5Deal</h1>
        <p className="mt-2 text-sm text-ink-muted">Войдите как продавец, покупатель или менеджер платформы.</p>
        <div className="mt-6">
          <LoginForm next={next} />
        </div>
        <p className="mt-6 text-center text-sm text-ink-muted">
          Нет аккаунта?{" "}
          <Link href="/register" className="n5-focus font-medium text-primary-700 hover:underline">
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </div>
  );
}
