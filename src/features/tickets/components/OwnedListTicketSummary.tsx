import type { MouseEvent } from "react";
import {
  ArrowUpRightIcon,
  CalendarIcon,
  PinIcon,
  TicketIcon,
} from "../../../components/icons/TicketlyIcons";
import type { OwnedTicket } from "../types/ticket";

type Props = {
  isLoading: boolean;
  tickets: readonly OwnedTicket[];
  filteredTickets: readonly OwnedTicket[];
  ticketStatuses: readonly string[];
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  onTicketAction: (
    ticket: OwnedTicket,
    event: MouseEvent<HTMLAnchorElement>,
  ) => void;
  onSell?: (ticket: OwnedTicket) => void;
};
function getStatusClass(status: OwnedTicket["status"]) {
  return status === "Sẵn sàng check-in"
    ? "border-success/50 bg-mint text-success"
    : "border-blue/50 bg-paper text-blue-deep";
}
function resaleLabel(ticket: OwnedTicket) {
  if (ticket.source === "resale")
    return "Mua từ chợ resale · Không thể bán lại";
  if (ticket.resaleStatus === "listed") return "Đang đăng bán";
  if (ticket.resaleStatus === "sold") return "Đã bán";
  return null;
}

export function OwnedListTicketSummary({
  isLoading,
  onSell,
  onTicketAction,
  tickets,
  filteredTickets,
  ticketStatuses,
  statusFilter,
  onStatusFilterChange,
}: Props) {
  return (
    <section
      className="bg-paper-deep py-[clamp(3.5rem,7vw,6.5rem)]"
      aria-labelledby="owned-tickets-title"
    >
      <div className="attendee-container grid grid-cols-[minmax(16rem,0.66fr)_minmax(0,1.34fr)] items-start gap-8 max-[1100px]:block">
        <div className="relative overflow-hidden rounded-lg bg-pine p-6 text-paper max-[1100px]:mb-10">
          <div
            className="absolute -top-12 -right-10 h-40 w-40 rounded-full border-[1.15rem] border-poster-yellow"
            aria-hidden="true"
          />
          <TicketIcon className="relative h-11 w-11 text-mint" />
          <p className="relative mt-12 text-xs font-extrabold tracking-[0.11em] text-mint">
            VÉ CỦA BẠN
          </p>
          <strong className="relative mt-2 block font-body text-[clamp(4.5rem,9vw,7.5rem)] leading-[0.7] font-extrabold tracking-[-0.12em]">
            {isLoading ? "…" : tickets.length}
          </strong>
          <p className="relative mt-3 max-w-52 leading-[1.55] text-story-copy">
            Các vé đã thanh toán được lưu tại đây.
          </p>
          <span className="relative mt-10 inline-block rounded-sm border border-mint/60 px-2 py-1 text-xs font-extrabold text-mint">
            VÉ ĐÃ PHÁT HÀNH
          </span>
        </div>
        <div>
          <header className="border-b border-line pb-5">
            <p className="text-xs font-extrabold tracking-[0.11em] text-coral-dark">
              ĐỪNG BỎ LỠ LỊCH HẸN
            </p>
            <h1
              id="owned-tickets-title"
              className="mt-2 font-body text-[clamp(2.35rem,4vw,4.1rem)] leading-[0.84] font-extrabold tracking-[-0.09em]"
            >
              Vé đã thuộc về bạn.
            </h1>
          </header>
          <label className="mt-5 flex items-center gap-3 text-sm font-bold">
            Lọc theo trạng thái
            <select
              className="min-h-10 rounded-md border border-line bg-surface px-3"
              value={statusFilter}
              onChange={(event) => onStatusFilterChange(event.target.value)}
            >
              <option value="ALL">Tất cả trạng thái ({tickets.length})</option>
              {ticketStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-5 space-y-4">
            {isLoading ? (
              <p
                className="rounded-lg border border-line/70 bg-surface p-6 text-center text-ink-soft"
                aria-live="polite"
                aria-busy="true"
              >
                Đang tải vé của bạn…
              </p>
            ) : filteredTickets.length === 0 ? (
              <p className="rounded-lg border border-line/70 bg-surface p-6 text-center text-ink-soft">
                Không có vé nào ở trạng thái này.
              </p>
            ) : (
              filteredTickets.map((ticket) => {
                const listingStatus = resaleLabel(ticket);
                return (
                  <article
                    key={ticket.id}
                    className="rounded-lg border border-line/70 bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`inline-flex rounded-sm border px-2 py-1 text-xs font-extrabold ${getStatusClass(ticket.status)}`}
                          >
                            {ticket.ticketStatus}
                          </span>
                          {listingStatus && (
                            <span className="rounded-sm border border-coral/40 bg-paper-deep px-2 py-1 text-xs font-extrabold text-coral-dark">
                              {listingStatus}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-3 font-body text-[1.65rem] font-extrabold tracking-[-0.07em]">
                          {ticket.eventTitle}
                        </h2>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          className="flex min-h-11 items-center gap-2 rounded-md border border-blue-deep/60 px-3 text-sm font-extrabold text-blue-deep no-underline hover:bg-blue hover:text-paper"
                          href={`/tickets/${ticket.id}`}
                          onClick={(event) => onTicketAction(ticket, event)}
                        >
                          Xem vé
                          <ArrowUpRightIcon className="h-4 w-4" />
                        </a>
                        {onSell &&
                          ticket.resaleStatus === "eligible" &&
                          ticket.credentialStatus !== "revoked" && (
                            <button
                              className="min-h-11 rounded-md bg-coral px-3 text-sm font-extrabold text-paper"
                              type="button"
                              onClick={() => onSell(ticket)}
                            >
                              Bán lại vé
                            </button>
                          )}
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line/70 pt-3 text-sm text-ink-soft mobile:grid-cols-1">
                      <p className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4 text-blue-deep" />
                        {ticket.date}
                      </p>
                      <p className="flex items-start gap-2">
                        <PinIcon className="h-4 w-4 text-blue-deep" />
                        {ticket.venue}
                      </p>
                    </div>
                    <p className="mt-3 text-sm font-bold">
                      {ticket.ticketType}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
