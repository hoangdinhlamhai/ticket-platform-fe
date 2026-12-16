export type AttendeeOrderSource = "primary" | "resale";
export type AttendeeOrderStatus = "completed" | "failed" | "expired";
export type DemoPaymentOutcome = AttendeeOrderStatus;
export type AttendeeOrderLineItem = {
  label: string;
  quantity: number;
  unitPrice: number;
};
export type AttendeeOrderBuyer = {
  fullName: string;
  email: string;
  phone?: string;
};
export type AttendeeOrder = {
  id: string;
  source: AttendeeOrderSource;
  status: AttendeeOrderStatus;
  eventId: string;
  eventTitle: string;
  buyer: AttendeeOrderBuyer;
  items: readonly AttendeeOrderLineItem[];
  subtotal: number;
  serviceFee: 0;
  total: number;
  createdAt: string;
  paidAt: string | null;
  issuedTicketIds: readonly string[];
  resaleListingId?: string;
};
export type PrimaryCheckoutSelection = {
  eventId: string;
  eventTitle: string;
  date: string;
  venue: string;
  address: string;
  ticketTierId?: string;
  ticketTierName: string;
  unitPrice: number;
  quantity: number;
  seatIds?: string[];
  seatLabels?: string[];
  totalPrice?: number;
};
export type OrderFilters = {
  status:
    "all" | "PENDING_PAYMENT" | "PAID" | "COMPLETED" | "FAILED" | "EXPIRED";
};

export type CreateOrderInput = {
  eventId: string;
  ticketTypeId?: string;
  quantity?: number;
  seatIds?: string[];
  payerEmail: string;
};

export type CreateOrderResponse = {
  orderId: string;
  expiresAt: string;
  paymentSessionId: string;
  paymentLinkUrl: string;
};

export type ExpireOrderResponse = {
  order: { id: string; status: string; expiresAt: string | null };
};

export type OrderMoney = number | string;

export type OrderEventSummary = {
  id: string;
  title: string;
  thumbnail: string | null;
  startAt: string;
};

export type OrderItemSummary = {
  quantity: number;
  unitPrice: OrderMoney;
  ticketType: { id: string; name: string };
};

export type OrderPaymentSummary = {
  provider: string;
  amount: OrderMoney;
  status: string;
  paidAt: string | null;
  refundable: boolean;
};

export type OrderRefundIneligibilityReason =
  | "ORDER_NOT_OWNED"
  | "ORDER_NOT_PAID"
  | "PAYMENT_NOT_REFUNDABLE"
  | "EVENT_STARTED"
  | "SALES_ENDED"
  | "TICKET_NOT_ACTIVE"
  | "TICKET_TRANSFERRED"
  | "REFUND_PENDING"
  | "REFUND_ALREADY_SUCCEEDED"
  | "REFUND_ALREADY_EXISTS"
  | "TICKETS_NOT_ISSUED";

export type OrderRefundEligibility = {
  eligible: boolean;
  reason: OrderRefundIneligibilityReason | null;
  message: string;
};

export type AttendeeOrderRecord = {
  id: string;
  source?: "PRIMARY" | "RESALE";
  listingId?: string;
  total: OrderMoney;
  status: string;
  expiresAt: string | null;
  createdAt: string;
  event: OrderEventSummary;
  items: OrderItemSummary[];
  payment: OrderPaymentSummary | null;
  payoutStatus?: string | null;
  payoutFailureCode?: string | null;
  canRequestRefund?: boolean;
  refundStatus?: string | null;
  refundEligibility?: OrderRefundEligibility;
};

export type AttendeeOrderDetail = Omit<
  AttendeeOrderRecord,
  "event" | "payment"
> & {
  updatedAt: string;
  event: OrderEventSummary & {
    endAt: string;
    venueName: string | null;
  };
  payment:
    | (OrderPaymentSummary & {
        transactionId: string | null;
        paymentSessionId: string | null;
      })
    | null;
  requiresAdminReview?: boolean;
  refundStatus?: string | null;
  tickets: {
    id: string;
    status: string;
    ticketType?: { id: string; name: string } | null;
  }[];
};
