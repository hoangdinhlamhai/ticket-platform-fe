import {
  eventPosterAccentClasses,
  eventPosterToneClasses,
} from "../../helpers/eventPosterStyles";
import type { EventCardData } from "../../types/event";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  ArrowUpRightIcon,
  CalendarIcon,
  HeartIcon,
  PinIcon,
} from "../../../../components/icons/TicketlyIcons";

type EventCardProps = {
  event: EventCardData;
  favoriteControlMode?: "toggle" | "informational";
  isFavorite: boolean;
  onToggleFavorite: (event: EventCardData, isFavorite: boolean) => void;
  onViewEvent: (
    event: EventCardData,
    clickEvent: MouseEvent<HTMLAnchorElement>,
  ) => void;
};

export function EventCard({
  event,
  favoriteControlMode = "toggle",
  isFavorite,
  onToggleFavorite,
  onViewEvent,
}: EventCardProps) {
  const [heartAnimationKey, setHeartAnimationKey] = useState(0);
  const [isVisible, setIsVisible] = useState(
    () => typeof window === "undefined" || !("IntersectionObserver" in window),
  );
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <article
      ref={cardRef}
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg border border-line/70 bg-surface transition-[opacity,transform] duration-700 ease-out motion-reduce:transform-none motion-reduce:opacity-100 motion-reduce:transition-none ${isVisible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}
    >
      <div
        className={`relative aspect-[1.16] overflow-hidden p-4 ${eventPosterToneClasses[event.posterTone]}`}
      >
        {event.thumbnail && (
          <>
            <img
              className="absolute inset-0 h-full w-full object-cover"
              src={event.thumbnail}
              alt={`Ảnh sự kiện ${event.title}`}
              loading="lazy"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20"
              aria-hidden="true"
            />
          </>
        )}
        <span
          className={`relative z-[1] text-[0.65rem] font-extrabold tracking-[0.1em] ${event.thumbnail ? "text-white" : ""}`}
        >
          {event.posterLabel}
        </span>
        {!event.thumbnail && (
          <div
            className={`absolute top-[19%] -right-[14%] h-40 w-40 rounded-full border-[1.2rem] ${eventPosterAccentClasses[event.posterTone]}`}
            aria-hidden="true"
          />
        )}
        <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
          <h3
            className={`max-w-[70%] font-body text-[clamp(2.2rem,3.6vw,3.7rem)] leading-[0.95] font-extrabold tracking-[-0.08em] ${event.thumbnail ? "text-white" : ""}`}
          >
            {event.title}
          </h3>
          <span className="shrink-0 rounded-sm border border-current/70 px-2 py-1 text-[0.63rem] font-extrabold tracking-[0.08em]">
            {event.category}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[0.78rem] font-bold text-blue-deep">
              <CalendarIcon className="h-4 w-4 shrink-0" />
              {event.date}
            </p>
            <p className="mt-2 flex items-start gap-2 text-[0.78rem] leading-[1.45] text-ink-soft">
              <PinIcon className="mt-[0.05rem] h-4 w-4 shrink-0" />
              <span>
                {event.venue} · {event.city}
              </span>
            </p>
            <p className="mt-2 text-[0.75rem] font-bold text-blue-deep">
              {event.seatSelectionMode === "ASSIGNED_SEATING"
                ? "◉ Chọn ghế trên sơ đồ"
                : "◎ Vé không chọn ghế"}
            </p>
          </div>
          <button
            className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-md border transition-colors duration-150 ${
              isFavorite
                ? "border-coral/70 bg-coral text-paper"
                : "border-line/70 bg-paper text-ink hover:border-coral/70 hover:text-coral-dark"
            }`}
            type="button"
            aria-label={
              favoriteControlMode === "informational"
                ? `Thông tin sự kiện đã lưu ${event.title}`
                : isFavorite
                  ? `Bỏ lưu sự kiện ${event.title}`
                  : `Lưu sự kiện ${event.title}`
            }
            aria-pressed={
              favoriteControlMode === "toggle" ? isFavorite : undefined
            }
            onClick={() => {
              setHeartAnimationKey((current) => current + 1);
              onToggleFavorite(event, isFavorite);
            }}
          >
            <span
              key={heartAnimationKey}
              className="favorite-heart-pop grid place-items-center"
            >
              <HeartIcon className="h-5 w-5" filled={isFavorite} />
            </span>
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line/70 pt-4">
          <span className="text-[0.82rem] font-extrabold text-ink">
            {event.priceFrom}
          </span>
          <a
            className="flex min-h-11 items-center gap-2 rounded-md border border-blue-deep/60 bg-paper px-3 text-[0.78rem] font-extrabold text-blue-deep no-underline hover:bg-blue hover:text-paper"
            href={`/events/${event.id}`}
            onClick={(clickEvent) => onViewEvent(event, clickEvent)}
          >
            Xem vé
            <ArrowUpRightIcon className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}
