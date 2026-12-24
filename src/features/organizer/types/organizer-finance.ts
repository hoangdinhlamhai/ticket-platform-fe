export type OrganizerFinanceMoney = number | string;

export type OrganizerFinanceFilters = {
  readonly eventId?: string;
  readonly from?: string;
  readonly to?: string;
};

export type OrganizerFinanceQuery = OrganizerFinanceFilters & {
  readonly status?: string;
  readonly page?: number;
  readonly pageSize?: number;
};

export type OrganizerFinanceSummary = {
  readonly paidGrossAmount: OrganizerFinanceMoney;
  readonly paidPaymentCount: number;
  readonly successfulRefundAmount: OrganizerFinanceMoney;
  readonly successfulRefundCount: number;
  readonly netPayout: OrganizerFinanceMoney;
  readonly grossSettlement: OrganizerFinanceMoney;
  readonly refundSettlement: OrganizerFinanceMoney;
  readonly platformFees: OrganizerFinanceMoney;
  readonly paymentFees: OrganizerFinanceMoney;
  readonly pendingPayoutAmount: OrganizerFinanceMoney;
  readonly completedPayoutAmount: OrganizerFinanceMoney;
  readonly failedPayoutAmount: OrganizerFinanceMoney;
  readonly pendingPayoutCount: number;
  readonly completedPayoutCount: number;
  readonly failedPayoutCount: number;
};

export type OrganizerFinanceEvent = {
  readonly id: string;
  readonly title: string;
};

export type OrganizerFinanceRefund = {
  readonly id: string;
  readonly orderId: string | null;
  readonly amount: OrganizerFinanceMoney;
  readonly reason: string;
  readonly status: string;
  readonly failureReason: string | null;
  readonly decidedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly order: {
    readonly id: string;
    readonly total: OrganizerFinanceMoney;
    readonly status: string;
    readonly event: OrganizerFinanceEvent;
  } | null;
  readonly payment: {
    readonly provider: string;
    readonly amount: OrganizerFinanceMoney;
    readonly paidAt: string | null;
  } | null;
};

export type OrganizerFinancePayout = {
  readonly id: string;
  readonly amount: OrganizerFinanceMoney;
  readonly currency: string;
  readonly status: string;
  readonly providerReference: string | null;
  readonly failureReason: string | null;
  readonly canCorrectBank: boolean;
  readonly bankCorrectionSubmitted: boolean;
  readonly approvedAt: string | null;
  readonly completedAt: string | null;
  readonly createdAt: string;
  readonly breakdown: {
    readonly grossAmount: OrganizerFinanceMoney | null;
    readonly refundAmount: OrganizerFinanceMoney | null;
    readonly platformFee: OrganizerFinanceMoney | null;
    readonly paymentFee: OrganizerFinanceMoney | null;
    readonly netAmount: OrganizerFinanceMoney;
  };
  readonly event: OrganizerFinanceEvent;
};

export type OrganizerFinancePage<T> = {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
} & (T extends OrganizerFinanceRefund
  ? { readonly refunds: readonly T[] }
  : { readonly payouts: readonly T[] });

export type OrganizerFinanceSummaryResponse = {
  readonly summary: OrganizerFinanceSummary;
};
export type OrganizerFinanceRefundResponse = {
  readonly refund: OrganizerFinanceRefund;
};
export type OrganizerFinancePayoutResponse = {
  readonly payout: OrganizerFinancePayout;
};
