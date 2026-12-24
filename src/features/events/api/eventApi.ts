import axiosClient from "../../../api/axiosClient.ts";
import type {
  EventApiResponse,
  EventCreatePayload,
  EventListResponse,
  EventReportResponse,
  EventTicketTypeResponse,
  TicketTypePayload,
  UploadResponse,
  EventPayoutInfo,
  EventCategory,
  EventLocation,
  PublicEventListResponse,
  RecommendedEventListResponse,
  PublicEventResponse,
  SavedEventListResponse,
  OrganizerReportRangeInput,
} from "../../../types/event.ts";

const create = (data: EventCreatePayload) =>
  axiosClient.post<EventApiResponse>("/events", data);
const findMine = () => axiosClient.get<EventListResponse>("/events/mine");
const submitReview = (id: string) =>
  axiosClient.post<EventApiResponse>(`/events/${id}/submit-review`);
const setPayout = (id: string, data: EventPayoutInfo) =>
  axiosClient.post<{ payoutInfo: EventPayoutInfo }>(
    `/events/${id}/payout`,
    data,
  );
const reporting = (id: string, params?: OrganizerReportRangeInput) =>
  axiosClient.get<EventReportResponse>(`/events/${id}/reporting`, { params });
const findPublic = () => axiosClient.get<PublicEventListResponse>("/events");
const findRecommended = () =>
  axiosClient.get<RecommendedEventListResponse>("/events/recommended");
const recordView = (id: string) =>
  axiosClient.post(`/events/${encodeURIComponent(id)}/view`);
const findPublicById = (id: string) =>
  axiosClient.get<PublicEventResponse>(`/events/${encodeURIComponent(id)}`);
const findPublicSeatMap = (id: string) =>
  axiosClient.get<{ seatMap: { mode: string } }>(
    `/events/${encodeURIComponent(id)}/seat-map`,
  );
const findPending = () =>
  axiosClient.get<EventListResponse>("/admin/events/pending-review");
const categories = () =>
  axiosClient.get<{ categories: EventCategory[] }>("/categories");
const locations = () =>
  axiosClient.get<{ provinces: EventLocation[] }>("/locations/provinces");
const wards = (provinceId: string) =>
  axiosClient.get<{ wards: EventLocation[] }>(
    `/locations/provinces/${encodeURIComponent(provinceId)}/wards`,
  );
export type EventImageCategory =
  "thumbnail" | "cover" | "organizer-avatar" | "seating-chart" | "ticket-tier";

const uploadImage = (
  file: File,
  category: EventImageCategory,
  onProgress?: (progress: number) => void,
) => {
  const body = new FormData();
  body.append("category", category);
  body.append("file", file);
  return axiosClient.post<UploadResponse>("/uploads/events", body, {
    onUploadProgress: (event) => {
      if (event.total && onProgress)
        onProgress((event.loaded / event.total) * 100);
    },
  });
};
const createTicketType = (data: TicketTypePayload) =>
  axiosClient.post<EventTicketTypeResponse>("/ticket-types", data);
const updateTicketType = (id: string, data: Partial<TicketTypePayload>) =>
  axiosClient.patch<EventTicketTypeResponse>(`/ticket-types/${id}`, data);

// Saved events
const findSaved = () =>
  axiosClient.get<SavedEventListResponse>("/events/saves");
const addSave = (id: string) =>
  axiosClient.post<{ eventId: string; isSaved: boolean }>(
    `/events/${encodeURIComponent(id)}/save`,
  );
const removeSave = (id: string) =>
  axiosClient.delete<{ eventId: string; isSaved: boolean }>(
    `/events/${encodeURIComponent(id)}/save`,
  );

export {
  findPublicSeatMap,
  create,
  findMine,
  submitReview,
  setPayout,
  reporting,
  findPublic,
  findRecommended,
  recordView,
  findPublicById,
  findSaved,
  addSave,
  removeSave,
  findPending,
  categories,
  locations,
  wards,
  uploadImage,
  createTicketType,
  updateTicketType,
};
