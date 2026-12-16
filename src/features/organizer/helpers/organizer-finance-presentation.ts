export type FinanceStatusTone = "blue" | "coral" | "mint" | "neutral";
export type FinanceStatusPresentation = {
  readonly label: string;
  readonly tone: FinanceStatusTone;
};

const statusLabels: Readonly<Record<string, FinanceStatusPresentation>> = {
  PENDING: { label: "Chờ xử lý", tone: "blue" },
  PROCESSING: { label: "Đang xử lý", tone: "blue" },
  SUCCEEDED: { label: "Đã hoàn tiền", tone: "mint" },
  FAILED: { label: "Thất bại", tone: "coral" },
  REJECTED: { label: "Bị từ chối", tone: "coral" },
  PENDING_APPROVAL: { label: "Chờ duyệt", tone: "blue" },
  HOLDING: { label: "Đang giữ", tone: "neutral" },
  COMPLETED: { label: "Đã chi trả", tone: "mint" },
};

export const financeStatusPresentation = (status: string) =>
  statusLabels[status] ?? { label: status, tone: "neutral" as const };

export const formatFinanceMoney = (value: number | string | null) =>
  `${Number(value ?? 0).toLocaleString("vi-VN")}đ`;

export const formatFinanceDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "Chưa có thông tin";

export const financeDateRange = (from: string, to: string) => {
  if (!from || !to) return {};
  const fromParts = from.split("-").map(Number);
  const toParts = to.split("-").map(Number);
  const startAt = new Date(fromParts[0], fromParts[1] - 1, fromParts[2]);
  const endAt = new Date(
    toParts[0],
    toParts[1] - 1,
    toParts[2],
    23,
    59,
    59,
    999,
  );
  return { from: startAt.toISOString(), to: endAt.toISOString() };
};
