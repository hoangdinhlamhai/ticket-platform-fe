import axiosClient from "../../../../api/axiosClient.ts";
import type {
  AdminRefundListResponse,
  AdminRefundResponse,
  AdminRefundStatus,
} from "../types/admin-refund.ts";

export type AdminRefundQuery = {
  status?: AdminRefundStatus;
  page?: number;
  pageSize?: number;
};

export type PaymentRecoveryItem = {
  source: "ORDER" | "RESALE";
  id: string;
  amount: number | string;
  status: string;
  deadline: string | null;
  user: { hoTen: string; email: string };
  event: string;
  sessionId: string | null;
};

export const findPaymentRecoveryItems = () =>
  axiosClient.get<{ items: PaymentRecoveryItem[] }>(
    "/admin/refunds/payment-recovery",
  );

export const createRecoveryRefund = (
  source: PaymentRecoveryItem["source"],
  id: string,
) =>
  axiosClient.post<{
    outcome: string;
    refundId?: string;
    providerStatus?: string;
  }>(`/admin/refunds/payment-recovery/${source}/${encodeURIComponent(id)}`, {});

export const findRefunds = (params: AdminRefundQuery = {}) =>
  axiosClient.get<AdminRefundListResponse>("/admin/refunds", { params });

export const findRefundById = (id: string) =>
  axiosClient.get<AdminRefundResponse>(
    `/admin/refunds/${encodeURIComponent(id)}`,
  );

export const decideRefund = (
  id: string,
  decision: "APPROVED" | "REJECTED",
  reason?: string,
) =>
  axiosClient.post<AdminRefundResponse>(
    `/admin/refunds/${encodeURIComponent(id)}/decision`,
    { decision, ...(reason?.trim() ? { reason: reason.trim() } : {}) },
  );

export const retryRefund = (id: string) =>
  axiosClient.post<AdminRefundResponse>(
    `/admin/refunds/${encodeURIComponent(id)}/retry`,
    {},
  );
