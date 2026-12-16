import type { AttendeeUser } from "../features/auth";
import type { AuthStatus } from "../features/auth/hooks/useAuth.ts";
import type { ReactNode } from "react";
import type { AttendeePath, AttendeeRoute } from "../routes/attendee-route";
import { AttendeeHeader } from "./AttendeeHeader";
import { AttendeeFooter } from "./AttendeeFooter";

type AttendeeLayoutProps = {
  activeRoute: AttendeeRoute;
  authError: string;
  canRetryAuth: boolean;
  authenticatedUser: AttendeeUser | null;
  authStatus: AuthStatus;
  children: ReactNode;
  notice: string;
  onLogout: () => Promise<void>;
  onNavigate: (path: AttendeePath) => void;
  onNavigateToOrganizerHome: () => void;
  onRetryAuth: () => Promise<void>;
  profileName: string;
};

export function AttendeeLayout({
  activeRoute,
  authError,
  canRetryAuth,
  authenticatedUser,
  authStatus,
  children,
  notice,
  onLogout,
  onNavigate,
  onNavigateToOrganizerHome,
  onRetryAuth,
  profileName,
}: AttendeeLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-paper text-ink">
      <a
        className="fixed top-3 left-3 z-50 -translate-y-[150%] bg-pine px-4 py-[0.7rem] text-paper no-underline focus:translate-y-0"
        href="#main-content"
      >
        Bỏ qua đến nội dung chính
      </a>
      <AttendeeHeader
        activeRoute={activeRoute}
        authStatus={authStatus}
        authenticatedUser={authenticatedUser}
        onLogout={onLogout}
        onNavigate={onNavigate}
        onNavigateToOrganizerHome={onNavigateToOrganizerHome}
        profileName={profileName}
      />
      {authError ? (
        <div
          className="border-b border-error/30 bg-paper-deep py-3"
          role="alert"
        >
          <div className="attendee-container flex flex-wrap items-center justify-between gap-3 text-sm text-error">
            <span>{authError}</span>
            {canRetryAuth ? (
              <button
                className="border border-error/40 bg-paper px-3 py-1.5 font-bold"
                type="button"
                onClick={() => void onRetryAuth()}
              >
                Thử lại
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
      <AttendeeFooter onNavigate={onNavigate} />
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {notice}
      </div>
    </div>
  );
}
