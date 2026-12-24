import { useCallback, useEffect, useRef, useState } from "react";
import { AuthPage, useAuth } from "./features/auth";
import {
  PrimaryCheckoutPage,
  PrimaryOrderResultPage,
  type PrimaryCheckoutSubmission,
} from "./features/checkout";
import {
  EventDetailPage,
  EventDiscoveryPage,
  SavedEventsPage,
} from "./features/events";
import { AdminApplication } from "./pages/AdminApplication.tsx";
import { getPostAuthenticationPath } from "./pages/admin-access.ts";
import { OrganizerApplication } from "./pages/OrganizerApplication.tsx";
import { useAdminWorkspace } from "./features/admin/hooks/use-admin-workspace.ts";
import { useOrganizerWorkspace } from "./features/organizer/hooks/use-organizer-workspace.ts";
import {
  createAttendeeOrder,
  OrderDetailPage,
  OrderHistoryPage,
  type AttendeeOrder,
  type PrimaryCheckoutSelection,
} from "./features/orders";
import { RefundHistoryPage, RefundRequestDetailPage } from "./features/refund";
import { CustomerProfilePage, type CustomerProfile } from "./features/profile";
import {
  CreateResaleListingPage,
  findResaleListings,
  MyResaleListingsPage,
  ResaleCheckoutPage,
  ResaleListingPage,
  ResaleMarketplacePage,
  ResaleResultPage,
  updateResaleListingStatus,
  type ResaleListing,
} from "./features/resale";
import {
  OwnedTicketsPage,
  DetailTicketPage,
  type OwnedTicket,
} from "./features/tickets";
import { AttendeeLayout } from "./layouts/AttendeeLayout";
import {
  getAttendeeEventId,
  getAttendeeOrderId,
  getAttendeeRefundId,
  getAttendeeResaleListingId,
  getAttendeeRoute,
  getAttendeeTicketId,
  getPrimaryCheckoutEventId,
  getPrimaryCheckoutOrderId,
  getResaleSellTicketId,
  type AttendeePath,
  type AttendeeRoute,
} from "./routes/attendee-route";
import { isAdminPath, type AdminPath } from "./routes/admin-route";
import { isOrganizerPath, type OrganizerPath } from "./routes/organizer-route";

type State = {
  profile: CustomerProfile;
  tickets: readonly OwnedTicket[];
  orders: readonly AttendeeOrder[];
  listings: readonly ResaleListing[];
  selection: PrimaryCheckoutSelection | null;
  primaryOrder: AttendeeOrder | null;
  completedListingIds: ReadonlySet<string>;
};
type Actions = {
  navigate: (path: AttendeePath) => void;
  notice: (value: string) => void;
  saveProfile: (value: CustomerProfile) => void;
  startCheckout: (value: PrimaryCheckoutSelection) => void;
  completePrimary: (value: PrimaryCheckoutSubmission) => void;
  sellTicket: (ticket: OwnedTicket) => void;
  publishListing: (listing: ResaleListing) => void;
  withdrawListing: (id: string) => void;
};
type OrganizerNavigationGuard = (destination: string) => boolean;

const historyIndexKey = "__ticketlyNavigationIndex";

