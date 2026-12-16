import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  findMineById,
  findOwnedSeatMap,
  updateEvent,
  updateSeatMap,
  deleteTicketType,
} from "../api/organizerEventApi.ts";
import {
  createTicketType,
  updateTicketType,
  setPayout,
  uploadImage,
} from "../../events/api/eventApi.ts";
import { create as createSeatMap } from "../../seat-map/api/seatMapApi.ts";
import { toSeatMapWritePayload } from "../../seat-map/helpers/seat-map-payload.ts";
import { dataUrlFile } from "../../../utils/eventImage.ts";
import { OrganizerEventNavigation } from "../components/OrganizerEventNavigation.tsx";
import { OrganizerPageHeader } from "../components/OrganizerPageHeader.tsx";
import { EventStatus } from "../components/OrganizerDashboardPrimitives.tsx";
import { OrganizerEventFormLayout } from "../components/create-event/OrganizerEventFormLayout.tsx";
import { OrganizerEventStepBasic } from "../components/create-event/OrganizerEventStepBasic.tsx";
import { OrganizerEventStepSchedule } from "../components/create-event/OrganizerEventStepSchedule.tsx";
import { OrganizerEventStepFinance } from "../components/create-event/OrganizerEventStepFinance.tsx";
import { useOrganizerEventForm } from "../hooks/use-organizer-event-form.ts";
import {
  toEditValues,
  toEditPayload,
  toTicketPayload,
} from "../helpers/organizer-event-edit.ts";
import {
  validateOrganizerTicketTier,
  type OrganizerTicketTierDraft,
} from "../helpers/validate-organizer-ticket-tier.ts";
import type { OwnerEvent } from "../../../types/event.ts";
import type { OrganizerEvent } from "../types/organizer-event.ts";
import type { SeatMap } from "../../seat-map/types/seat-map.ts";
import type {
  OrganizerPath,
  OrganizerRoute,
} from "../../../routes/organizer-route.ts";

type Props = {
  activeRoute: OrganizerRoute;
  eventId: string;
  initialHeaderEvent?: OrganizerEvent;
  onDirtyChange: (dirty: boolean) => void;
  onNavigate: (path: OrganizerPath) => void;
};

