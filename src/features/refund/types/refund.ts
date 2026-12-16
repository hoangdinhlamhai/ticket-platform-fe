export type RefundRequestStatus =
  "PENDING" | "REJECTED" | "PROCESSING" | "FAILED" | "SUCCEEDED";

export type RefundRequestMoney = number | string;

export type RefundRequest = {
  id: string;
  orderId: string | null;
  targetType: "ORDER" | "RESALE";
  amount: RefundRequestMoney;
  reason: string;
  status: RefundRequestStatus;
  failureReason: string | null;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  order: {
    id: string;
    total: RefundRequestMoney;
    status: string;
    user: {
      id: string;
      fullName: string;
      email: string;
    };
    event: {
      id: string;
      title: string;
    };
  } | null;
  resaleTransaction?: {
    id: string;
    status: string;
    event: { tieuDe: string };
    listing: { id: string };
  } | null;
};

export type CreateRefundRequestInput = {
  reason: string;
};

export type CreateRefundRequestResponse = {
  refund: RefundRequest;
};

export type MyRefundRequestsResponse = {
  refunds: RefundRequest[];
};
