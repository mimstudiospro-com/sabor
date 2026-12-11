import { useEffect, useState } from "react";
import { fetchPublishedReviews } from "./lib/reviews";
import type { ReviewRow } from "./lib/reviews";
import { fetchPublishedTop5Lists } from "./lib/top5";
import type { Top5ListRow } from "./lib/top5";
import { consumeOAuthReturn, fetchIsAdmin, getDisplayName, signOut, useSession } from "./lib/auth";
import { parseHash } from "./lib/routes";
import type { Route } from "./lib/routes";
import { supabaseConfigured } from "./lib/supabase";
import { t } from "./lib/i18n";
import HomePage from "./components/HomePage";
import ReviewPage from "./components/ReviewPage";
import SignInPage from "./components/SignInPage";
import ReviewEditor from "./components/ReviewEditor";
import Top5Page from "./components/Top5Page";
import Top5Editor from "./components/Top5Editor";
import LegalPage from "./components/LegalPage";

function routeFromHash(): Route {
  return parseHash(window.location.hash);
}

function Shell() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [top5Lists, setTop5Lists] = useState<Top5ListRow[]>([]);
  const [top5Loading, setTop5Loading] = useState(true);
  const { user } = useSession();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchPublishedReviews()
      .then((all) => {
        if (!cancelled) setReviews(all);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Failed to load reviews");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Top 5 lists load separately from reviews: the fetch is defensive
  // (it returns [] when the Top 5 tables do not exist yet), so the
  // home page never waits on — or breaks over — the new tables.
  useEffect(() => {
    let cancelled = false;
    void fetchPublishedTop5Lists()
      .then((lists) => {
        if (!cancelled) setTop5Lists(lists);
      })
      .catch(() => {
        if (!cancelled) setTop5Lists([]);
      })
      .finally(() => {
        if (!cancelled) setTop5Loading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // After a Google OAuth callback lands on the bare origin (no hash),
  // take the user back to the page they were on when they clicked
  // "Continue with Google" — or home when there was none. Only when
  // the URL has no hash: a stale key from an abandoned attempt must
  // not yank the user away from wherever they are.
  useEffect(() => {
    if (!user) return;
    const hash = window.location.hash;
    if (hash && hash !== "#/" && hash !== "#/signin") return;
    const backTo = consumeOAuthReturn();
    if (backTo && backTo !== hash) {
      window.location.hash = backTo;
    }
  }, [user]);

  // Admin status is a UI convenience only — RLS enforces review
  // writes server-side regardless of what the header shows.
  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setIsAdmin(false);
      return;
    }
    void fetchIsAdmin(user?.id ?? null).then((admin) => {
      if (!cancelled) setIsAdmin(admin);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-canvas text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-amber-500/15 bg-black/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4">
          <div className="flex flex-col gap-1">
            <a href="#/" className="flex items-center gap-2.5">
              <img src="./favicon.svg" alt="" className="h-8 w-8" />
              <span className="font-display text-2xl font-black tracking-tight">
                SA<span className="text-saffron">BOR</span>
              </span>
            </a>
            <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500 lg:block">
              {t("tagline")}
            </span>
          </div>
          <nav className="flex items-center gap-4 text-sm font-bold">
            <a href="#/" className="text-zinc-300 hover:text-saffron">
              {t("reviews")}
            </a>
            {isAdmin && (
              <a href="#/write" className="text-zinc-300 hover:text-saffron">
                {t("write")}
              </a>
            )}
            {isAdmin && (
              <a href="#/top5/write" className="text-zinc-300 hover:text-saffron">
                {t("top5Write")}
              </a>
            )}
            {user ? (
              <>
                <span className="hidden max-w-40 truncate text-xs text-zinc-500 sm:block" title={user.email}>
                  {getDisplayName(user)}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="text-zinc-300 hover:text-saffron"
                >
                  {t("signOut")}
                </button>
              </>
            ) : (
              <a href="#/signin" className="text-zinc-300 hover:text-saffron">
                {t("signIn")}
              </a>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        {route.view === "privacy" || route.view === "terms" ? (
          <LegalPage kind={route.view} />
        ) : route.view === "review" ? (
          <ReviewPage slug={route.slug} />
        ) : route.view === "top5" ? (
          <Top5Page slug={route.slug} />
        ) : route.view === "signin" ? (
          <SignInPage />
        ) : route.view === "write" || route.view === "write-edit" ? (
          <ReviewEditor
            reviewId={route.view === "write-edit" ? route.id : null}
            user={user}
            isAdmin={isAdmin}
          />
        ) : route.view === "top5-write" || route.view === "top5-write-edit" ? (
          <Top5Editor
            listId={route.view === "top5-write-edit" ? route.id : null}
            user={user}
            isAdmin={isAdmin}
          />
        ) : (
          <HomePage
            reviews={reviews}
            loading={loading}
            loadError={loadError}
            configured={supabaseConfigured}
            top5Lists={top5Lists}
            top5Loading={top5Loading}
          />
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-4 py-6 text-sm text-zinc-500 sm:flex-row sm:items-center">
          <span>
            <span className="font-black text-zinc-300">Sabor</span> — {t("footerLine")}
          </span>
          <span className="flex shrink-0 flex-wrap items-center gap-4">
            <a href="#/privacy" className="font-bold text-zinc-400 hover:text-saffron">
              Privacy
            </a>
            <a href="#/terms" className="font-bold text-zinc-400 hover:text-saffron">
              Terms
            </a>
            <span className="whitespace-nowrap">© {new Date().getFullYear()} mimstudiospro</span>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return <Shell />;
}
