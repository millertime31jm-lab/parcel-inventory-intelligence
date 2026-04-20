import { toggleSharingPermission } from "@/app/admin/actions";

export function PermissionToggleForm({
  permissionId,
  currentStatus,
}: {
  permissionId: string;
  currentStatus: string;
}) {
  const isEnabled = currentStatus === "on";

  return (
    <form action={toggleSharingPermission}>
      <input type="hidden" name="permissionId" value={permissionId} />
      <button
        type="submit"
        className={
          isEnabled
            ? "inline-flex min-w-[100px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            : "inline-flex min-w-[100px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"
        }
      >
        {isEnabled ? "Disable" : "Enable"}
      </button>
    </form>
  );
}