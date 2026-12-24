import axiosClient from "../../../api/axiosClient.ts";

export const correctPayoutBank = (
  eventId: string,
  data: { accountHolder: string; accountNumber: string; bankCode: string },
) =>
  axiosClient.post(
    `/events/${encodeURIComponent(eventId)}/payout-bank-correction`,
    data,
  );
import type {
  OrganizerFinanceFilters,
  OrganizerFinancePage,
  OrganizerFinancePayout,
  OrganizerFinancePayoutResponse,
  OrganizerFinanceQuery,
  OrganizerFinanceRefund,
  OrganizerFinanceRefundResponse,
  OrganizerFinanceSummaryResponse,
} from "../types/organizer-finance.ts";

export const findSummary = (params: OrganizerFinanceFilters) =>
  axiosClient.get<OrganizerFinanceSummaryResponse>(
    "/organizer/finance/summary",
    { params },
  );

export const findRefunds = (params: OrganizerFinanceQuery) =>
  axiosClient.get<OrganizerFinancePage<OrganizerFinanceRefund>>(
    "/organizer/finance/refunds",
    { params },
  );

export const findRefundById = (id: string) =>
  axiosClient.get<OrganizerFinanceRefundResponse>(
    `/organizer/finance/refunds/${encodeURIComponent(id)}`,
  );

export const findPayouts = (params: OrganizerFinanceQuery) =>
  axiosClient.get<OrganizerFinancePage<OrganizerFinancePayout>>(
    "/organizer/finance/payouts",
    { params },
  );

export const findPayoutById = (id: string) =>
  axiosClient.get<OrganizerFinancePayoutResponse>(
    `/organizer/finance/payouts/${encodeURIComponent(id)}`,
  );
