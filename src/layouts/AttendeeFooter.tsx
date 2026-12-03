import type { MouseEvent } from "react";
import { TicketlyMark } from "../components/icons/TicketlyIcons";
import type { AttendeePath } from "../routes/attendee-route";
import { shouldUseClientNavigation } from "../routes/client-navigation";

type AttendeeFooterProps = {
  onNavigate: (path: AttendeePath) => void;
};

const footerLinkClassName =
  "inline-flex min-h-10 items-center text-sm text-paper/75 no-underline transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-poster-yellow";

export function AttendeeFooter({ onNavigate }: AttendeeFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-pine text-paper">
      <div className="attendee-container grid gap-10 py-12 sm:grid-cols-[1.5fr_1fr_1fr] sm:gap-8 sm:py-14">
        <div className="max-w-sm">
          <a
            className="inline-flex min-h-11 items-center gap-2 text-paper no-underline"
            href="/"
            onClick={(event) => {
              if (!shouldUseClientNavigation(event)) return;
              event.preventDefault();
              onNavigate("/");
            }}
          >
            <TicketlyMark className="h-9 w-9 text-coral" />
            <span className="font-body text-2xl font-extrabold tracking-[-0.08em]">
              Ticketly
            </span>
          </a>
          <p className="mt-4 text-sm leading-6 text-paper/75">
            Tìm sự kiện bạn yêu thích, chọn vé và lưu lại những trải nghiệm đáng
            nhớ.
          </p>
        </div>

        <nav className="flex flex-col items-start" aria-label="Khám phá">
          <h2 className="mb-2 text-xs font-extrabold tracking-[0.12em] text-poster-yellow">
            KHÁM PHÁ
          </h2>
          <a
            className={footerLinkClassName}
            href="/"
            onClick={(event) => navigate(event, "/")}
          >
            Sự kiện
          </a>
          <a
            className={footerLinkClassName}
            href="/saved-events"
            onClick={(event) => navigate(event, "/saved-events")}
          >
            Sự kiện đã lưu
          </a>
          <a
            className={footerLinkClassName}
            href="/resale"
            onClick={(event) => navigate(event, "/resale")}
          >
            Chợ vé
          </a>
        </nav>

        <nav className="flex flex-col items-start" aria-label="Tài khoản">
          <h2 className="mb-2 text-xs font-extrabold tracking-[0.12em] text-poster-yellow">
            TÀI KHOẢN
          </h2>
          <a
            className={footerLinkClassName}
            href="/tickets"
            onClick={(event) => navigate(event, "/tickets")}
          >
            Vé của tôi
          </a>
          <a
            className={footerLinkClassName}
            href="/orders"
            onClick={(event) => navigate(event, "/orders")}
          >
            Đơn hàng
          </a>
          <a
            className={footerLinkClassName}
            href="/profile"
            onClick={(event) => navigate(event, "/profile")}
          >
            Hồ sơ
          </a>
        </nav>
      </div>

      <div className="border-t border-paper/15">
        <div className="attendee-container flex flex-col gap-2 py-5 text-xs leading-5 text-paper/65 sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} Ticketly. Bảo lưu mọi quyền.</span>
          <span>Một số tính năng giao dịch hiện đang ở chế độ minh họa.</span>
        </div>
      </div>
    </footer>
  );

  function navigate(event: MouseEvent<HTMLAnchorElement>, path: AttendeePath) {
    if (!shouldUseClientNavigation(event)) return;
    event.preventDefault();
    onNavigate(path);
  }
}
