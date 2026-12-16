import { TicketNotFoundState } from "../components/detail-ticket/TicketNotFoundState";
import type { ResaleTransaction } from "../../resale/api/resaleApi";

type TicketStatusPageProps = {
  onBack: () => void;
  soldTransaction?: ResaleTransaction | null;
};

export function TicketStatusPage({
  onBack,
  soldTransaction,
}: TicketStatusPageProps) {
  if (soldTransaction) {
    return (
      <section
        className="px-6 py-[clamp(5rem,12vw,9rem)] mobile:px-5"
        aria-labelledby="ticket-sold-title"
      >
        <div className="mx-auto max-w-2xl rounded-lg border border-line bg-paper-deep p-8 text-center">
          <p className="m-0 text-xs font-extrabold tracking-[0.1em] text-coral-dark">
            RESALE / SOLD
          </p>
          <h1
            id="ticket-sold-title"
            className="mt-3 mb-0 font-body text-[clamp(2.8rem,6vw,5rem)] leading-[0.9] font-extrabold tracking-[-0.08em]"
          >
            Vé này đã được bán.
          </h1>
          <p className="mt-5 mb-0 leading-[1.65] text-ink-soft">
            Vé đã chuyển cho người mua sau khi thanh toán thành công. Payout sẽ
            được xử lý sau khi sự kiện kết thúc.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-md border border-line bg-surface p-5 text-left mobile:grid-cols-1">
            <div>
              <dt className="text-sm text-ink-soft">Sự kiện</dt>
              <dd className="m-0 mt-1 font-bold">
                {soldTransaction.eventTitle}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Hạng vé</dt>
              <dd className="m-0 mt-1 font-bold">
                {soldTransaction.ticketType}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Giá bán</dt>
              <dd className="m-0 mt-1 font-bold">
                {new Intl.NumberFormat("vi-VN").format(soldTransaction.amount)}₫
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Trạng thái</dt>
              <dd className="m-0 mt-1 font-bold">
                {soldTransaction.status === "COMPLETED"
                  ? "Đã bán · Hoàn tất payout"
                  : "Đã bán · Chờ payout sau sự kiện"}
              </dd>
            </div>
          </dl>
          <button
            className="mt-7 min-h-11 rounded-md bg-blue px-5 font-extrabold text-paper hover:bg-blue-deep"
            type="button"
            onClick={onBack}
          >
            Về danh sách vé
          </button>
        </div>
      </section>
    );
  }

  return <TicketNotFoundState onBack={onBack} />;
}
