import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpenCheck } from "lucide-react";
import type { AttendeePath } from "../../../routes/attendee-route";
import { findMine as findOrders } from "../../orders/api/orderApi";
import type { AttendeeOrderRecord } from "../../orders/types/order";
import { OrderStatusBadge } from "../../orders/components/OrderStatusBadge";
import { formatTicketPrice } from "../../events";
import { createResaleRefundRequest } from "../../resale/api/resaleApi";
import { createRefundRequest, findMyRefundRequests } from "../api/refundApi";
import {
  RefundRequestForm,
  type RefundEligibleOrder,
} from "../components/RefundRequestForm";
import { RefundRequestList } from "../components/RefundRequestList";
import { RefundPolicyDialog } from "../components/RefundPolicyDialog";
import type { RefundRequest } from "../types/refund";

function getRequestErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string | string[] }>(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(" ");
    if (message) return message;
  }
  return "Chưa gửi được yêu cầu. Vui lòng thử lại.";
}

function getEligibleOrders(orders: readonly AttendeeOrderRecord[]) {
  return orders
    .filter(
      (order) =>
        (order.source === "PRIMARY" && order.refundEligibility?.eligible) ||
        (order.source === "RESALE" && order.canRequestRefund),
    )
    .map((order) => ({
      id: order.id,
      source: order.source,
      eventTitle: order.event.title,
      eventStartAt: order.event.startAt,
      items: order.items.map((item) => ({
        ticketTypeName: item.ticketType.name,
        quantity: item.quantity,
      })),
      amount: Number(order.total),
    }));
}

type Props = {
  onNavigate: (path: AttendeePath) => void;
};

