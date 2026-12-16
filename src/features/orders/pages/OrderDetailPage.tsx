import { useCallback, useEffect, useState } from "react";
import type { AttendeePath } from "../../../routes/attendee-route";
import { findMineById } from "../api/orderApi";
import { OrderStatusBadge } from "../components/OrderStatusBadge";
import { OrderPaymentCountdown } from "../components/OrderPaymentCountdown";
import type { AttendeeOrderDetail } from "../types/order";
import { formatTicketPrice } from "../../events";

type Props = {
  orderId: string;
  onNavigate: (path: AttendeePath) => void;
};

export function OrderDetailPage({ orderId, onNavigate }: Props) {
  const [order, setOrder] = useState<AttendeeOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const markOrderExpired = useCallback(() => {
    setOrder((current) =>
      current ? { ...current, status: "EXPIRED" } : current,
    );
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadOrder = async () => {
      setIsLoading(true);
      setHasError(false);
      setOrder(null);

      try {
        const { data } = await findMineById(orderId);
        if (isActive) setOrder(data.order);
      } catch {
        if (isActive) setHasError(true);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    void loadOrder();
    return () => {
      isActive = false;
    };
  }, [orderId, reloadKey]);

  if (isLoading) {
    return (
      <section className="px-6 py-24 text-center text-ink-soft">
        Đang tải chi tiết đơn hàng…
      </section>
    );
  }

  if (hasError || !order) {
    return (
      <section className="px-6 py-24 text-center">
        <h1 className="font-body text-4xl font-extrabold">
          {hasError ? "Không tải được đơn hàng." : "Không tìm thấy đơn hàng."}
        </h1>
        {hasError && (
          <button
            className="mt-5 min-h-11 rounded-md bg-blue px-4 font-extrabold text-paper"
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Thử lại
          </button>
        )}
        <button
          className="mt-5 min-h-11 rounded-md border border-blue-deep/50 px-4 font-extrabold text-blue-deep"
          type="button"
          onClick={() => onNavigate("/orders")}
        >
          Quay lại đơn hàng
        </button>
      </section>
    );
  }

  const issuedTicketTypeNames = order.items.flatMap((item) =>
    Array.from({ length: item.quantity }, () => item.ticketType.name),
  );
  const subtotal = order.items.reduce(
    (sum, item) => sum + Number(item.unitPrice) * item.quantity,
    0,
  );
  const serviceFee = Math.max(0, Number(order.total) - subtotal);

  return (
    <>
      <header className="bg-pine py-[clamp(2rem,4vw,3rem)] text-paper">
        <div className="attendee-container">
          <button
            className="min-h-11 rounded-md border border-story-copy/35 bg-transparent px-4 text-sm font-bold text-paper hover:border-mint hover:text-mint"
            type="button"
            onClick={() => onNavigate("/orders")}
          >
            ← Tất cả đơn hàng
          </button>

          <div className="mt-6 rounded-lg border border-story-copy/20 bg-pine p-6">
            <OrderStatusBadge status={order.status} />
            <p className="mt-4 text-xs font-extrabold tracking-[0.1em] text-mint">
              MÃ ĐƠN · {order.id}
            </p>
            <h1 className="mt-3 font-body text-[clamp(2.7rem,6vw,5rem)] leading-[0.9] font-extrabold tracking-[-0.095em]">
              {order.event.title}
            </h1>
            {order.event.venueName && (
              <p className="mb-0 mt-3 text-paper/80">{order.event.venueName}</p>
            )}
          </div>
        </div>
      </header>

      <section className="attendee-container py-7">
        <div className="rounded-lg border border-line bg-surface p-6">
          <h2 className="m-0 text-2xl font-extrabold">Chi tiết thanh toán</h2>
          <dl className="mt-5 grid grid-cols-2 gap-5 mobile:grid-cols-1">
            <div>
              <dt className="text-sm text-ink-soft">Thời gian tạo</dt>
              <dd className="m-0 mt-1 font-bold">
                {new Date(order.createdAt).toLocaleString("vi-VN")}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Trạng thái thanh toán</dt>
              <dd className="m-0 mt-1 font-bold">
                {order.payment?.status ?? "Chưa có thông tin"}
              </dd>
            </div>
            {order.payment?.paidAt && (
              <div>
                <dt className="text-sm text-ink-soft">Thời gian thanh toán</dt>
                <dd className="m-0 mt-1 font-bold">
                  {new Date(order.payment.paidAt).toLocaleString("vi-VN")}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-6 border-t border-line pt-5">
            {order.items.map((item, index) => (
              <div
                key={`${item.ticketType.id}-${index}`}
                className="flex justify-between gap-4 py-2"
              >
                <span>
                  {item.ticketType.name} × {item.quantity}
                </span>
                <strong>
                  {formatTicketPrice(Number(item.unitPrice) * item.quantity)}
                </strong>
              </div>
            ))}
            <div className="mt-4 flex justify-between gap-4 border-t border-line pt-4">
              <span>Tiền vé</span>
              <strong>{formatTicketPrice(subtotal)}</strong>
            </div>
            {serviceFee > 0 && (
              <div className="flex justify-between gap-4 py-2 text-sm">
                <span>Phí nền tảng và cổng thanh toán (5%)</span>
                <strong>{formatTicketPrice(serviceFee)}</strong>
              </div>
            )}
            <div className="mt-4 flex justify-between border-t border-line pt-4 text-xl">
              <span>Tổng thanh toán</span>
              <strong className="text-blue-deep">
                {formatTicketPrice(order.total)}
              </strong>
            </div>
          </div>
        </div>

        <OrderPaymentCountdown
          orderId={order.id}
          status={order.status}
          expiresAt={order.expiresAt}
          onExpired={markOrderExpired}
        />

        {order.tickets.length > 0 && (
          <div className="mt-7 rounded-lg border border-line bg-surface p-6">
            <h2 className="m-0 text-2xl font-extrabold">Vé đã phát hành</h2>
            <ul className="mt-4 space-y-3 p-0">
              {order.tickets.map((ticket, index) => (
                <li
                  key={ticket.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-4"
                >
                  <span className="font-extrabold">
                    {ticket.ticketType?.name ??
                      issuedTicketTypeNames[index] ??
                      order.items[0]?.ticketType.name ??
                      "Vé"}
                  </span>
                  <span className="text-sm text-ink-soft">{ticket.status}</span>
                  <button
                    className="min-h-10 rounded-md border border-blue-deep/50 px-3 text-sm font-extrabold text-blue-deep"
                    type="button"
                    onClick={() => onNavigate(`/tickets/${ticket.id}`)}
                  >
                    Mở vé
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