export function OrganizerEventEditPage({
  activeRoute,
  eventId,
  initialHeaderEvent,
  onDirtyChange,
  onNavigate,
}: Props) {
  const form = useOrganizerEventForm();
  const { reset } = form;
  const [event, setEvent] = useState<OwnerEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [retry, setRetry] = useState(0);
  const [step, setStep] = useState(() => {
    const value = Number(
      new URLSearchParams(window.location.search).get("step"),
    );
    return Number.isInteger(value) && value >= 0 && value <= 3
      ? Math.min(value, 2)
      : 0;
  });
  const [seatMap, setSeatMap] = useState<SeatMap | null>(null);
  const [seatMapImageFile, setSeatMapImageFile] = useState<File | null>(null);
  const uploadedSeatMapImageUrl = useRef<string | null>(null);
  const seatMapExists = useRef(false);
  const [seatMapLoading, setSeatMapLoading] = useState(true);
  const [seatMapError, setSeatMapError] = useState("");
  const [seatMapRetry, setSeatMapRetry] = useState(0);
  const savedMap = useRef<string | null>(null);
  const mapBaselineCaptured = useRef(false);
  const [mapDirty, setMapDirty] = useState(false);
  const [tierKeys, setTierKeys] = useState<string[]>([]);
  const persistedTiers = useRef(new Map<string, string>());
  const [tierMessage, setTierMessage] = useState("");
  const locked = event?.status !== "DRAFT" && event?.status !== "REJECTED";

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await findMineById(eventId);
        if (!active) return;

        //sau khi api trả về chi tiết sự kiện thì chạy hàm bên dưới
        //form được tạo trước khi sự kiện tải xong
        //toEditValues() chuyển dữ liệu API sang cấu trúc mà form sử dụng.
        //reset() đưa dữ liệu đó vào form, đồng thời đặt nó làm giá trị gốc đã lưu
        reset(toEditValues(data.event));
        setEvent(data.event);
        setTierKeys(data.event.ticketTypes.map((tier) => tier.id));
        persistedTiers.current = new Map(
          data.event.ticketTypes.map((tier) => [tier.id, tier.id]),
        );
      } catch {
        if (active) setError("Không thể tải sự kiện. Vui lòng thử lại.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [eventId, retry, reset]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setSeatMapLoading(true);
      setSeatMapError("");
      try {
        let map: SeatMap | null = null;
        try {
          map = (await findOwnedSeatMap(eventId)).data.seatMap;
        } catch (cause) {
          if (!axios.isAxiosError(cause) || cause.response?.status !== 404)
            throw cause;
        }
        if (!active) return;
        setSeatMap(map);
        seatMapExists.current = map !== null;
        savedMap.current = map === null ? null : JSON.stringify(map);
        mapBaselineCaptured.current = false;
        setMapDirty(false);
      } catch {
        if (active)
          setSeatMapError("Không thể tải sơ đồ ghế. Vui lòng thử lại.");
      } finally {
        if (active) setSeatMapLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [eventId, seatMapRetry]);

  useEffect(() => {
    onDirtyChange(form.isDirty || mapDirty);
  }, [form.isDirty, mapDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const handleMapChange = useCallback(
    (next: SeatMap) => {
      if (seatMapLoading) return;
      const serialized = JSON.stringify(next);
      if (!mapBaselineCaptured.current) {
        savedMap.current = serialized;
        mapBaselineCaptured.current = true;
        setSeatMap(next);
        setMapDirty(false);
        return;
      }
      setMapDirty(serialized !== savedMap.current);
      setSeatMap(next);
    },
    [seatMapLoading],
  );

  const saveTier = (draft: OrganizerTicketTierDraft, index: number | null) => {
    form.setValues((current) => ({
      ...current,
      tiers:
        index === null
          ? [...current.tiers, draft]
          : current.tiers.map((tier, i) => (i === index ? draft : tier)),
    }));
    if (index === null) setTierKeys((keys) => [...keys, crypto.randomUUID()]);
    setTierMessage("");
  };
  const removeTier = (index: number) => {
    const key = tierKeys[index];
    if (
      seatMap?.hangs.some(
        (row) =>
          row.ticketTypeId === key ||
          row.seats.some((seat) => seat.ticketTypeId === key),
      )
    ) {
      setTierMessage("Hãy bỏ gán loại vé này khỏi sơ đồ ghế trước khi xóa.");
      return;
    }
    form.setValues((current) => ({
      ...current,
      tiers: current.tiers.filter((_, i) => i !== index),
    }));
    setTierKeys((keys) => keys.filter((_, i) => i !== index));
  };

  const save = async () => {
    if (
      locked ||
      savingRef.current ||
      loading ||
      seatMapLoading ||
      seatMapError
    )
      return;
    if (!form.validate(["title", "categoryId", "provinceId", "street"])) {
      setStep(0);
      return;
    }
    if (!form.validate(["startAt", "endAt"])) {
      setStep(1);
      return;
    }
    const invalid = form.values.tiers
      .map(validateOrganizerTicketTier)
      .find((result) => !result.valid);
    if (!form.values.tiers.length || invalid) {
      setTierMessage(
        invalid
          ? (Object.values(invalid.errors)[0] ?? "Kiểm tra loại vé.")
          : "Thêm ít nhất một loại vé.",
      );
      setStep(1);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError(null);
    setNotice("");
    try {
      const upload = async (
        value: string,
        category: Parameters<typeof uploadImage>[1],
      ) => {
        const file = dataUrlFile(value, `${category}.png`);
        return file ? (await uploadImage(file, category)).data.url : value;
      };
      const payload = toEditPayload(form.values);
      if (
        event?.location.address === form.values.street &&
        event.location.provinceId === form.values.provinceId &&
        (event.location.wardId ?? "") === form.values.wardId
      )
        delete payload.location;
      payload.thumbnail = await upload(form.values.thumbnail, "thumbnail");
      payload.coverImage = await upload(form.values.coverImage, "cover");
      payload.organizerLogo = await upload(
        form.values.organizerLogo,
        "organizer-avatar",
      );
      if (seatMapImageFile && !uploadedSeatMapImageUrl.current)
        uploadedSeatMapImageUrl.current = (
          await uploadImage(seatMapImageFile, "seating-chart")
        ).data.url;
      const { data } = await updateEvent(eventId, payload);
      setEvent(data.event);
      for (const [index, tier] of form.values.tiers.entries()) {
        const key = tierKeys[index];
        const id = persistedTiers.current.get(key);
        const ticket = toTicketPayload(tier);
        ticket.image = await upload(tier.image ?? "", "ticket-tier");
        if (id) {
          await updateTicketType(id, ticket);
        } else {
          const result = await createTicketType({ ...ticket, eventId });
          persistedTiers.current.set(key, result.data.ticketType.id);
        }
      }
      if (seatMap && mapDirty) {
        const payload = toSeatMapWritePayload(
          {
            ...seatMap,
            imageUrl:
              uploadedSeatMapImageUrl.current ?? seatMap.imageUrl ?? null,
          },
          Object.fromEntries(persistedTiers.current),
        );
        if (seatMapExists.current) await updateSeatMap(eventId, payload);
        else {
          await createSeatMap(eventId, payload);
          seatMapExists.current = true;
        }
      }
      for (const [key, id] of persistedTiers.current) {
        if (!tierKeys.includes(key)) {
          await deleteTicketType(id);
          persistedTiers.current.delete(key);
        }
      }
      await setPayout(eventId, form.values.finance);
      setSeatMapImageFile(null);
      form.markSaved();
      savedMap.current = JSON.stringify(seatMap);
      setMapDirty(false);
      onDirtyChange(false);
      setNotice("Đã lưu thay đổi sự kiện.");
    } catch (cause) {
      const message = axios.isAxiosError(cause)
        ? cause.response?.data?.message
        : null;
      setError(
        `${Array.isArray(message) ? message.join(" ") : message || "Không thể lưu sự kiện."} Một số thông tin có thể đã được lưu. Bạn có thể thử lưu lại.`,
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading)
    return (
      <OrganizerEventEditSkeleton
        activeRoute={activeRoute}
        eventId={eventId}
        event={initialHeaderEvent}
        onEditStepChange={setStep}
        onNavigate={onNavigate}
        step={step}
      />
    );
  if (!event)
    return (
      <div role="alert">
        <p>{error}</p>
        <button type="button" onClick={() => setRetry((value) => value + 1)}>
          Thử lại
        </button>
      </div>
    );

  const disabled = locked || saving;
  const sections = [
    <OrganizerEventStepBasic
      key="basic"
      disabled={disabled}
      errors={form.errors}
      onChange={form.onChange}
      registerField={form.registerField}
      values={form.values}
      onFieldChange={form.setField}
    />,
    <OrganizerEventStepSchedule
      key="schedule"
      disabled={disabled || seatMapLoading || Boolean(seatMapError)}
      errors={form.errors}
      onChange={form.onChange}
      registerField={form.registerField}
      values={form.values}
      eventId={eventId}
      seatMap={seatMap}
      seatMapLoading={seatMapLoading}
      seatMapError={seatMapError}
      seatMapTiers={form.values.tiers.map((tier, index) => ({
        id: tierKeys[index],
        name: tier.name,
        price: tier.price,
      }))}
      onImageChange={(value) => form.setField("seatingChartImage", value)}
      onImageFileChange={(file) => {
        setSeatMapImageFile(file);
        uploadedSeatMapImageUrl.current = null;
        setMapDirty(true);
      }}
      onMapChange={handleMapChange}
      tiers={form.values.tiers}
      tierMessage={tierMessage}
      onSaveTier={saveTier}
      onRemoveTier={removeTier}
    />,
    <OrganizerEventStepFinance
      key="finance"
      disabled={disabled}
      finance={form.values.finance}
      onChange={(field, value) =>
        form.setValues((current) => ({
          ...current,
          finance: { ...current.finance, [field]: value },
        }))
      }
    />,
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <OrganizerPageHeader eyebrow="THÔNG TIN SỰ KIỆN" title={event.title}>
        <p>
          {locked
            ? "Sự kiện đang khóa chỉnh sửa."
            : "Cập nhật thông tin trước khi gửi Admin duyệt."}
        </p>
      </OrganizerPageHeader>
      <OrganizerEventNavigation
        activeRoute={activeRoute}
        eventId={eventId}
        onNavigate={onNavigate}
        editStep={step}
        onEditStepChange={setStep}
      />
      {notice && (
        <p role="status" className="text-sm font-bold text-green-700">
          {notice}
        </p>
      )}
      {seatMapLoading && (
        <p role="status">
          Đang tải sơ đồ ghế… Bạn có thể chỉnh sửa thông tin sự kiện trong lúc
          chờ.
        </p>
      )}
      {seatMapError && (
        <div role="alert">
          <p>{seatMapError}</p>
          <button
            type="button"
            onClick={() => {
              setSeatMapLoading(true);
              setSeatMapError("");
              setSeatMapRetry((value) => value + 1);
            }}
          >
            Thử tải lại sơ đồ ghế
          </button>
        </div>
      )}
      <fieldset disabled={disabled}>
        <OrganizerEventFormLayout
          wizard={false}
          readOnly={locked}
          activeSection={step}
          step={step}
          sections={sections}
          error={error}
          saving={saving}
          seatMapLoading={seatMapLoading}
          seatMapError={seatMapError}
          submitLabel="Lưu thay đổi"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          onNext={() => setStep((value) => Math.min(2, value + 1))}
          onPrevious={() => setStep((value) => Math.max(0, value - 1))}
          onCancel={() => onNavigate(`/organizer/events/${eventId}`)}
        />
      </fieldset>
    </div>
  );
}

function OrganizerEventEditSkeleton({
  activeRoute,
  eventId,
  event,
  onEditStepChange,
  onNavigate,
  step,
}: {
  readonly activeRoute: OrganizerRoute;
  readonly eventId: string;
  readonly event?: OrganizerEvent;
  readonly onEditStepChange: (step: number) => void;
  readonly onNavigate: (path: OrganizerPath) => void;
  readonly step: number;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <OrganizerPageHeader
        eyebrow="TỔNG QUAN SỰ KIỆN"
        title={event?.title ?? "Đang tải sự kiện…"}
        actions={event ? <EventStatus status={event.status} /> : undefined}
      >
        {event ? (
          <p>
            {formatEventDate(event.startAt)} ·{" "}
            {event.venueName ?? event.venue ?? "Chưa có địa điểm"}
            {event.city ? ", " + event.city : ""}
          </p>
        ) : (
          <SkeletonLine className="h-4 w-full max-w-2xl animate-pulse rounded bg-paper-deep" />
        )}
      </OrganizerPageHeader>
      <OrganizerEventNavigation
        activeRoute={activeRoute}
        eventId={eventId}
        onNavigate={onNavigate}
        editStep={step}
        onEditStepChange={onEditStepChange}
      />
      <section
        className="space-y-6 rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-6"
        role="status"
        aria-busy="true"
        aria-label="Đang tải thông tin sự kiện"
      >
        {step === 0 ? (
          <BasicInfoSkeleton />
        ) : step === 1 ? (
          <ScheduleAndTicketsSkeleton />
        ) : (
          <FinanceSkeleton />
        )}
      </section>
    </div>
  );
}

function formatEventDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));
}

function BasicInfoSkeleton() {
  return (
    <>
      <SkeletonLine className="h-6 w-52 animate-pulse rounded bg-paper-deep" />
      <div className="grid gap-5 sm:grid-cols-2">
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
        <SkeletonField fullWidth />
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
          <SkeletonBlock className="h-40 animate-pulse rounded-lg bg-paper-deep" />
          <SkeletonBlock className="h-40 animate-pulse rounded-lg bg-paper-deep" />
        </div>
        <SkeletonField />
        <SkeletonField />
      </div>
    </>
  );
}

function ScheduleAndTicketsSkeleton() {
  return (
    <>
      <SkeletonLine className="h-6 w-60 animate-pulse rounded bg-paper-deep" />
      <div className="grid gap-5 sm:grid-cols-2">
        <SkeletonField />
        <SkeletonField />
      </div>
      <div className="space-y-4 rounded-lg border border-line p-4">
        <SkeletonLine className="h-5 w-40 animate-pulse rounded bg-paper-deep" />
        {Array.from({ length: 2 }, (_, index) => (
          <div
            className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-3"
            key={index}
          >
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-48 animate-pulse rounded-lg bg-paper-deep" />
    </>
  );
}

function FinanceSkeleton() {
  return (
    <>
      <SkeletonLine className="h-6 w-56 animate-pulse rounded bg-paper-deep" />
      <div className="grid gap-5 sm:grid-cols-2">
        <SkeletonField />
        <SkeletonField />
        <SkeletonField fullWidth />
      </div>
      <SkeletonBlock className="h-32 animate-pulse rounded-lg bg-paper-deep" />
      <SkeletonLine className="h-11 w-36 animate-pulse rounded bg-paper-deep" />
    </>
  );
}

function SkeletonField({
  fullWidth = false,
}: {
  readonly fullWidth?: boolean;
}) {
  return (
    <div
      className={
        fullWidth ? "grid min-w-0 gap-2 sm:col-span-2" : "grid min-w-0 gap-2"
      }
      aria-hidden="true"
    >
      <SkeletonLine className="h-4 w-28 animate-pulse rounded bg-paper-deep" />
      <SkeletonBlock className="h-11 animate-pulse rounded-lg bg-paper-deep" />
    </div>
  );
}

function SkeletonLine({ className }: { readonly className: string }) {
  return <div className={className} aria-hidden="true" />;
}

function SkeletonBlock({ className }: { readonly className: string }) {
  return <div className={className} aria-hidden="true" />;
}
