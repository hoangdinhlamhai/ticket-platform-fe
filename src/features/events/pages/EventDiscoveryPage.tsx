import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent,
} from "react";
import type { AttendeePath } from "../../../routes/attendee-route.ts";
import { shouldUseClientNavigation } from "../../../routes/attendee-route.ts";
import * as eventApi from "../api/eventApi.ts";
import { mapPublicEventToCard } from "../helpers/map-public-event.ts";
import {
  countActiveEventFilters,
  createDefaultEventDiscoveryFilters,
  getActiveEventFilterChips,
  removeEventDiscoveryFilter,
  updateEventDiscoveryFilter,
  type EventFilterChip,
} from "../helpers/event-discovery-filter-state.ts";
import { EventDiscoveryGrid } from "../components/event-discovery/EventDiscoveryGrid.tsx";
import { EventRecommendations } from "../components/event-discovery/EventRecommendations.tsx";
import { EventSearchHero } from "../components/EventSearchHero.tsx";
import type { PublicEvent } from "../../../types/event.ts";
import type { EventCardData } from "../types/event.ts";

type Props = {
  authStatus: "restoring" | "anonymous" | "authenticated";
  onNavigate: (path: AttendeePath) => void;
  onNoticeChange: (notice: string) => void;
};

const normalize = (value: string) => value.trim().toLocaleLowerCase("vi-VN");

async function withSeatModes(events: PublicEvent[]): Promise<PublicEvent[]> {
  return Promise.all(
    events.map(async (event) => {
      if (event.seatMap?.mode) return event;
      try {
        const { data } = await eventApi.findPublicSeatMap(event.id);
        return {
          ...event,
          seatMap: {
            imageUrl: event.seatMap?.imageUrl ?? null,
            mode: data.seatMap.mode,
          },
        };
      } catch {
        return { ...event, seatMap: null };
      }
    }),
  );
}

