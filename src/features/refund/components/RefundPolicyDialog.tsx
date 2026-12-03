import { useEffect, useRef, type RefObject } from "react";
import { CalendarCheck2, Clock3, RotateCcw, X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
};

const sections = [
  {
    number: "01",
    title: "Điều kiện hoàn tiền",
    Icon: CalendarCheck2,
    points: [
      "Người mua được phép yêu cầu hoàn tiền trong thời gian bán vé của sự kiện.",
      "Yêu cầu hoàn tiền chỉ được tiếp nhận khi sự kiện chưa bắt đầu.",
      "Vé đã check-in, đã sử dụng hoặc đã chuyển nhượng không đủ điều kiện hoàn tiền thông thường.",
    ],
  },
  {
    number: "02",
    title: "Thời hạn hoàn tiền",
    Icon: Clock3,
    points: [
      "Khi thời gian bán vé kết thúc, hệ thống ngừng tiếp nhận yêu cầu hoàn tiền thông thường.",
      "Khi sự kiện đã bắt đầu, người mua không thể yêu cầu hoàn tiền theo chính sách thông thường.",
    ],
  },
  {
    number: "03",
    title: "Quy trình hoàn tiền",
    Icon: RotateCcw,
    points: [
      "Người mua gửi yêu cầu hoàn tiền từ trang quản lý đơn hàng.",
      "Yêu cầu được kiểm tra và phê duyệt trước khi thực hiện.",
      "Tiền được hoàn về phương thức thanh toán ban đầu.",
      "Thời gian nhận tiền phụ thuộc vào đơn vị cung cấp dịch vụ thanh toán.",
    ],
  },
] as const;

export function RefundPolicyDialog({ open, onClose, returnFocus }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = returnFocus.current;
    closeRef.current?.focus();

    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", keydown);
    return () => {
      window.removeEventListener("keydown", keydown);
      trigger?.focus();
    };
  }, [onClose, open, returnFocus]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-pine/65 p-3 backdrop-blur-[2px] sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        className="flex max-h-[min(90dvh,54rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-line bg-paper shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="refund-policy-title"
        aria-describedby="refund-policy-intro"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-8 sm:py-6">
          <div>
            <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-coral-dark">
              HỖ TRỢ THANH TOÁN
            </p>
            <h2
              id="refund-policy-title"
              className="mt-2 mb-0 font-body text-3xl font-extrabold tracking-[-0.07em] text-pine sm:text-4xl"
            >
              Chính sách hoàn tiền
            </h2>
          </div>
          <button
            ref={closeRef}
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-md border border-line text-ink-soft transition-colors hover:bg-paper-deep hover:text-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep"
            type="button"
            aria-label="Đóng chính sách hoàn tiền"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="overflow-y-auto overscroll-contain px-5 py-5 sm:px-8 sm:py-7">
          <p
            id="refund-policy-intro"
            className="mb-6 rounded-lg border border-blue-deep/10 bg-blue-deep/[0.04] px-4 py-3 text-sm leading-6 text-ink-soft sm:text-base"
          >
            Vui lòng đọc kỹ chính sách hoàn tiền trước khi đặt mua vé sự kiện.
          </p>

          <div className="divide-y divide-line">
            {sections.map(({ number, title, Icon, points }) => (
              <section key={number} className="py-5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-pine text-mint">
                    <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="m-0 text-xs font-extrabold tracking-[0.1em] text-coral-dark">
                      {number}
                    </p>
                    <h3 className="mt-0.5 mb-0 text-lg font-extrabold text-pine sm:text-xl">
                      {title}
                    </h3>
                  </div>
                </div>
                <ul className="mt-4 mb-0 grid gap-3 pl-5 text-sm leading-6 text-ink-soft marker:text-coral sm:pl-[3.5rem] sm:text-base">
                  {points.map((point) => (
                    <li key={point} className="pl-1">
                      {point}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <footer className="shrink-0 border-t border-line bg-paper px-5 py-4 sm:px-8">
          <button
            className="min-h-12 w-full rounded-md bg-coral px-5 text-sm font-extrabold text-paper transition-colors hover:bg-coral-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-dark sm:ml-auto sm:block sm:w-auto sm:min-w-36"
            type="button"
            onClick={onClose}
          >
            Đã hiểu
          </button>
        </footer>
      </section>
    </div>
  );
}
