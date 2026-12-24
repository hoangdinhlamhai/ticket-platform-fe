import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  CircleCheck,
  Clock3,
  Landmark,
  ReceiptText,
  RotateCcw,
} from "lucide-react";
import { AdminDataTable } from "../../admin/components/AdminDataTable.tsx";
import { findMine as findOwnedEvents } from "../../events/api/eventApi.ts";
import {
  findPayouts,
  findRefunds,
  findSummary,
} from "../api/organizerFinanceApi.ts";
import { OrganizerFinanceDetailDialog } from "../components/OrganizerFinanceDetailDialog.tsx";
import {
  EmptyState,
  Panel,
  RetryState,
} from "../components/OrganizerDashboardPrimitives.tsx";
import { OrganizerPageHeader } from "../components/OrganizerPageHeader.tsx";
import { OrganizerStatusBadge } from "../components/OrganizerStatusBadge.tsx";
import {
  financeDateRange,
  financeStatusPresentation,
  formatFinanceDate,
  formatFinanceMoney,
} from "../helpers/organizer-finance-presentation.ts";
import type {
  OrganizerFinanceEvent,
  OrganizerFinanceFilters,
  OrganizerFinancePayout,
  OrganizerFinanceRefund,
  OrganizerFinanceSummary,
} from "../types/organizer-finance.ts";

type Resource<T> = {
  readonly data: T | null;
  readonly error: boolean;
  readonly key: string | null;
};
type SelectedDetail = {
  readonly kind: "refund" | "payout";
  readonly id: string;
};
const PAGE_SIZE = 10;
const emptyResource = <T,>(): Resource<T> => ({
  data: null,
  error: false,
  key: null,
});
const refundStatusOptions = [
  ["", "Tất cả trạng thái"],
  ["PENDING", "Chờ xử lý"],
  ["PROCESSING", "Đang xử lý"],
  ["SUCCEEDED", "Đã hoàn tiền"],
  ["FAILED", "Thất bại"],
  ["REJECTED", "Bị từ chối"],
] as const;
const payoutStatusOptions = [
  ["", "Tất cả trạng thái"],
  ["HOLDING", "Đang giữ"],
  ["PENDING_APPROVAL", "Chờ duyệt"],
  ["PROCESSING", "Đang xử lý"],
  ["COMPLETED", "Đã chi trả"],
  ["FAILED", "Thất bại"],
  ["REJECTED", "Bị từ chối"],
] as const;

