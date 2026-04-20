import { approveSignal, sendSignalToReview } from "@/app/actions/actions";
import { PrimaryButton } from "@/components/ui/primary-button";
import { SecondaryButton } from "@/components/ui/secondary-button";

export function ApproveSignalForm({ signalId }: { signalId: string }) {
  return (
    <form action={approveSignal}>
      <input type="hidden" name="signalId" value={signalId} />
      <PrimaryButton type="submit" className="min-w-[100px]">
        Approve
      </PrimaryButton>
    </form>
  );
}

export function ReviewSignalForm({ signalId }: { signalId: string }) {
  return (
    <form action={sendSignalToReview}>
      <input type="hidden" name="signalId" value={signalId} />
      <SecondaryButton type="submit" className="min-w-[100px]">
        Review
      </SecondaryButton>
    </form>
  );
}