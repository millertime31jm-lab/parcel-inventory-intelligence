import { toggleSharingPermission } from "@/app/admin/actions";
import { PrimaryButton } from "@/components/ui/primary-button";
import { SecondaryButton } from "@/components/ui/secondary-button";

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
      {isEnabled ? (
        <SecondaryButton type="submit" className="min-w-[100px]">
          Disable
        </SecondaryButton>
      ) : (
        <PrimaryButton type="submit" className="min-w-[100px]">
          Enable
        </PrimaryButton>
      )}
    </form>
  );
}