export function OrganizerFinancePage() {
  const [events, setEvents] = useState<readonly OrganizerFinanceEvent[]>([]);
  const [eventsError, setEventsError] = useState(false);
  const [eventId, setEventId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [refundStatus, setRefundStatus] = useState("");
  const [payoutStatus, setPayoutStatus] = useState("");
  const [refundPage, setRefundPage] = useState(1);
  const [payoutPage, setPayoutPage] = useState(1);
  const [summaryRetry, setSummaryRetry] = useState(0);
  const [refundRetry, setRefundRetry] = useState(0);
  const [payoutRetry, setPayoutRetry] = useState(0);
  const [eventsRetry, setEventsRetry] = useState(0);
  const [summary, setSummary] =
    useState<Resource<OrganizerFinanceSummary>>(emptyResource);
  const [refunds, setRefunds] =
    useState<Resource<readonly OrganizerFinanceRefund[]>>(emptyResource);
  const [refundTotal, setRefundTotal] = useState(0);
  const [payouts, setPayouts] =
    useState<Resource<readonly OrganizerFinancePayout[]>>(emptyResource);
  const [payoutTotal, setPayoutTotal] = useState(0);
  const [selectedDetail, setSelectedDetail] = useState<SelectedDetail | null>(
    null,
  );

  const dateError = Boolean(from && to && from > to);
  const dateRange = useMemo(() => financeDateRange(from, to), [from, to]);
  const filterParams = useMemo<OrganizerFinanceFilters>(
    () => ({ ...(eventId ? { eventId } : {}), ...dateRange }),
    [dateRange, eventId],
  );
  const summaryRequestKey = JSON.stringify([filterParams, summaryRetry]);
  const refundRequestKey = JSON.stringify([
    filterParams,
    refundStatus,
    refundPage,
    refundRetry,
  ]);
  const payoutRequestKey = JSON.stringify([
    filterParams,
    payoutStatus,
    payoutPage,
    payoutRetry,
  ]);

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      try {
        const { data } = await findOwnedEvents();
        if (active) {
          setEvents(
            data.events.map((event) => ({ id: event.id, title: event.title })),
          );
          setEventsError(false);
        }
      } catch {
        if (active) setEventsError(true);
      }
    }
    void loadEvents();
    return () => {
      active = false;
    };
  }, [eventsRetry]);

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      try {
        const { data } = await findSummary(filterParams);
        if (active)
          setSummary({
            data: data.summary,
            error: false,
            key: summaryRequestKey,
          });
      } catch {
        if (active)
          setSummary({ data: null, error: true, key: summaryRequestKey });
      }
    }
    void loadSummary();
    return () => {
      active = false;
    };
  }, [filterParams, summaryRequestKey]);

  useEffect(() => {
    let active = true;
    async function loadRefunds() {
      try {
        const { data } = await findRefunds({
          ...filterParams,
          ...(refundStatus ? { status: refundStatus } : {}),
          page: refundPage,
          pageSize: PAGE_SIZE,
        });
        if (active) {
          setRefunds({
            data: data.refunds,
            error: false,
            key: refundRequestKey,
          });
          setRefundTotal(data.total);
        }
      } catch {
        if (active)
          setRefunds({ data: null, error: true, key: refundRequestKey });
      }
    }
    void loadRefunds();
    return () => {
      active = false;
    };
  }, [filterParams, refundPage, refundRequestKey, refundStatus]);

  useEffect(() => {
    let active = true;
    async function loadPayouts() {
      try {
        const { data } = await findPayouts({
          ...filterParams,
          ...(payoutStatus ? { status: payoutStatus } : {}),
          page: payoutPage,
          pageSize: PAGE_SIZE,
        });
        if (active) {
          setPayouts({
            data: data.payouts,
            error: false,
            key: payoutRequestKey,
          });
          setPayoutTotal(data.total);
        }
      } catch {
        if (active)
          setPayouts({ data: null, error: true, key: payoutRequestKey });
      }
    }
    void loadPayouts();
    return () => {
      active = false;
    };
  }, [filterParams, payoutPage, payoutRequestKey, payoutStatus]);

  const resetFilters = () => {
    setEventId("");
    setFrom("");
    setTo("");
    setRefundStatus("");
    setPayoutStatus("");
    setRefundPage(1);
    setPayoutPage(1);
  };
  const summaryData = summary.data;
  const metrics = summaryData
    ? ([
        {
          label: "Tổng thu đã thanh toán",
          value: summaryData.paidGrossAmount,
          detail: `${summaryData.paidPaymentCount.toLocaleString("vi-VN")} giao dịch thành công`,
          icon: Banknote,
        },
        {
          label: "Hoàn tiền thành công",
          value: summaryData.successfulRefundAmount,
          detail: `${summaryData.successfulRefundCount.toLocaleString("vi-VN")} yêu cầu đã hoàn`,
          icon: RotateCcw,
        },
        {
          label: "Phí trên payout đã tạo",
          value:
            Number(summaryData.platformFees) + Number(summaryData.paymentFees),
          detail: `Nền tảng ${formatFinanceMoney(summaryData.platformFees)} · thanh toán ${formatFinanceMoney(summaryData.paymentFees)}`,
          icon: ReceiptText,
        },
        {
          label: "Tổng tiền payout đã tạo",
          value: summaryData.netPayout,
          detail: `${(summaryData.pendingPayoutCount + summaryData.completedPayoutCount).toLocaleString("vi-VN")} khoản đối soát`,
          icon: Landmark,
        },
        {
          label: "Payout chưa hoàn tất",
          value: summaryData.pendingPayoutAmount,
          detail: `${summaryData.pendingPayoutCount.toLocaleString("vi-VN")} khoản đang chờ xử lý`,
          icon: Clock3,
        },
        {
          label: "Đã chi trả",
          value: summaryData.completedPayoutAmount,
          detail: `${summaryData.completedPayoutCount.toLocaleString("vi-VN")} khoản hoàn tất`,
          icon: CircleCheck,
        },
      ] as const)
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <OrganizerPageHeader eyebrow="TÀI CHÍNH TỔ CHỨC" title="Tài chính">
        <p>
          {/* Số liệu từ giao dịch và bản đối soát đã lưu. Trang này chỉ xem, không
          xử lý hoàn tiền hoặc chuyển tiền. */}
        </p>
      </OrganizerPageHeader>

      <Panel
        title="Tổng quan tài chính"
        subtitle="Doanh thu theo thanh toán thành công; phí và payout theo bản đối soát đã lưu."
      >
        {summary.key !== summaryRequestKey ? (
          <div
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
            aria-busy="true"
            aria-label="Đang tải tổng quan tài chính"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div
                className="h-24 animate-pulse rounded-lg bg-paper-deep"
                key={index}
              />
            ))}
          </div>
        ) : summary.error ? (
          <RetryState
            message="Không tải được tổng quan tài chính."
            retry={() => setSummaryRetry((value) => value + 1)}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {metrics.map(({ label, value, detail, icon: Icon }) => (
                <article
                  className="group min-h-36 min-w-0 rounded-xl border border-line bg-surface p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue hover:shadow-md sm:p-5"
                  key={label}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-ink-soft">
                      {label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper-deep text-blue-deep"
                    >
                      <Icon className="size-5" strokeWidth={1.8} />
                    </span>
                  </span>
                  <strong className="mt-3 block truncate text-2xl font-extrabold text-pine sm:text-3xl">
                    {formatFinanceMoney(value)}
                  </strong>
                  <span className="mt-1 block text-xs text-ink-soft">
                    {detail}
                  </span>
                </article>
              ))}
            </div>
          </>
        )}
      </Panel>
      <section
        className="w-full max-w-full rounded-xl border border-line bg-surface p-4 shadow-sm"
        aria-label="Bộ lọc tài chính"
      >
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(16rem,1.4fr)_repeat(2,minmax(12rem,1fr))_auto]">
          <label className="grid min-w-0 gap-1 text-sm font-bold">
            Sự kiện
            <select
              className="min-h-11 w-full min-w-0 rounded-md border border-line bg-surface px-3 font-normal"
              value={eventId}
              onChange={(event) => {
                setEventId(event.target.value);
                setRefundPage(1);
                setPayoutPage(1);
              }}
            >
              <option value="">Tất cả sự kiện</option>
              {events.map((event) => (
                <option value={event.id} key={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-bold">
            Từ ngày
            <input
              className="min-h-11 w-full min-w-0 rounded-md border border-line bg-surface px-3 font-normal"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setRefundPage(1);
                setPayoutPage(1);
              }}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-bold">
            Đến ngày
            <input
              className="min-h-11 w-full min-w-0 rounded-md border border-line bg-surface px-3 font-normal"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setRefundPage(1);
                setPayoutPage(1);
              }}
            />
          </label>
          <button
            type="button"
            className="min-h-11 w-full rounded-md border border-line px-4 font-bold hover:bg-paper/60 xl:w-auto"
            onClick={resetFilters}
          >
            Xóa bộ lọc
          </button>
        </div>
        <p className="mb-0 mt-2 text-xs text-ink-soft sm:text-right">
          Khoảng ngày dựa trên lúc thanh toán, cập nhật hoàn tiền và ngày tạo
          payout.
        </p>
        {eventsError && (
          <p role="alert" className="mb-0 mt-2 text-sm text-error">
            Không tải được danh sách sự kiện.
            <button
              type="button"
              className="ml-2 underline"
              onClick={() => setEventsRetry((value) => value + 1)}
            >
              Thử lại
            </button>
          </p>
        )}
        {from && !to && (
          <p className="mb-0 mt-2 text-sm text-ink-soft">
            Chọn ngày kết thúc để áp dụng bộ lọc thời gian.
          </p>
        )}
        {to && !from && (
          <p className="mb-0 mt-2 text-sm text-ink-soft">
            Chọn ngày bắt đầu để áp dụng bộ lọc thời gian.
          </p>
        )}
        {dateError && (
          <p role="alert" className="mb-0 mt-2 text-sm text-error">
            Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.
          </p>
        )}
      </section>

      <Panel
        title="Hoàn tiền"
        subtitle="Hoàn tiền từ đơn vé sự kiện; refund resale không thuộc sổ đối soát của ban tổ chức."
        action={
          <select
            className="min-h-10 max-w-full rounded-md border border-line bg-surface px-3 text-sm"
            aria-label="Lọc trạng thái hoàn tiền"
            value={refundStatus}
            onChange={(event) => {
              setRefundStatus(event.target.value);
              setRefundPage(1);
            }}
          >
            {refundStatusOptions.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        }
      >
        {refunds.key !== refundRequestKey ? (
          <ListSkeleton label="Đang tải danh sách hoàn tiền" />
        ) : refunds.error ? (
          <RetryState
            message="Không tải được danh sách hoàn tiền."
            retry={() => setRefundRetry((value) => value + 1)}
          />
        ) : refunds.data?.length ? (
          <>
            <AdminDataTable
              label="Danh sách hoàn tiền"
              headers={[
                "Sự kiện / mã đơn",
                "Số tiền hoàn",
                "Cập nhật",
                "Trạng thái",
              ]}
              rows={refunds.data.map((refund) => {
                const status = financeStatusPresentation(refund.status);
                return {
                  key: refund.id,
                  cells: [
                    <span key="event">
                      <strong className="block">
                        {refund.order?.event.title ??
                          "Sự kiện không còn khả dụng"}
                      </strong>
                      <span className="block text-xs text-ink-soft">
                        Đơn {refund.orderId ?? "không rõ"}
                      </span>
                    </span>,
                    <strong key="amount">
                      {formatFinanceMoney(refund.amount)}
                    </strong>,
                    formatFinanceDate(refund.updatedAt),
                    <OrganizerStatusBadge
                      key="status"
                      label={status.label}
                      tone={status.tone}
                    />,
                  ],
                  openLabel: "Xem chi tiết",
                  onOpen: () =>
                    setSelectedDetail({ kind: "refund", id: refund.id }),
                };
              })}
            />
            <Pagination
              page={refundPage}
              pageSize={PAGE_SIZE}
              total={refundTotal}
              onChange={setRefundPage}
            />
          </>
        ) : (
          <EmptyState
            title="Chưa có khoản hoàn tiền"
            detail="Các yêu cầu hoàn tiền của đơn vé sự kiện sẽ hiển thị tại đây."
          />
        )}
      </Panel>

      <Panel
        title="Lịch sử payout"
        subtitle="Chi tiết theo từng sự kiện dựa trên bản đối soát payout đã lưu."
        action={
          <select
            className="min-h-10 max-w-full rounded-md border border-line bg-surface px-3 text-sm"
            aria-label="Lọc trạng thái payout"
            value={payoutStatus}
            onChange={(event) => {
              setPayoutStatus(event.target.value);
              setPayoutPage(1);
            }}
          >
            {payoutStatusOptions.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        }
      >
        {payouts.key !== payoutRequestKey ? (
          <ListSkeleton label="Đang tải lịch sử payout" />
        ) : payouts.error ? (
          <RetryState
            message="Không tải được lịch sử payout."
            retry={() => setPayoutRetry((value) => value + 1)}
          />
        ) : payouts.data?.length ? (
          <>
            <AdminDataTable
              label="Lịch sử payout"
              headers={[
                "Sự kiện",
                "Số tiền",
                "Ngày tạo",
                "Ngày hoàn tất",
                "Trạng thái",
              ]}
              rows={payouts.data.map((payout) => {
                const status = financeStatusPresentation(payout.status);
                return {
                  key: payout.id,
                  cells: [
                    <span key="event">
                      <strong>{payout.event.title}</strong>
                      {payout.canCorrectBank && (
                        <small className="block text-error">
                          {payout.bankCorrectionSubmitted
                            ? "Đã sửa ngân hàng, chờ Admin gửi lại"
                            : payout.failureReason}
                        </small>
                      )}
                    </span>,
                    <strong key="amount">
                      {formatFinanceMoney(payout.amount)}
                    </strong>,
                    formatFinanceDate(payout.createdAt),
                    formatFinanceDate(payout.completedAt),
                    <OrganizerStatusBadge
                      key="status"
                      label={status.label}
                      tone={status.tone}
                    />,
                  ],
                  openLabel: "Xem chi tiết",
                  onOpen: () =>
                    setSelectedDetail({ kind: "payout", id: payout.id }),
                };
              })}
            />
            <Pagination
              page={payoutPage}
              pageSize={PAGE_SIZE}
              total={payoutTotal}
              onChange={setPayoutPage}
            />
          </>
        ) : (
          <EmptyState
            title="Chưa có payout"
            detail="Các khoản payout được tạo sau khi sự kiện đủ điều kiện đối soát sẽ xuất hiện tại đây."
          />
        )}
      </Panel>

      {selectedDetail && (
        <OrganizerFinanceDetailDialog
          kind={selectedDetail.kind}
          id={selectedDetail.id}
          onUpdated={() => setPayoutRetry((value) => value + 1)}
          onClose={() => setSelectedDetail(null)}
        />
      )}
    </div>
  );
}

function ListSkeleton({ label }: { readonly label: string }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label={label}>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          className="h-16 animate-pulse rounded-lg bg-paper-deep"
          key={index}
        />
      ))}
    </div>
  );
}

function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages < 2) return null;
  return (
    <nav
      className="mt-4 flex items-center justify-between gap-3"
      aria-label="Phân trang giao dịch"
    >
      <button
        type="button"
        className="min-h-10 rounded-md border border-line px-3 font-bold disabled:opacity-50"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Trước
      </button>
      <span className="text-sm text-ink-soft">
        Trang {page} / {pages} · {total.toLocaleString("vi-VN")} giao dịch
      </span>
      <button
        type="button"
        className="min-h-10 rounded-md border border-line px-3 font-bold disabled:opacity-50"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Sau
      </button>
    </nav>
  );
}
