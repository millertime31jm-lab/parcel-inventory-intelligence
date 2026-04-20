import { approveSignal, sendSignalToReview } from "@/app/actions/actions";

export function ApproveSignalForm({ signalId }: { signalId: string }) {
  return (
    <form action={approveSignal}>
      <input type="hidden" name="signalId" value={signalId} />
      <button
        type="submit"
        className="inline-flex min-w-[100px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"
      >
        Approve
      </button>
    </form>
  );
}

export function ReviewSignalForm({ signalId }: { signalId: string }) {
  return (
    <form action={sendSignalToReview}>
      <input type="hidden" name="signalId" value={signalId} />
      <button
        type="submit"
        className="inline-flex min-w-[100px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
      >
        Review
      </button>
    </form>
  );
}