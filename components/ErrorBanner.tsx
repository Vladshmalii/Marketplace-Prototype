import { WarningCircle } from "@phosphor-icons/react/ssr";

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-status-suspended/30 bg-status-suspendedBg px-4 py-3 text-sm text-status-suspended">
      <WarningCircle size={18} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
