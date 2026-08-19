import { Warning } from "@phosphor-icons/react/ssr";

export function SuspendedBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-status-suspendedBg px-4 py-2 text-center text-sm font-medium text-status-suspended">
      <Warning size={16} weight="fill" aria-hidden="true" className="shrink-0" />
      <span>
        Ваш аккаунт приостановлен. Просмотр данных доступен, но любые изменения заблокированы. Обратитесь к
        администратору платформы.
      </span>
    </div>
  );
}
