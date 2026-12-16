import type { AdminPath } from "../../../../routes/admin-route.ts";
import { AdminOrdersPage } from "../../order/pages/AdminOrdersPage.tsx";
import { AdminPaymentsPage } from "../../payment/pages/AdminPaymentsPage.tsx";
import { RefundAdminPage } from "../../refund/pages/RefundAdminPage.tsx";
import { useEffect, useState } from "react";
import * as refundAdminApi from "../../refund/api/refundAdminApi.ts";
import type { PaymentRecoveryItem } from "../../refund/api/refundAdminApi.ts";

type Tab = "orders" | "payments" | "refunds" | "recovery";
const tabs: { id: Tab; label: string; path: AdminPath }[] = [
  { id: "recovery", label: "Cần đối soát", path: "/admin/payment-recovery" },
  { id: "orders", label: "Orders", path: "/admin/orders" },
  { id: "payments", label: "Payments", path: "/admin/payments" },
  { id: "refunds", label: "Refunds", path: "/admin/refunds" },
];

function PaymentRecoveryQueue() {
  const [items, setItems] = useState<PaymentRecoveryItem[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data } = await refundAdminApi.findPaymentRecoveryItems();
        if (active) setItems(data.items);
      } catch {
        if (active) setMessage("Không tải được danh sách cần đối soát.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [reload]);
  async function reconcile(item: PaymentRecoveryItem) {
    const key = `${item.source}:${item.id}`;
    setBusy(key);
    setMessage("");
    try {
      const { data } = await refundAdminApi.createRecoveryRefund(
        item.source,
        item.id,
      );
      setMessage(
        data.outcome === "REFUND_CREATED" || data.outcome === "REFUND_EXISTS"
          ? "Đã tạo yêu cầu hoàn tiền PENDING. Mở mục Refunds để duyệt tiếp."
          : data.outcome === "WAITING"
            ? "Xendit vẫn đang xử lý phiên thanh toán. Chưa tạo refund."
            : `Xendit xác nhận giao dịch chưa thanh toán (${data.providerStatus ?? "chưa hoàn tất"}).`,
      );
      setReload((value) => value + 1);
    } catch {
      setMessage(
        "Đối soát thất bại. Kiểm tra trạng thái trên Xendit rồi thử lại.",
      );
    } finally {
      setBusy(null);
    }
  }
  return (
    <section className="grid gap-4">
      <div>
        <h2 className="m-0 text-xl font-bold text-pine">
          Thanh toán quá hạn chưa có webhook
        </h2>
        <p className="mb-0 mt-1 text-sm text-ink-soft">
          Đối chiếu trực tiếp với Xendit. Chỉ giao dịch đã thu tiền mới tạo yêu
          cầu refund PENDING.
        </p>
      </div>
      {message && (
        <p role="status" className="rounded-xl bg-paper-deep p-3 text-sm">
          {message}
        </p>
      )}
      {items.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-soft">
          Không có giao dịch cần đối soát.
        </p>
      ) : (
        items.map((item) => {
          const key = `${item.source}:${item.id}`;
          return (
            <article
              key={key}
              className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <div>
                <p className="m-0 font-bold">
                  {item.event} ·{" "}
                  {item.source === "ORDER" ? "Vé thường" : "Resale"}
                </p>
                <p className="mb-0 mt-1 text-sm text-ink-soft">
                  {item.user.hoTen} ({item.user.email}) ·{" "}
                  {Number(item.amount).toLocaleString("vi-VN")} ₫ ·{" "}
                  {item.status}
                </p>
                <p className="mb-0 mt-1 text-xs text-ink-soft">
                  Hạn:{" "}
                  {item.deadline
                    ? new Date(item.deadline).toLocaleString("vi-VN")
                    : "—"}{" "}
                  · Phiên: {item.sessionId ?? "thiếu mã"}
                </p>
              </div>
              <button
                type="button"
                disabled={!item.sessionId || busy === key}
                onClick={() => void reconcile(item)}
                className="min-h-10 rounded-lg bg-pine px-4 font-bold text-white disabled:opacity-50"
              >
                {busy === key ? "Đang đối soát…" : "Đối soát & tạo refund"}
              </button>
            </article>
          );
        })
      )}
    </section>
  );
}

export function AdminTransactionsPage({
  route,
  navigate,
}: {
  route: Tab;
  navigate: (path: AdminPath) => void;
}) {
  const tab = route;

  return (
    <main className="grid min-w-0 gap-5">
      <header className="rounded-2xl border border-line bg-gradient-to-br from-surface to-paper-deep p-5 shadow-sm sm:p-7">
        <p className="m-0 text-xs font-extrabold uppercase tracking-[.16em] text-ink-soft">
          Vận hành · Admin
        </p>
        <h1 className="mb-0 mt-2 font-body text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
          Giao dịch
        </h1>
        <p className="mb-0 mt-2 max-w-2xl text-sm text-ink-soft">
          Tra cứu đơn hàng, thanh toán và yêu cầu hoàn tiền trên cùng một không
          gian quản lý.
        </p>
      </header>
      <nav
        aria-label="Phân hệ giao dịch"
        className="flex gap-2 overflow-x-auto border-b border-line"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => navigate(item.path)}
            className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-bold transition ${tab === item.id ? "border-pine text-pine" : "border-transparent text-ink-soft hover:text-pine"}`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div
        key={tab}
        className="min-w-0 animate-[transaction-enter_.22s_ease-out] motion-reduce:animate-none"
      >
        {tab === "orders" ? (
          <AdminOrdersPage navigate={navigate} />
        ) : tab === "payments" ? (
          <AdminPaymentsPage />
        ) : tab === "recovery" ? (
          <PaymentRecoveryQueue />
        ) : (
          <RefundAdminPage />
        )}
      </div>
      <style>{`@keyframes transaction-enter{from{opacity:.45;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </main>
  );
}
