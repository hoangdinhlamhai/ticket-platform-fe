import { useEffect, useRef, useState } from "react";
import { findPayoutById, findRefundById } from "../api/organizerFinanceApi.ts";
import {
  financeStatusPresentation,
  formatFinanceDate,
  formatFinanceMoney,
} from "../helpers/organizer-finance-presentation.ts";
import { OrganizerStatusBadge } from "./OrganizerStatusBadge.tsx";
import { RetryState } from "./OrganizerDashboardPrimitives.tsx";
import type {
  OrganizerFinancePayout,
  OrganizerFinanceRefund,
} from "../types/organizer-finance.ts";

type Props = {
  readonly kind: "refund" | "payout";
  readonly id: string;
  readonly onClose: () => void;
};

export function OrganizerFinanceDetailDialog({ kind, id, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [resource, setResource] = useState<{
    readonly attempt: number;
    readonly record: OrganizerFinanceRefund | OrganizerFinancePayout | null;
    readonly error: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      try {
        const value =
          kind === "refund"
            ? (await findRefundById(id)).data.refund
            : (await findPayoutById(id)).data.payout;
        if (active) setResource({ attempt, record: value, error: false });
      } catch {
        if (active) setResource({ attempt, record: null, error: true });
      }
    }

    void loadDetail();
    return () => {
      active = false;
    };
  }, [attempt, id, kind]);

  const close = () => dialogRef.current?.close();

  const loading = resource?.attempt !== attempt;
  const record = loading ? null : resource.record;
  const error = !loading && resource.error;

  return (
    <dialog
      ref={dialogRef}
      className="max-h-[90vh] w-[min(42rem,calc(100%-2rem))] overflow-y-auto rounded-xl border border-line bg-paper p-0 text-ink shadow-2xl backdrop:bg-pine/55"
      aria-labelledby="organizer-finance-detail-title"
      onClose={onClose}
    >
      <div className="p-5 sm:p-6">
        <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="m-0 text-xs font-extrabold tracking-[.1em] text-coral-dark">
              {kind === "refund" ? "CHI TIẾT HOÀN TIỀN" : "CHI TIẾT PAYOUT"}
            </p>
            <h2
              id="organizer-finance-detail-title"
              className="mt-2 break-all text-xl font-extrabold"
            >
              {id}
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={close}
            className="min-h-11 shrink-0 rounded-md border border-line px-3 font-bold"
          >
            Đóng
          </button>
        </header>

        {!record && !error ? (
          <div
            className="mt-5 space-y-3"
            aria-busy="true"
            aria-label="Đang tải chi tiết"
          >
            <div className="h-12 animate-pulse rounded bg-paper-deep" />
            <div className="h-24 animate-pulse rounded bg-paper-deep" />
            <div className="h-20 animate-pulse rounded bg-paper-deep" />
          </div>
        ) : error ? (
          <div className="mt-5">
            <RetryState
              message="Không thể tải chi tiết giao dịch."
              retry={() => setAttempt((value) => value + 1)}
            />
          </div>
        ) : kind === "refund" ? (
          <RefundDetails refund={record as OrganizerFinanceRefund} />
        ) : (
          <PayoutDetails payout={record as OrganizerFinancePayout} />
        )}
      </div>
    </dialog>
  );
}

function RefundDetails({
  refund,
}: {
  readonly refund: OrganizerFinanceRefund;
}) {
  const status = financeStatusPresentation(refund.status);
  return (
    <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
      <Detail
        label="Sự kiện"
        value={refund.order?.event.title ?? "Không có dữ liệu"}
      />
      <Detail
        label="Mã đơn hàng"
        value={refund.orderId ?? "Không có dữ liệu"}
      />
      <Detail label="Số tiền hoàn" value={formatFinanceMoney(refund.amount)} />
      <div>
        <dt className="font-bold text-ink-soft">Trạng thái</dt>
        <dd className="m-0 mt-1">
          <OrganizerStatusBadge label={status.label} tone={status.tone} />
        </dd>
      </div>
      <Detail label="Lý do" value={refund.reason} />
      <Detail
        label="Đơn hàng"
        value={refund.order?.status ?? "Không có dữ liệu"}
      />
      <Detail label="Tạo yêu cầu" value={formatFinanceDate(refund.createdAt)} />
      <Detail
        label="Cập nhật gần nhất"
        value={formatFinanceDate(refund.updatedAt)}
      />
      <Detail
        label="Thanh toán gốc"
        value={
          refund.payment
            ? `${refund.payment.provider} · ${formatFinanceMoney(refund.payment.amount)}`
            : "Không có dữ liệu"
        }
      />
      <Detail
        label="Thời điểm thanh toán"
        value={formatFinanceDate(refund.payment?.paidAt ?? null)}
      />
      {refund.failureReason && (
        <Detail label="Lý do thất bại" value={refund.failureReason} />
      )}
    </dl>
  );
}

function PayoutDetails({
  payout,
}: {
  readonly payout: OrganizerFinancePayout;
}) {
  const status = financeStatusPresentation(payout.status);
  const breakdown = [
    ["Doanh thu gộp", payout.breakdown.grossAmount],
    ["Hoàn tiền đã trừ", payout.breakdown.refundAmount],
    ["Phí nền tảng", payout.breakdown.platformFee],
    ["Phí thanh toán", payout.breakdown.paymentFee],
    ["Thực nhận", payout.breakdown.netAmount],
  ] as const;
  return (
    <div className="mt-5 space-y-5 text-sm">
      <dl className="grid gap-4 sm:grid-cols-2">
        <Detail label="Sự kiện" value={payout.event.title} />
        <Detail
          label="Số tiền payout"
          value={formatFinanceMoney(payout.amount)}
        />
        <div>
          <dt className="font-bold text-ink-soft">Trạng thái</dt>
          <dd className="m-0 mt-1">
            <OrganizerStatusBadge label={status.label} tone={status.tone} />
          </dd>
        </div>
        <Detail
          label="Tạo payout"
          value={formatFinanceDate(payout.createdAt)}
        />
        <Detail
          label="Được duyệt"
          value={formatFinanceDate(payout.approvedAt)}
        />
        <Detail
          label="Hoàn tất"
          value={formatFinanceDate(payout.completedAt)}
        />
        <Detail
          label="Mã tham chiếu"
          value={payout.providerReference ?? "Chưa có"}
        />
      </dl>
      <section aria-labelledby="payout-breakdown-heading">
        <h3 id="payout-breakdown-heading" className="text-base font-extrabold">
          Đối soát đã lưu
        </h3>
        <dl className="divide-y divide-line rounded-lg border border-line">
          {breakdown.map(([label, amount]) => (
            <div className="flex justify-between gap-4 p-3" key={label}>
              <dt className="text-ink-soft">{label}</dt>
              <dd className="m-0 text-right font-bold">
                {formatFinanceMoney(amount)}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {payout.failureReason && (
        <Detail label="Lý do chưa chi trả" value={payout.failureReason} />
      )}
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="font-bold text-ink-soft">{label}</dt>
      <dd className="m-0 mt-1 break-words">{value}</dd>
    </div>
  );
}
