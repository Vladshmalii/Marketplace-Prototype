import Link from "next/link";
import {
  Buildings,
  ChatCircleText,
  ClipboardText,
  Gauge,
  SignIn,
  Storefront,
  UserCircle,
  UserPlus,
  Users,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { LogoutButton } from "@/components/LogoutButton";
import { ROLE_LABELS } from "@/components/lib/enums";
import type { MeResponse } from "@/components/lib/session";

function roleHome(role: string): string {
  if (role === "SELLER") return "/seller/assets";
  if (role === "BUYER") return "/buyer/profile";
  if (role === "PLATFORM_MANAGER") return "/admin";
  return "/";
}

export function NavBar({ me }: { me: MeResponse | null }) {
  const links: { href: string; label: string; icon: Icon }[] = [{ href: "/", label: "Активы", icon: Storefront }];

  if (me?.user.role === "SELLER") {
    links.push(
      { href: "/seller/assets", label: "Мои активы", icon: Buildings },
      { href: "/seller/buyers", label: "Покупатели", icon: Users },
      { href: "/seller/profile", label: "Профиль", icon: UserCircle },
      { href: "/messages", label: "Сообщения", icon: ChatCircleText }
    );
  } else if (me?.user.role === "BUYER") {
    links.push(
      { href: "/buyer/sellers", label: "Продавцы", icon: Storefront },
      { href: "/buyer/profile", label: "Профиль", icon: UserCircle },
      { href: "/messages", label: "Сообщения", icon: ChatCircleText }
    );
  } else if (me?.user.role === "PLATFORM_MANAGER") {
    links.push(
      { href: "/admin", label: "Дашборд", icon: Gauge },
      { href: "/admin/users", label: "Пользователи", icon: Users },
      { href: "/admin/assets", label: "Активы", icon: Buildings },
      { href: "/admin/audit-logs", label: "Журнал", icon: ClipboardText }
    );
  }

  return (
    <header className="border-b border-surface-border bg-primary-900">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href={me ? roleHome(me.user.role) : "/"} className="text-lg font-semibold tracking-tight text-white">
          N5<span className="text-accent-400">Deal</span>
        </Link>
        <nav className="hidden items-center gap-4 text-sm text-primary-100 md:flex">
          {links.map((l) => {
            const LinkIcon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className="flex items-center gap-1.5 rounded-md px-1 py-1 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
              >
                <LinkIcon size={16} weight="regular" aria-hidden="true" />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          {me ? (
            <>
              <span className="hidden text-sm text-primary-100 sm:inline">
                {me.user.name} · {ROLE_LABELS[me.user.role]}
              </span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="n5-btn-ghost text-primary-100 hover:bg-primary-800 hover:text-white focus-visible:ring-accent-400"
              >
                <SignIn size={16} weight="regular" aria-hidden="true" />
                Войти
              </Link>
              <Link href="/register" className="n5-btn-accent">
                <UserPlus size={16} weight="regular" aria-hidden="true" />
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="flex items-center gap-4 overflow-x-auto px-4 pb-2 text-sm text-primary-100 md:hidden">
        {links.map((l) => {
          const LinkIcon = l.icon;
          return (
            <Link
              key={l.href}
              href={l.href}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md py-1 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
            >
              <LinkIcon size={16} weight="regular" aria-hidden="true" />
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
