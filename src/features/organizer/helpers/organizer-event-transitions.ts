import type { OrganizerEventStatus } from "../types/organizer-event.ts";

export function canSubmitOrganizerEventForReview(status: OrganizerEventStatus) {
  return status === "changes_requested" || status === "rejected";
}

export function canPublishOrganizerEvent(status: OrganizerEventStatus) {
  return status === "approved";
}
