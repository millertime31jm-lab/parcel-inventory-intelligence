import {
  approveTransfer,
  reviewTransfer,
  rejectTransfer,
} from "@/app/transfers/actions";
import { PrimaryButton } from "@/components/ui/primary-button";
import { SecondaryButton } from "@/components/ui/secondary-button";

export function ApproveTransferForm({ signalId }: { signalId: string }) {
  return (
    <form action={approveTransfer}>
      <input type="hidden" name="signalId" value={signalId} />
      <PrimaryButton type="submit" className="min-w-[100px]">
        Approve
      </PrimaryButton>
    </form>
  );
}

export function ReviewTransferForm({ signalId }: { signalId: string }) {
  return (
    <form action={reviewTransfer}>
      <input type="hidden" name="signalId" value={signalId} />
      <SecondaryButton type="submit" className="min-w-[100px]">
        Review
      </SecondaryButton>
    </form>
  );
}

export function RejectTransferForm({ signalId }: { signalId: string }) {
  return (
    <form action={rejectTransfer}>
      <input type="hidden" name="signalId" value={signalId} />
      <SecondaryButton type="submit" className="min-w-[100px]">
        Reject
      </SecondaryButton>
    </form>
  );
}