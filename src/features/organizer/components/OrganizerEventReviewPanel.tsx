import { OrganizerStatusBadge } from "./OrganizerStatusBadge.tsx";
import {
  canPublishOrganizerEvent,
  canSubmitOrganizerEventForReview,
} from "../helpers/organizer-event-transitions.ts";
import type { OrganizerEvent } from "../types/organizer-event.ts";

type Props = {
  event: OrganizerEvent;
  onPublish: (eventId: string) => void;
  onSubmitReview: (eventId: string) => void;
};
const labels = {
  APPROVED: "Đã duyệt",
  PENDING_REVIEW: "Chờ duyệt",
  REJECTED: "Từ chối",
  pending_review: "Chờ Admin duyệt",
  changes_requested: "Cần chỉnh sửa",
  approved: "Đã được duyệt",
  published: "Đã xuất bản",
  ongoing: "Đang diễn ra",
  ended: "Đã kết thúc",
  cancelled: "Đã hủy",
  rejected: "Bị từ chối",
} as const;
const tones = {
  APPROVED: "mint",
  PENDING_REVIEW: "blue",
  REJECTED: "coral",
  pending_review: "blue",
  changes_requested: "coral",
  approved: "mint",
  published: "mint",
  ongoing: "blue",
  ended: "neutral",
  cancelled: "coral",
  rejected: "coral",
} as const;
export function OrganizerEventReviewPanel({
  event,
  onPublish,
  onSubmitReview,
}: Props) {
  const canSubmit = canSubmitOrganizerEventForReview(event.status);
  const canPublish = canPublishOrganizerEvent(event.status);
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-xl font-extrabold">Vòng đời xuất bản</h2>
        </div>
        <OrganizerStatusBadge
          label={labels[event.status]}
          tone={tones[event.status]}
        />
      </div>
      {event.reviewFeedback && (
        <div className="mt-4 rounded-md border border-coral/40 bg-error-ring p-4">
          <h3 className="m-0 text-sm font-extrabold text-coral-dark">
            Phản hồi từ Admin
          </h3>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-ink">
            {event.reviewFeedback}
          </p>
        </div>
      )}
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">
        {canSubmit
          ? "Hoàn tất thông tin rồi gửi Admin duyệt. Gửi duyệt không đồng nghĩa với xuất bản."
          : canPublish
            ? "Sự kiện đã được Admin duyệt. Bạn có thể chủ động xuất bản."
            : "Trạng thái hiện tại không cho phép chỉnh sửa hoặc gửi duyệt."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {canSubmit && (
          <div className="space-y-3">
            <p
              className="rounded-md border border-coral/40 bg-error-ring p-3 text-sm font-bold text-coral-dark"
              role="note"
            >
              Sau khi gửi duyệt, bạn không thể sửa sự kiện hoặc sơ đồ ghế. Vui
              lòng kiểm tra kỹ trước khi gửi.
            </p>
            <button
              className="min-h-12 rounded-md bg-blue px-5 text-sm font-extrabold text-paper"
              type="button"
              onClick={() => onSubmitReview(event.id)}
            >
              Gửi Admin duyệt
            </button>
          </div>
        )}
        {canPublish && (
          <button
            className="min-h-12 rounded-md bg-coral px-5 text-sm font-extrabold text-paper"
            type="button"
            onClick={() => onPublish(event.id)}
          >
            Xuất bản sự kiện
          </button>
        )}
      </div>
    </section>
  );
}