function getCurrentPath() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function createSessionId(prefix: "ORD" | "RS") {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function getHistoryIndex(state: unknown) {
  if (typeof state !== "object" || state === null) return null;
  const value = (state as Record<string, unknown>)[historyIndexKey];
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function withHistoryIndex(index: number) {
  const currentState = window.history.state;
  return {
    ...(typeof currentState === "object" && currentState !== null
      ? currentState
      : {}),
    [historyIndexKey]: index,
  };
}

function AttendeePage({
  route,
  pathname,
  state,
  actions,
  authStatus,
}: {
  route: AttendeeRoute;
  pathname: string;
  state: State;
  actions: Actions;
  authStatus: "restoring" | "anonymous" | "authenticated";
}) {
  const eventId = getAttendeeEventId(pathname) ?? "";
  if (route === "saved-events")
    return (
      <SavedEventsPage
        onNavigate={actions.navigate}
        onNoticeChange={actions.notice}
      />
    );
  if (route === "event-detail")
    return (
      <EventDetailPage
        key={pathname}
        eventId={eventId}
        authStatus={authStatus}
        onNavigate={actions.navigate}
        onStartCheckout={actions.startCheckout}
      />
    );
  if (route === "primary-checkout")
    return (
      <PrimaryCheckoutPage
        key={pathname}
        selection={state.selection}
        onComplete={actions.completePrimary}
        onNavigate={actions.navigate}
      />
    );
  if (route === "primary-result")
    return (
      <PrimaryOrderResultPage
        eventId={getPrimaryCheckoutEventId(pathname) ?? ""}
        orderId={getPrimaryCheckoutOrderId(pathname)}
        order={state.primaryOrder}
        onNavigate={actions.navigate}
      />
    );
  if (route === "orders")
    return <OrderHistoryPage onNavigate={actions.navigate} />;
  if (route === "refunds")
    return <RefundHistoryPage onNavigate={actions.navigate} />;
  if (route === "refund-detail")
    return (
      <RefundRequestDetailPage
        refundId={getAttendeeRefundId(pathname) ?? ""}
        onNavigate={actions.navigate}
      />
    );
  if (route === "order-detail")
    return (
      <OrderDetailPage
        orderId={getAttendeeOrderId(pathname) ?? ""}
        onNavigate={actions.navigate}
      />
    );
  if (route === "ticket-status")
    return (
      <DetailTicketPage
        ticketId={getAttendeeTicketId(pathname) ?? ""}
        onNavigate={actions.navigate}
        onSellTicket={actions.sellTicket}
      />
    );
  if (route === "tickets")
    return (
      <OwnedTicketsPage
        onNavigate={actions.navigate}
        onSellTicket={actions.sellTicket}
      />
    );
  if (route === "profile")
    return (
      <CustomerProfilePage
        profile={state.profile}
        tickets={state.tickets}
        onNavigate={actions.navigate}
        onNoticeChange={actions.notice}
        onSaveProfile={actions.saveProfile}
      />
    );
  if (route === "resale-sell")
    return (
      <CreateResaleListingPage
        ticketId={getResaleSellTicketId(pathname) ?? ""}
        tickets={state.tickets}
        profile={state.profile}
        onPublish={actions.publishListing}
        onNavigate={actions.navigate}
      />
    );
  if (route === "my-resale-listings")
    return (
      <MyResaleListingsPage
        listings={state.listings}
        onNavigate={actions.navigate}
        onWithdraw={actions.withdrawListing}
      />
    );
  const listingId = getAttendeeResaleListingId(pathname) ?? "";
  if (route === "resale-checkout")
    return (
      <ResaleCheckoutPage
        listingId={listingId}
        listings={state.listings}
        onNavigate={actions.navigate}
        profile={state.profile}
      />
    );
  if (route === "resale-result")
    return (
      <ResaleResultPage listingId={listingId} onNavigate={actions.navigate} />
    );
  if (route === "resale-listing")
    return (
      <ResaleListingPage
        completedListingIds={state.completedListingIds}
        listingId={listingId}
        listings={state.listings}
        onNavigate={actions.navigate}
      />
    );
  if (route === "resale")
    return (
      <ResaleMarketplacePage
        completedListingIds={state.completedListingIds}
        listings={state.listings}
        onNavigate={actions.navigate}
      />
    );
  return (
    <EventDiscoveryPage
      authStatus={authStatus}
      onNavigate={actions.navigate}
      onNoticeChange={actions.notice}
    />
  );
}

function App() {
  return <AttendeeApplication />;
}

function AttendeeApplication() {
  const adminWorkspace = useAdminWorkspace();
  const auth = useAuth(true);
  const organizerWorkspace = useOrganizerWorkspace(auth);
  const { clearLastOperation: clearAdminLastOperation } = adminWorkspace;
  const { clearLastOperation: clearOrganizerLastOperation } =
    organizerWorkspace;
  const [pathname, setPathname] = useState(getCurrentPath);
  const [route, setRoute] = useState(() => getAttendeeRoute(getCurrentPath()));
  const [notice, setNotice] = useState("");
  const [profileOverride, setProfile] = useState<CustomerProfile | null>(null);
  const profile: CustomerProfile =
    profileOverride && auth.user && profileOverride.email === auth.user.email
      ? profileOverride
      : {
          fullName: auth.user?.fullName ?? "",
          email: auth.user?.email ?? "",
          phone: auth.user?.phone ?? "",
        };
  const [orders, setOrders] = useState<AttendeeOrder[]>([]);
  const [tickets] = useState<OwnedTicket[]>([]);
  const [listings, setListings] = useState<ResaleListing[]>([]);
  const [selection, setSelection] = useState<PrimaryCheckoutSelection | null>(
    null,
  );
  const [primaryOrderId, setPrimaryOrderId] = useState<string | null>(null);
  const [completedListingIds] = useState<Set<string>>(() => new Set());
  const acceptedPathRef = useRef(pathname);
  const historyIndexRef = useRef(0);
  const restoringHistoryIndexRef = useRef<number | null>(null);
  const resaleListingsFetchedForUserRef = useRef<string | null | undefined>(
    undefined,
  );
  const organizerNavigationGuardRef = useRef<OrganizerNavigationGuard | null>(
    null,
  );
  // One-shot flag: a confirmed event_created redirect must keep the organizer success
  // notice, but acceptNavigation normally clears it on every navigation. When set, the
  // next acceptNavigation preserves the organizer lastOperation exactly once.
  const preserveOrganizerNoticeRef = useRef(false);

  const acceptNavigation = useCallback(
    (nextPath: string) => {
      acceptedPathRef.current = nextPath;
      setPathname(nextPath);
      setRoute(getAttendeeRoute(nextPath));
      setNotice("");
      clearAdminLastOperation();
      if (preserveOrganizerNoticeRef.current)
        preserveOrganizerNoticeRef.current = false;
      else clearOrganizerLastOperation();
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() =>
        document.getElementById("main-content")?.focus(),
      );
    },
    [clearAdminLastOperation, clearOrganizerLastOperation],
  );

  const navigateToPath = useCallback(
    (nextPath: string) => {
      if (acceptedPathRef.current === nextPath) return;
      const nextIndex = historyIndexRef.current + 1;
      window.history.pushState(withHistoryIndex(nextIndex), "", nextPath);
      historyIndexRef.current = nextIndex;
      acceptNavigation(nextPath);
    },
    [acceptNavigation],
  );

  const navigate = useCallback(
    (path: AttendeePath) => navigateToPath(path),
    [navigateToPath],
  );
  const navigateAdmin = useCallback(
    (path: AdminPath) => navigateToPath(path),
    [navigateToPath],
  );
  const navigateOrganizer = useCallback(
    (path: OrganizerPath) => navigateToPath(path),
    [navigateToPath],
  );
  // Navigate to the My-events list after a confirmed create while keeping the success
  // notice; the flag is consumed by the next acceptNavigation, then falls back to normal.
  const navigateOrganizerPreservingNotice = useCallback(
    (path: OrganizerPath) => {
      preserveOrganizerNoticeRef.current = true;
      navigateToPath(path);
      preserveOrganizerNoticeRef.current = false;
    },
    [navigateToPath],
  );
  const registerOrganizerNavigationGuard = useCallback(
    (guard: OrganizerNavigationGuard | null) => {
      organizerNavigationGuardRef.current = guard;
    },
    [],
  );

  useEffect(() => {
    let active = true;
    if (auth.status === "restoring") return;
    const userId = auth.user?.id ?? null;
    if (
      route !== "resale" &&
      resaleListingsFetchedForUserRef.current === userId
    ) {
      return;
    }
    resaleListingsFetchedForUserRef.current = userId;

    const loadResaleListings = async () => {
      try {
        const { data } = await findResaleListings();
        if (active) setListings(data.listings);
      } catch {
        if (active)
          setNotice("Không thể tải danh sách vé resale. Vui lòng thử lại sau.");
      }
    };

    void loadResaleListings();
    return () => {
      active = false;
    };
  }, [auth.status, auth.user?.id, route]);

  useEffect(() => {
    const initialIndex = getHistoryIndex(window.history.state);
    if (initialIndex === null) {
      window.history.replaceState(
        withHistoryIndex(0),
        "",
        window.location.href,
      );
      historyIndexRef.current = 0;
    } else {
      historyIndexRef.current = initialIndex;
    }

    const pop = (event: PopStateEvent) => {
      const nextPath = getCurrentPath();
      const currentPath = acceptedPathRef.current;
      const nextIndex = getHistoryIndex(event.state);
      if (
        restoringHistoryIndexRef.current !== null &&
        restoringHistoryIndexRef.current === nextIndex
      ) {
        historyIndexRef.current = nextIndex;
        restoringHistoryIndexRef.current = null;
        return;
      }
      if (nextPath === currentPath) {
        if (nextIndex !== null) historyIndexRef.current = nextIndex;
        return;
      }

      const shouldAllow =
        !isOrganizerPath(currentPath) ||
        !organizerNavigationGuardRef.current ||
        organizerNavigationGuardRef.current(nextPath);
      if (!shouldAllow) {
        if (nextIndex !== null && nextIndex !== historyIndexRef.current) {
          restoringHistoryIndexRef.current = historyIndexRef.current;
          window.history.go(historyIndexRef.current - nextIndex);
        } else {
          window.history.replaceState(
            withHistoryIndex(historyIndexRef.current),
            "",
            currentPath,
          );
        }
        return;
      }

      if (nextIndex === null) {
        historyIndexRef.current = 0;
        window.history.replaceState(
          withHistoryIndex(0),
          "",
          window.location.href,
        );
      } else {
        historyIndexRef.current = nextIndex;
      }
      acceptNavigation(nextPath);
    };

    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [acceptNavigation]);

  const startCheckout = useCallback(
    (value: PrimaryCheckoutSelection) => {
      setSelection(value);
      navigate(`/events/${value.eventId}/checkout`);
    },
    [navigate],
  );
  const completePrimary = useCallback(
    (submission: PrimaryCheckoutSubmission) => {
      const id = createSessionId("ORD");
      const order = createAttendeeOrder({
        id,
        source: "primary",
        status: submission.outcome,
        eventId: submission.selection.eventId,
        eventTitle: submission.selection.eventTitle,
        buyer: submission.buyer,
        items: [
          {
            label: submission.selection.ticketTierName,
            quantity: submission.selection.quantity,
            unitPrice: submission.selection.unitPrice,
          },
        ],
        issuedTicketIds: [],
      });
      setOrders((current) => [order, ...current]);
      setPrimaryOrderId(id);
      navigate(`/events/${submission.selection.eventId}/checkout/result`);
    },
    [navigate],
  );
  const publishListing = useCallback(
    (listing: ResaleListing) => {
      setListings((current) => [listing, ...current]);
      navigate(`/resale/${listing.id}`);
    },
    [navigate],
  );
  const withdrawListing = useCallback((id: string) => {
    setListings((current) =>
      updateResaleListingStatus(current, id, "withdrawn"),
    );
  }, []);

  if (isAdminPath(pathname)) {
    return (
      <AdminApplication
        pathname={pathname}
        workspace={adminWorkspace}
        accessToken={auth.accessToken}
        authStatus={auth.status}
        authUser={auth.user}
        onPathnameChange={navigateAdmin}
        onExitToAttendee={() => navigate("/")}
      />
    );
  }

  if (isOrganizerPath(pathname)) {
    return (
      <OrganizerApplication
        pathname={pathname}
        workspace={organizerWorkspace}
        onPathnameChange={navigateOrganizer}
        onNavigatePreservingNotice={navigateOrganizerPreservingNotice}
        onExitToAttendee={() => navigate("/")}
        registerNavigationGuard={registerOrganizerNavigationGuard}
      />
    );
  }

  const state: State = {
    profile,
    tickets,
    orders,
    listings,
    selection,
    primaryOrder: orders.find((order) => order.id === primaryOrderId) ?? null,
    completedListingIds,
  };
  const actions: Actions = {
    navigate,
    notice: setNotice,
    saveProfile: setProfile,
    startCheckout,
    completePrimary,
    sellTicket: (ticket) => navigate(`/resale/sell/${ticket.id}`),
    publishListing,
    withdrawListing,
  };
  if (route === "login" || route === "register") {
    return (
      <AuthPage
        key={route}
        mode={route}
        onAuthenticated={(role, session) => {
          if (session) auth.authenticate(session);
          navigateToPath(getPostAuthenticationPath(role));
        }}
        onNavigateMode={(mode) => navigate(`/${mode}`)}
      />
    );
  }
  return (
    <AttendeeLayout
      activeRoute={route}
      notice={notice}
      onNavigate={navigate}
      onNavigateToOrganizerHome={() => navigateOrganizer("/organizer")}
      authStatus={auth.status}
      authenticatedUser={auth.user}
      authError={auth.error?.message ?? ""}
      canRetryAuth={auth.canRetry}
      onLogout={async () => {
        await auth.logout();
        setListings([]);
        navigate("/");
      }}
      onRetryAuth={auth.refresh}
      profileName={profile.fullName}
    >
      <AttendeePage
        route={route}
        pathname={pathname}
        state={state}
        actions={actions}
        authStatus={auth.status}
      />
    </AttendeeLayout>
  );
}

export default App;
