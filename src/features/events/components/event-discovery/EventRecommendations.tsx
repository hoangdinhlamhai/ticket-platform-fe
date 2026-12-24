import { useState, type MouseEvent } from "react";
import type { EventCardData } from "../../types/event";

type Props = {
  events: readonly EventCardData[];
  personalized: boolean;
  favoriteEventIds: readonly string[];
  onToggleFavorite: (event: EventCardData, isFavorite: boolean) => void;
  onViewEvent: (
    event: EventCardData,
    clickEvent: MouseEvent<HTMLAnchorElement>,
  ) => void;
};

export function EventRecommendations({
  events,
  personalized,
  favoriteEventIds,
  onToggleFavorite,
  onViewEvent,
}: Props) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"next" | "previous">("next");
  if (events.length === 0) return null;
  const slides = events.slice(0, 6);
  const activeIndex = index % slides.length;
  const event = slides[activeIndex];
  const slideClass =
    direction === "next" ? "featured-slide-next" : "featured-slide-previous";
  return (
    <section
      id="featured-events"
      className="relative flex min-h-svh snap-start flex-col justify-end overflow-hidden bg-pine text-paper"
      aria-labelledby="featured-events-title"
    >
      {event.thumbnail && (
        <img
          key={event.id}
          src={event.thumbnail}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover ${slideClass}`}
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-t from-pine via-pine/65 to-pine/30"
        aria-hidden="true"
      />
      <div className="relative z-10 attendee-container flex min-h-svh flex-col justify-between py-10 pt-24">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="featured-events-title"
            className="m-0 text-sm font-extrabold uppercase tracking-[0.18em] text-mint"
          >
            {personalized ? "Sự kiện dành cho bạn" : "Sự kiện nổi bật"}
          </h2>
          <span className="text-sm font-bold">
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(slides.length).padStart(2, "0")}
          </span>
        </div>
        <div key={event.id} className={`max-w-5xl ${slideClass}`}>
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.15em] text-mint">
            {event.category} · {event.date}
          </p>
          <h3 className="m-0 font-body text-[clamp(3rem,8vw,8rem)] leading-[0.98] font-extrabold tracking-[-0.07em]">
            {event.title}
          </h3>
          <p className="mt-6 text-base text-story-copy">
            {event.venue} · {event.city} <span className="mx-2">·</span>{" "}
            {event.priceFrom}
          </p>
          <p className="mt-3 text-sm font-bold text-mint">
            {event.seatSelectionMode === "ASSIGNED_SEATING"
              ? "◉ Chọn ghế trên sơ đồ"
              : "◎ Vé không chọn ghế"}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              className="rounded-md bg-poster-yellow px-6 py-3 font-extrabold text-pine no-underline"
              href={`/events/${event.id}`}
              onClick={(clickEvent) => onViewEvent(event, clickEvent)}
            >
              Xem sự kiện ↗
            </a>
            <button
              type="button"
              className="rounded-md border border-paper/60 px-5 py-3 font-bold"
              aria-pressed={favoriteEventIds.includes(event.id)}
              onClick={() =>
                onToggleFavorite(event, favoriteEventIds.includes(event.id))
              }
            >
              {favoriteEventIds.includes(event.id)
                ? "♥ Đã lưu"
                : "♡ Lưu sự kiện"}
            </button>
          </div>
        </div>
        <div>
          <div className="flex items-end justify-between gap-4">
            <div className="flex gap-3">
              <button
                type="button"
                aria-label="Sự kiện trước"
                className="grid h-12 w-12 place-items-center rounded-full border border-paper/70 text-2xl hover:bg-paper hover:text-pine"
                onClick={() => {
                  setDirection("previous");
                  setIndex(
                    (current) => (current - 1 + slides.length) % slides.length,
                  );
                }}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Sự kiện tiếp theo"
                className="grid h-12 w-12 place-items-center rounded-full border border-paper/70 text-2xl hover:bg-paper hover:text-pine"
                onClick={() => {
                  setDirection("next");
                  setIndex((current) => (current + 1) % slides.length);
                }}
              >
                →
              </button>
            </div>
            <button
              type="button"
              className="flex items-center gap-3 text-sm font-extrabold uppercase tracking-wider"
              onClick={() =>
                document
                  .getElementById("discover-events")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Khám phá sự kiện <span className="text-3xl">↓</span>
            </button>
          </div>
          <div
            className="mt-5 flex gap-2"
            role="progressbar"
            aria-label="Tiến độ sự kiện đề xuất"
            aria-valuemin={1}
            aria-valuemax={slides.length}
            aria-valuenow={activeIndex + 1}
            aria-valuetext={`${activeIndex + 1} trên ${slides.length} sự kiện`}
          >
            {slides.map((slide, slideIndex) => (
              <span
                key={slide.id}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${slideIndex <= activeIndex ? "bg-poster-yellow" : "bg-paper/35"}`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
