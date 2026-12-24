import { useRef, useState, type MouseEvent } from "react";
import type {
  EventDiscoveryFilters,
  EventFilterChip,
  EventSortOption,
} from "../../helpers/event-discovery-filter-state";
import type { EventCardData } from "../../types/event";
import { AdvancedEventFilterSidebar } from "./AdvancedEventFilterSidebar";
import { EventCard } from "./EventCard";
import { EventDiscoveryEmptyState } from "./EventDiscoveryEmptyState";
import { EventDiscoveryToolbar } from "./EventDiscoveryToolbar";
import { EventFilterDrawer } from "../EventFilterDrawer";

type EventDiscoveryGridProps = {
  activeFilterChips: readonly EventFilterChip[];
  activeFilterCount: number;
  advancedFilters: EventDiscoveryFilters;
  events: readonly EventCardData[];
  favoriteEventIds: readonly string[];
  isFilterDrawerOpen: boolean;
  onAdvancedFilterChange: <K extends keyof EventDiscoveryFilters>(
    field: K,
    value: EventDiscoveryFilters[K],
  ) => void;
  onCloseFilterDrawer: () => void;
  onOpenFilterDrawer: () => void;
  onRemoveAdvancedFilter: (id: EventFilterChip["id"]) => void;
  onResetAdvancedFilters: () => void;
  onResetDiscovery: () => void;
  onSuggestionSelect: (query: string) => void;
  onToggleFavorite: (event: EventCardData, isFavorite: boolean) => void;
  onViewEvent: (
    event: EventCardData,
    clickEvent: MouseEvent<HTMLAnchorElement>,
  ) => void;
};

export function EventDiscoveryGrid({
  activeFilterChips,
  activeFilterCount,
  advancedFilters,
  events,
  favoriteEventIds,
  isFilterDrawerOpen,
  onAdvancedFilterChange,
  onCloseFilterDrawer,
  onOpenFilterDrawer,
  onRemoveAdvancedFilter,
  onResetAdvancedFilters,
  onResetDiscovery,
  onSuggestionSelect,
  onToggleFavorite,
  onViewEvent,
}: EventDiscoveryGridProps) {
  const mobileFilterButtonRef = useRef<HTMLButtonElement>(null);
  const [isSidebarExpanded, setSidebarExpanded] = useState(true);

  return (
    <section
      id="discover-events"
      className="min-h-svh snap-start py-[clamp(3.5rem,7vw,6.5rem)]"
      aria-labelledby="discover-events-title"
    >
      <div className="mx-auto w-[calc(100%-clamp(2rem,5vw,6rem))]">
        <EventDiscoveryToolbar
          activeFilterChips={activeFilterChips}
          activeFilterCount={activeFilterCount}
          filterButtonRef={mobileFilterButtonRef}
          filters={advancedFilters}
          resultCount={events.length}
          onOpenMobileFilters={onOpenFilterDrawer}
          onRemoveFilter={onRemoveAdvancedFilter}
          onResetFilters={onResetAdvancedFilters}
          onSortChange={(sort: EventSortOption) =>
            onAdvancedFilterChange("sort", sort)
          }
        />

        <button
          type="button"
          className="mt-6 hidden rounded-md border border-line bg-surface px-4 py-2 text-sm font-bold text-blue-deep min-[1101px]:inline-flex"
          aria-expanded={isSidebarExpanded}
          aria-controls="discovery-filter-sidebar"
          onClick={() => setSidebarExpanded((current) => !current)}
        >
          {isSidebarExpanded ? "← Thu gọn bộ lọc" : "→ Mở rộng bộ lọc"}
        </button>
        <div
          className={`mt-7 grid items-start gap-5 ${isSidebarExpanded ? "min-[1101px]:grid-cols-[minmax(15rem,18rem)_minmax(0,1fr)]" : "grid-cols-1"}`}
        >
          {isSidebarExpanded && (
            <div
              id="discovery-filter-sidebar"
              className="hidden min-[1101px]:block"
            >
              <AdvancedEventFilterSidebar
                filters={advancedFilters}
                hasActiveFilters={activeFilterCount > 0}
                onChange={onAdvancedFilterChange}
                onReset={onResetAdvancedFilters}
              />
            </div>
          )}
          {events.length > 0 ? (
            <div className="grid min-w-0 grid-cols-1 gap-5 min-[769px]:grid-cols-2 min-[1101px]:grid-cols-3">
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  isFavorite={favoriteEventIds.includes(event.id)}
                  onToggleFavorite={onToggleFavorite}
                  onViewEvent={onViewEvent}
                />
              ))}
            </div>
          ) : (
            <EventDiscoveryEmptyState
              onReset={onResetDiscovery}
              onSuggestionSelect={onSuggestionSelect}
            />
          )}
        </div>
      </div>
      <EventFilterDrawer
        activeFilterCount={activeFilterCount}
        filters={advancedFilters}
        isOpen={isFilterDrawerOpen}
        onApply={onCloseFilterDrawer}
        onChange={onAdvancedFilterChange}
        onClose={onCloseFilterDrawer}
        onReset={onResetAdvancedFilters}
        returnFocus={mobileFilterButtonRef}
      />
    </section>
  );
}
