import { useEffect, useState } from "react";
import { expireMine } from "../api/orderApi";

type Props = {
  orderId: string;
  status: string;
  expiresAt: string | null;
  onExpired?: () => void;
};

const PAYMENT_WINDOW_MS = 15 * 60 * 1000;

function formatTime(milliseconds: number) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function OrderPaymentCountdown({
  orderId,
  status,
  expiresAt,
  onExpired,
}: Props) {
  const [remainingMs, setRemainingMs] = useState(() =>
    expiresAt ? Math.max(0, Date.parse(expiresAt) - Date.now()) : 0,
  );
  const [syncingExpiry, setSyncingExpiry] = useState(false);

  useEffect(() => {
    if (status !== "PENDING_PAYMENT" || !expiresAt) return;

    let active = true;
    let timeoutId: number | undefined;
    let submitting = false;

    const updateCountdown = async () => {
      const remaining = Math.max(0, Date.parse(expiresAt) - Date.now());
      setRemainingMs(remaining);

      if (remaining > 0) {
        timeoutId = window.setTimeout(
          updateCountdown,
          Math.min(1000, remaining),
        );
        return;
      }

      if (submitting) return;
      submitting = true;
      setSyncingExpiry(true);
      try {
        const { data } = await expireMine(orderId);
        if (!active) return;
        if (data.order.status !== "PENDING_PAYMENT") {
          onExpired?.();
          return;
        }
      } catch {
        // Thử lại sau nếu kết nối tạm thời không sẵn sàng.
      } finally {
        submitting = false;
        if (active) setSyncingExpiry(false);
      }

      if (active) timeoutId = window.setTimeout(updateCountdown, 5000);
    };

    void updateCountdown();
    return () => {
      active = false;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [expiresAt, onExpired, orderId, status]);

  if (status !== "PENDING_PAYMENT" || !expiresAt) return null;

  const progress = Math.min(
    100,
    Math.max(0, (remainingMs / PAYMENT_WINDOW_MS) * 100),
  );

  return (
    <section className="mt-5 rounded-lg border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 text-sm font-bold text-ink-soft">
          Thời gian còn lại để thanh toán
        </p>
        <strong className="font-mono text-lg text-coral-dark" aria-live="off">
          {formatTime(remainingMs)}
        </strong>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label="Thời gian giữ vé còn lại"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-valuetext={`${formatTime(remainingMs)} còn lại`}
      >
        <div
          className="h-full rounded-full bg-coral transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mb-0 mt-2 text-xs text-ink-soft" aria-live="polite">
        {remainingMs > 0
          ? "Đơn hàng sẽ hết hạn khi đồng hồ về 00:00."
          : syncingExpiry
            ? "Đang xác nhận trạng thái đơn hàng…"
            : "Đang chờ xác nhận hết hạn…"}
      </p>
    </section>
  );
}
