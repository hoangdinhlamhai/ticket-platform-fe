import { useState } from "react";
import { refundStatusPresentation } from "../helpers/refund-status.ts";
import type { AdminRefund } from "../types/admin-refund.ts";
import { AdminBackButton } from "../../components/AdminCommon.tsx";

type RefundAction = "APPROVED" | "REJECTED" | "RETRY";

type Props = {
  refund: AdminRefund;
  actionError: string;
  isWorking: boolean;
  onBack: () => void;
  onAction: (action: RefundAction, reason?: string) => Promise<void>;
};

function formatMoney(amount: number | string) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function formatDate(value: string | null) {
  if (!value) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function RefundAdminDetailCard({
  refund,
  actionError,
  isWorking,
  onBack,
  onAction,
}: Props) {
  const [rejectionReason, setRejectionReason] = useState("");
  const canDecide = refund.status === "PENDING";
  const canRetry = refund.status === "FAILED";

  const status = refundStatusPresentation[refund.status];
  const resale = refund.resaleTransaction;
  const eventTitle =
    refund.order?.event.title ?? resale?.event.tieuDe ?? "Giao dịch";
  const customer = refund.order?.user ?? resale?.buyer;

  return (
    <section className="grid gap-5" aria-labelledby="refund-detail-title">
      <AdminBackButton onClick={onBack} />

      <article className="rounded-lg border border-line bg-surface p-5 sm:p-7">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="m-0 text-xs font-extrabold uppercase tracking-[0.1em] text-coral-dark">
              Chi tiết refund
            </p>
            <h1
              id="refund-detail-title"
              className="mt-2 mb-0 break-all font-body text-3xl font-extrabold tracking-[-0.06em] text-pine"
            >
              {refund.id}
            </h1>
          </div>
          <span
            className={`rounded-sm border px-3 py-2 text-sm font-extrabold ${status.className}`}
          >
            {status.label}
          </span>
        </header>

        <div className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
          <div>
            <h2 className="m-0 text-sm font-extrabold">
              {resale ? "Giao dịch resale và sự kiện" : "Đơn hàng và sự kiện"}
            </h2>
            <p className="mt-2 mb-0 text-sm leading-6">{eventTitle}</p>
            <p className="mt-1 mb-0 break-all text-xs text-ink-soft">
              {resale
                ? `Resale ${resale.id} · payout ${resale.payoutStatus ?? "—"}`
                : `Order ${refund.order?.id ?? "—"} · trạng thái ${refund.order?.status ?? "—"}`}
            </p>
          </div>
          <div>
            <h2 className="m-0 text-sm font-extrabold">Khách hàng</h2>
            <p className="mt-2 mb-0 text-sm">
              {customer
                ? "fullName" in customer
                  ? customer.fullName
                  : customer.hoTen
                : "—"}
            </p>
            <p className="mt-1 mb-0 break-all text-xs text-ink-soft">
              {customer?.email ?? "—"}
            </p>
          </div>
          <div>
            <h2 className="m-0 text-sm font-extrabold">Số tiền hoàn</h2>
            <p className="mt-2 mb-0 text-xl font-extrabold text-blue-deep">
              {formatMoney(refund.amount)}
            </p>
          </div>
          <div>
            <h2 className="m-0 text-sm font-extrabold">Thời gian</h2>
            <p className="mt-2 mb-0 text-sm text-ink-soft">
              Gửi: {formatDate(refund.createdAt)}
            </p>
            <p className="mt-1 mb-0 text-sm text-ink-soft">
              Quyết định: {formatDate(refund.decidedAt)}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-md bg-paper-deep p-4">
          <h2 className="m-0 text-sm font-extrabold">Lý do khách yêu cầu</h2>
          <p className="mt-2 mb-0 text-sm leading-6">{refund.reason}</p>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <p className="m-0 text-sm leading-6">
            <span className="font-bold">Kênh thanh toán: </span>
            {refund.payment?.provider ?? "Không có dữ liệu"}
          </p>
          <p className="m-0 break-all text-sm leading-6">
            <span className="font-bold">
              {resale ? "Payment ID: " : "Payment request ID: "}
            </span>
            {resale
              ? (refund.payment?.providerPaymentId ?? "Không có dữ liệu")
              : (refund.payment?.paymentRequestId ?? "Không có dữ liệu")}
          </p>
          <p className="m-0 break-all text-sm leading-6">
            <span className="font-bold">Xendit refund ID: </span>
            {refund.providerRefundId ?? "Chưa có"}
          </p>
          <p className="m-0 text-sm leading-6">
            <span className="font-bold">Thanh toán lúc: </span>
            {formatDate(refund.payment?.paidAt ?? null)}
          </p>
        </div>

        {refund.decisionReason || refund.failureReason ? (
          <div className="mt-5 rounded-md border border-line p-4">
            <h2 className="m-0 text-sm font-extrabold">Ghi chú xử lý</h2>
            {refund.decisionReason ? (
              <p className="mt-2 mb-0 text-sm leading-6">
                {refund.decisionReason}
              </p>
            ) : null}
            {refund.failureReason ? (
              <p className="mt-2 mb-0 text-sm leading-6 text-error">
                {refund.failureReason}
              </p>
            ) : null}
          </div>
        ) : null}
      </article>

      {canDecide || canRetry ? (
        <section className="rounded-lg border border-line bg-surface p-5 sm:p-6">
          <h2 className="m-0 font-body text-2xl font-extrabold tracking-[-0.05em] text-pine">
            {canRetry ? "Thử lại refund" : "Quyết định yêu cầu"}
          </h2>
          {actionError ? (
            <p
              id="refund-admin-error"
              className="mt-2 mb-0 text-sm font-semibold text-error"
              role="alert"
            >
              {actionError}
            </p>
          ) : null}
          {canDecide ? (
            <div className="mt-4 grid gap-2">
              <label
                htmlFor="refund-rejection-reason"
                className="text-sm font-bold"
              >
                Lý do từ chối (không bắt buộc)
              </label>
              <textarea
                id="refund-rejection-reason"
                className="min-h-24 w-full rounded-md border border-line bg-paper p-3 text-sm"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                disabled={isWorking}
                maxLength={1000}
                placeholder="Nhập lý do để khách hàng tham khảo"
              />
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            {canDecide ? (
              <>
                <button
                  className="min-h-11 rounded-md bg-mint px-4 text-sm font-extrabold text-success disabled:opacity-50"
                  type="button"
                  disabled={isWorking}
                  onClick={() => void onAction("APPROVED")}
                >
                  {isWorking ? "Đang xử lý…" : "Duyệt và gửi Xendit"}
                </button>
                <button
                  className="min-h-11 rounded-md border border-error/40 bg-error/10 px-4 text-sm font-extrabold text-error disabled:opacity-50"
                  type="button"
                  disabled={isWorking}
                  onClick={() => void onAction("REJECTED", rejectionReason)}
                >
                  Từ chối yêu cầu
                </button>
              </>
            ) : (
              <button
                className="min-h-11 rounded-md bg-coral px-4 text-sm font-extrabold text-paper disabled:opacity-50"
                type="button"
                disabled={isWorking}
                onClick={() => void onAction("RETRY")}
              >
                {isWorking ? "Đang gửi lại…" : "Gửi lại tới Xendit"}
              </button>
            )}
          </div>
        </section>
      ) : null}
    </section>
  );
}