export function RefundHistoryPage({ onNavigate }: Props) {
  const [requests, setRequests] = useState<RefundRequest[]>([]);
  const [orders, setOrders] = useState<AttendeeOrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedOrder, setSelectedOrder] =
    useState<RefundEligibleOrder | null>(null);
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);
  const policyTriggerRef = useRef<HTMLButtonElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [notice, setNotice] = useState("");
  const closePolicy = useCallback(() => setIsPolicyOpen(false), []);

  useEffect(() => {
    let isActive = true;

    const loadRefundData = async () => {
      setIsLoading(true);
      setHasLoadError(false);

      try {
        const [refundResponse, orderResponse] = await Promise.all([
          findMyRefundRequests(),
          findOrders(),
        ]);
        if (!isActive) return;
        setRequests(refundResponse.data.refunds);
        setOrders(orderResponse.data.orders);
      } catch {
        if (isActive) setHasLoadError(true);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    void loadRefundData();
    return () => {
      isActive = false;
    };
  }, [reloadKey]);

  const eligibleOrders = getEligibleOrders(orders);
  const refundCheckOrders = orders;

  const handleCreateRequest = async (
    order: RefundEligibleOrder,
    reason: string,
  ) => {
    setIsSubmitting(true);
    setSubmitError("");

    try {
      if (order.source === "RESALE") {
        await createResaleRefundRequest(order.id, reason);
        setOrders((current) =>
          current.map((currentOrder) =>
            currentOrder.id === order.id
              ? {
                  ...currentOrder,
                  canRequestRefund: false,
                  refundStatus: "PENDING",
                }
              : currentOrder,
          ),
        );
        setSelectedOrder(null);
        setNotice(
          "Yêu cầu đã được gửi. Bạn có thể theo dõi tiến trình tại đây.",
        );
        setReloadKey((key) => key + 1);
        return;
      }
      const { data } = await createRefundRequest(order.id, { reason });
      setRequests((current) => [data.refund, ...current]);
      const refundReason =
        data.refund.status === "SUCCEEDED"
          ? "REFUND_ALREADY_SUCCEEDED"
          : data.refund.status === "PENDING" ||
              data.refund.status === "PROCESSING"
            ? "REFUND_PENDING"
            : "REFUND_ALREADY_EXISTS";
      const refundMessage =
        refundReason === "REFUND_ALREADY_SUCCEEDED"
          ? "Đơn hàng đã được hoàn tiền."
          : refundReason === "REFUND_PENDING"
            ? "Đơn hàng đã có yêu cầu hoàn tiền đang được xử lý."
            : "Đơn hàng đã có yêu cầu hoàn tiền trước đó.";
      setOrders((current) =>
        current.map((currentOrder) =>
          currentOrder.id === order.id
            ? {
                ...currentOrder,
                refundStatus: data.refund.status,
                refundEligibility: {
                  eligible: false,
                  reason: refundReason,
                  message: refundMessage,
                },
              }
            : currentOrder,
        ),
      );
      setSelectedOrder(null);
      setNotice("Yêu cầu đã được gửi. Bạn có thể theo dõi tiến trình tại đây.");
    } catch (error) {
      setSubmitError(getRequestErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section className="overflow-hidden bg-pine py-[clamp(2.5rem,5vw,4.5rem)] text-paper">
        <div className="attendee-container grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)] lg:items-end">
          <header>
            <p className="m-0 text-xs font-extrabold tracking-[0.13em] text-mint">
              HỖ TRỢ THANH TOÁN
            </p>
            <h1 className="mt-4 mb-0 max-w-4xl font-body text-[clamp(3.25rem,7vw,6.5rem)] leading-[0.84] font-extrabold tracking-[-0.1em]">
              Hoàn tiền, rõ từng bước.
            </h1>
            <p className="mt-6 mb-0 max-w-2xl text-base leading-7 text-paper/75">
              Gửi yêu cầu cho đơn đã thanh toán và theo dõi tiến trình xử lý
              ngay tại đây.
            </p>
            <button
              ref={policyTriggerRef}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md border border-paper/25 bg-paper/5 px-4 text-sm font-bold text-paper transition-colors hover:bg-paper/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
              type="button"
              onClick={() => setIsPolicyOpen(true)}
            >
              <BookOpenCheck size={17} aria-hidden="true" />
              Chính sách hoàn tiền
            </button>
          </header>

          <aside className="rounded-lg border border-paper/15 bg-paper/5 p-5 sm:p-6">
            <p className="m-0 text-xs font-extrabold tracking-[0.1em] text-poster-yellow">
              QUY TRÌNH
            </p>
            <ol className="mt-4 mb-0 space-y-4 p-0">
              <li className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-sm font-extrabold text-pine">
                  1
                </span>
                <span className="pt-1 text-sm leading-6 text-paper/85">
                  Chọn đơn hàng và cho biết lý do.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper/15 text-sm font-extrabold text-paper">
                  2
                </span>
                <span className="pt-1 text-sm leading-6 text-paper/85">
                  Đội ngũ Ticketly xem xét yêu cầu.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper/15 text-sm font-extrabold text-paper">
                  3
                </span>
                <span className="pt-1 text-sm leading-6 text-paper/85">
                  Tiền được hoàn về phương thức thanh toán ban đầu.
                </span>
              </li>
            </ol>
          </aside>
        </div>
      </section>

      <section className="bg-paper-deep py-8 sm:py-10">
        <div className="attendee-container grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,22rem)] lg:gap-10">
          <div className="order-2 min-w-0 lg:order-1">
            {notice ? (
              <p
                className="mb-5 rounded-md border border-success/30 bg-mint px-4 py-3 text-sm font-semibold text-success"
                role="status"
              >
                {notice}
              </p>
            ) : null}

            {isLoading ? (
              <p className="rounded-lg border border-line bg-surface p-8 text-center text-ink-soft">
                Đang tải yêu cầu hoàn tiền…
              </p>
            ) : hasLoadError ? (
              <div className="rounded-lg border border-line bg-surface p-8 text-center">
                <p className="m-0 text-ink-soft">
                  Không tải được yêu cầu hoàn tiền.
                </p>
                <button
                  className="mt-3 min-h-11 rounded-md bg-blue px-4 font-extrabold text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep"
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <>
                <RefundRequestList
                  requests={requests}
                  onNavigate={onNavigate}
                />
                <section className="mt-8" aria-labelledby="refund-orders-title">
                  <p className="m-0 text-xs font-extrabold tracking-[0.1em] text-coral-dark">
                    ĐƠN HÀNG
                  </p>
                  <h2
                    id="refund-orders-title"
                    className="mt-2 mb-4 font-body text-3xl font-extrabold tracking-[-0.07em] text-pine"
                  >
                    Kiểm tra điều kiện hoàn tiền
                  </h2>
                  {refundCheckOrders.length ? (
                    <div className="space-y-3">
                      {refundCheckOrders.map((order) => {
                        const eligibleOrder = eligibleOrders.find(
                          (item) => item.id === order.id,
                        );
                        const eligibility = order.refundEligibility;
                        const isResaleOrder = order.source === "RESALE";

                        return (
                          <article
                            key={order.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-4 sm:p-5"
                          >
                            <div className="min-w-0 flex-1">
                              <h3 className="m-0 text-lg font-extrabold text-pine">
                                {order.event.title}
                              </h3>
                              <p className="mt-1 mb-0 text-sm text-ink-soft">
                                Đơn {order.id.slice(0, 8)}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <OrderStatusBadge status={order.status} />
                                <span className="text-sm text-ink-soft">
                                  {order.items.reduce(
                                    (total, item) => total + item.quantity,
                                    0,
                                  )}{" "}
                                  vé · {formatTicketPrice(order.total)}
                                </span>
                              </div>
                              {isResaleOrder ? (
                                <p className="mt-2 mb-0 text-sm leading-6 text-ink-soft">
                                  <span className="font-bold text-coral-dark">
                                    Đơn resale
                                  </span>
                                </p>
                              ) : eligibility?.eligible ? null : (
                                <p className="mt-2 mb-0 text-sm leading-6 text-ink-soft">
                                  {eligibility?.message ??
                                    "Chưa thể kiểm tra điều kiện hoàn tiền cho đơn hàng này."}
                                </p>
                              )}
                            </div>
                            {eligibleOrder ? (
                              <button
                                className="min-h-11 w-full rounded-md bg-coral px-4 text-sm font-extrabold text-paper transition-colors hover:bg-coral-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-dark sm:w-auto"
                                type="button"
                                onClick={() => {
                                  setNotice("");
                                  setSubmitError("");
                                  setSelectedOrder(eligibleOrder);
                                }}
                              >
                                {order.refundStatus === "REJECTED"
                                  ? "Gửi yêu cầu mới"
                                  : "Yêu cầu hoàn tiền"}
                              </button>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-dashed border-line bg-surface p-5 text-sm leading-6 text-ink-soft">
                      Chưa có đơn hàng để kiểm tra điều kiện hoàn tiền.
                    </p>
                  )}
                </section>
              </>
            )}
          </div>

          <aside className="order-1 lg:sticky lg:top-6 lg:order-2">
            {selectedOrder ? (
              <RefundRequestForm
                orders={[selectedOrder]}
                isSubmitting={isSubmitting}
                submitError={submitError}
                onCancel={() => {
                  setSelectedOrder(null);
                  setSubmitError("");
                }}
                onSubmit={handleCreateRequest}
              />
            ) : (
              <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
                <p className="m-0 text-xs font-extrabold tracking-[0.1em] text-coral-dark">
                  CẦN BẮT ĐẦU?
                </p>
                <h2 className="mt-2 mb-0 font-body text-3xl font-extrabold tracking-[-0.07em] text-pine">
                  Tạo yêu cầu mới
                </h2>
                <p className="mt-3 mb-0 text-sm leading-6 text-ink-soft">
                  Chọn nút yêu cầu trên đơn đủ điều kiện. Yêu cầu áp dụng cho
                  toàn bộ đơn hàng.
                </p>
                <div className="mt-5 border-t border-line pt-4">
                  <p className="m-0 text-sm font-extrabold text-ink">
                    Tiền sẽ về đâu?
                  </p>
                  <p className="mt-1 mb-0 text-sm leading-6 text-ink-soft">
                    Xendit hoàn tiền về đúng phương thức đã dùng khi thanh toán.
                    Thời gian hiển thị tùy thuộc vào ngân hàng hoặc ví.
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>
      <RefundPolicyDialog
        open={isPolicyOpen}
        onClose={closePolicy}
        returnFocus={policyTriggerRef}
      />
    </>
  );
}