export function EventDiscoveryPage({
  authStatus,
  onNavigate,
  onNoticeChange,
}: Props) {
  const [events, setEvents] = useState<EventCardData[]>([]);
  const [publicEvents, setPublicEvents] = useState<PublicEvent[]>([]);
  const [recommendations, setRecommendations] = useState<EventCardData[]>([]);
  const [personalized, setPersonalized] = useState(false);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");
  const [favoriteEventIds, setFavoriteEventIds] = useState<string[]>([]);
  const pendingFavoriteIds = useRef(new Set<string>());
  const [advancedFilters, setAdvancedFilters] = useState(
    createDefaultEventDiscoveryFilters,
  );
  const [isFilterDrawerOpen, setFilterDrawerOpen] = useState(false);

  useEffect(() => {
    let lockedUntil = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 12 || event.ctrlKey) return;
      const hero = document
        .getElementById("attendee-home-title")
        ?.closest("section");
      const featured = document.getElementById("featured-events");
      const discovery = document.getElementById("discover-events");
      if (!hero || !featured || !discovery) return;
      const featuredTop = featured.getBoundingClientRect().top + window.scrollY;
      const discoveryTop =
        discovery.getBoundingClientRect().top + window.scrollY;
      const position = window.scrollY;
      const movingDown = event.deltaY > 0;
      let target: Element | null = null;
      if (movingDown && position < featuredTop - 8) target = featured;
      else if (movingDown && position < discoveryTop - 8) target = discovery;
      else if (
        !movingDown &&
        position >= discoveryTop - 8 &&
        position <= discoveryTop + 80
      )
        target = featured;
      else if (
        !movingDown &&
        position >= featuredTop - 8 &&
        position < discoveryTop - 8
      )
        target = hero;
      if (!target) return;
      event.preventDefault();
      if (Date.now() < lockedUntil) return;
      lockedUntil = Date.now() + 850;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await eventApi.findPublic();
        if (active) {
          const enrichedEvents = await withSeatModes(data.events);
          if (!active) return;
          setPublicEvents(enrichedEvents);
          setEvents(enrichedEvents.map(mapPublicEventToCard));
        }
      } catch (cause: unknown) {
        if (active)
          setLoadError(
            cause instanceof Error
              ? cause.message
              : "Không thể tải danh sách sự kiện.",
          );
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (authStatus === "restoring") return;
    let active = true;
    const upcoming = () =>
      publicEvents
        .filter((event) => new Date(event.startAt).getTime() > Date.now())
        .sort(
          (a, b) =>
            new Date(a.startAt).getTime() - new Date(b.startAt).getTime() ||
            a.id.localeCompare(b.id),
        )
        .slice(0, 6)
        .map(mapPublicEventToCard);
    const load = async () => {
      if (authStatus === "anonymous") {
        setRecommendations(upcoming());
        setPersonalized(false);
        return;
      }
      try {
        const { data } = await eventApi.findRecommended();
        if (active) {
          const enrichedEvents = await withSeatModes(data.events.slice(0, 6));
          if (!active) return;
          setRecommendations(enrichedEvents.map(mapPublicEventToCard));
          setPersonalized(data.personalized);
        }
      } catch {
        if (active) {
          setRecommendations(upcoming());
          setPersonalized(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authStatus, publicEvents]);

  useEffect(() => {
    if (authStatus !== "authenticated") {
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const { data } = await eventApi.findSaved();
        if (active) setFavoriteEventIds(data.events.map((event) => event.id));
      } catch {
        // Saved controls remain usable if the initial list cannot load.
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authStatus]);

  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        const { data } = await eventApi.categories();
        if (active) {
          setAvailableCategories(
            data.categories.map((category) => category.name),
          );
        }
      } catch {
        // Categories from loaded events remain available if the category endpoint fails.
      }
    };
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => [
      "Tất cả",
      ...new Set([
        ...availableCategories,
        ...events.map((event) => event.category),
      ]),
    ],
    [availableCategories, events],
  );
  const activeFilterChips = useMemo(
    () => getActiveEventFilterChips(advancedFilters),
    [advancedFilters],
  );
  const activeFilterCount = useMemo(
    () => countActiveEventFilters(advancedFilters),
    [advancedFilters],
  );
  const filteredEvents = useMemo(() => {
    const search = normalize(query);
    return events.filter(
      (event) =>
        (selectedCategory === "Tất cả" ||
          event.category === selectedCategory) &&
        (!search ||
          normalize(
            `${event.title} ${event.category} ${event.city} ${event.venue}`,
          ).includes(search)),
    );
  }, [events, query, selectedCategory]);

  const loadEvents = useCallback(() => {
    setIsLoading(true);
    setLoadError("");
    setLoadAttempt((attempt) => attempt + 1);
  }, []);
  const handleQueryChange = useCallback(
    (change: ChangeEvent<HTMLInputElement>) => {
      setQuery(change.target.value);
      onNoticeChange("");
    },
    [onNoticeChange],
  );
  const selectCategory = useCallback(
    (category: string) => {
      setSelectedCategory(category);
      onNoticeChange("");
    },
    [onNoticeChange],
  );
  const selectRecentSearch = useCallback(
    (value: string) => {
      setQuery(value);
      onNoticeChange("");
    },
    [onNoticeChange],
  );
  const setAdvancedFilter = useCallback(
    <K extends keyof typeof advancedFilters>(
      field: K,
      value: (typeof advancedFilters)[K],
    ) => {
      setAdvancedFilters((current) =>
        updateEventDiscoveryFilter(current, field, value),
      );
    },
    [],
  );
  const removeAdvancedFilter = useCallback((id: EventFilterChip["id"]) => {
    setAdvancedFilters((current) => removeEventDiscoveryFilter(current, id));
  }, []);
  const resetAdvancedFilters = useCallback(
    () => setAdvancedFilters(createDefaultEventDiscoveryFilters()),
    [],
  );
  const resetDiscovery = useCallback(() => {
    setQuery("");
    setSelectedCategory("Tất cả");
    setAdvancedFilters(createDefaultEventDiscoveryFilters());
  }, []);

  //lưu và bỏ lưu sự kiện
  const toggleFavorite = useCallback(
    async (event: EventCardData, isFavorite: boolean) => {
      if (authStatus !== "authenticated") {
        onNavigate("/login");
        return;
      }
      if (pendingFavoriteIds.current.has(event.id)) return;
      pendingFavoriteIds.current.add(event.id);
      setFavoriteEventIds((current) =>
        isFavorite
          ? current.filter((id) => id !== event.id)
          : current.includes(event.id)
            ? current
            : [...current, event.id],
      );
      try {
        if (isFavorite) await eventApi.removeSave(event.id);
        else await eventApi.addSave(event.id);
        onNoticeChange(
          isFavorite
            ? `Đã bỏ lưu “${event.title}”.`
            : `Đã lưu “${event.title}” vào danh sách quan tâm.`,
        );
      } catch (cause: unknown) {
        setFavoriteEventIds((current) =>
          isFavorite
            ? current.includes(event.id)
              ? current
              : [...current, event.id]
            : current.filter((id) => id !== event.id),
        );
        onNoticeChange(
          cause instanceof Error
            ? cause.message
            : "Không thể cập nhật sự kiện đã lưu.",
        );
      } finally {
        pendingFavoriteIds.current.delete(event.id);
      }
    },
    [authStatus, onNavigate, onNoticeChange],
  );
  const viewEvent = useCallback(
    (event: EventCardData, clickEvent: MouseEvent<HTMLAnchorElement>) => {
      if (!shouldUseClientNavigation(clickEvent)) return;
      clickEvent.preventDefault();
      onNavigate(`/events/${event.id}`);
    },
    [onNavigate],
  );

  return (
    <>
      <EventSearchHero
        categories={categories}
        eventCount={filteredEvents.length}
        onCategorySelect={selectCategory}
        onQueryChange={handleQueryChange}
        onRecentSearchSelect={selectRecentSearch}
        query={query}
        selectedCategory={selectedCategory}
      />
      <EventRecommendations
        events={recommendations}
        personalized={personalized}
        favoriteEventIds={
          authStatus === "authenticated" ? favoriteEventIds : []
        }
        onToggleFavorite={toggleFavorite}
        onViewEvent={viewEvent}
      />
      {isLoading ? (
        <p className="attendee-container py-12 text-center" role="status">
          Đang tải sự kiện...
        </p>
      ) : loadError ? (
        <div className="attendee-container py-12 text-center" role="alert">
          <p>{loadError}</p>
          <button
            type="button"
            className="mt-4 rounded-md bg-blue px-5 py-3 font-bold text-paper"
            onClick={loadEvents}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <EventDiscoveryGrid
          activeFilterChips={activeFilterChips}
          activeFilterCount={activeFilterCount}
          advancedFilters={advancedFilters}
          events={filteredEvents}
          favoriteEventIds={
            authStatus === "authenticated" ? favoriteEventIds : []
          }
          isFilterDrawerOpen={isFilterDrawerOpen}
          onAdvancedFilterChange={setAdvancedFilter}
          onCloseFilterDrawer={() => setFilterDrawerOpen(false)}
          onOpenFilterDrawer={() => setFilterDrawerOpen(true)}
          onRemoveAdvancedFilter={removeAdvancedFilter}
          onResetAdvancedFilters={resetAdvancedFilters}
          onResetDiscovery={resetDiscovery}
          onSuggestionSelect={selectRecentSearch}
          onToggleFavorite={toggleFavorite}
          onViewEvent={viewEvent}
        />
      )}
    </>
  );
}
