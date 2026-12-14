import { lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  Navigate,
} from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  ArrowRight,
  ChartNoAxesCombined,
  PanelTopOpen,
  SlidersHorizontal,
  GitFork,
  Moon,
  Sun,
} from "lucide-react";
import { Brand, Chart, colors } from "./ui";
import { sample, money, categories, type Obj } from "./data";
import { auth, api, reason } from "./auth";
import "./style.css";
import { Shared } from "./Share";
const Workspace = lazy(() => import("./Workspace"));
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
export function Theme() {
  const [dark, set] = useState(
    document.documentElement.classList.contains("dark"),
  );
  return (
    <button
      aria-label="Change theme"
      onClick={() => {
        document.documentElement.classList.toggle("dark");
        localStorage.theme = dark ? "light" : "dark";
        set(!dark);
      }}
    >
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
function Home() {
  const go = useNavigate(),
    [months, set] = useState(60);
  const q = useQuery({
    queryKey: ["demo", months],
    queryFn: async () =>
      (await api.post("/demo", { ...sample(), months })).data,
    staleTime: 300000,
  });
  return (
    <div className="wrap">
      <header>
        <Brand />
        <nav>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="actions">
          <Theme />
          {auth && <a href="/login">Sign in</a>}
          <button className="primary" onClick={() => go("/app")}>
            Get started <ArrowRight size={16} />
          </button>
        </div>
      </header>
      <div className="hero">
        <div>
          <span className="tag">
            <GitFork size={16} /> PERSONAL DECISION SIMULATOR
          </span>
          <h1>
            Make important decisions with a{" "}
            <span>clearer view of the future.</span>
          </h1>
          <p className="lead">
            Compare your options, explore possible outcomes and understand the
            risks before making your next move.
          </p>
          <div className="actions">
            <button className="primary" onClick={() => go("/app/new")}>
              New decision <ArrowRight size={18} />
            </button>
            <button onClick={() => go("/example")}>
              <PanelTopOpen size={18} />
              Try the example
            </button>
          </div>
          <p>
            <small>Explore the example without an account.</small>
          </p>
        </div>
        <div className="panel preview">
          <div className="row">
            <span className="tag">EXAMPLE · CAREER</span>
            <small>Illustrative inputs</small>
          </div>
          <h2 style={{ marginTop: 16 }}>Two offers, two cities</h2>
          {q.data ? (
            <>
              <div className="grid2" style={{ gridTemplateColumns: "1fr 1fr" }}>
                {q.data.rows.map((r: Obj, i: number) => (
                  <div key={r.name}>
                    <b style={{ color: colors[i] }}>● {r.name}</b>
                    <div className="stat">
                      {money(r.savings)}
                      <small> / mo</small>
                    </div>
                    <small>saved on ₹{i ? 6 : 4} LPA</small>
                  </div>
                ))}
              </div>
              <div className="line" />
              <div className="row">
                <b>Cumulative savings</b>
                <div>
                  {[12, 36, 60].map((m) => (
                    <button
                      key={m}
                      style={{ padding: "4px 11px", minHeight: 34 }}
                      className={m === months ? "selected" : ""}
                      onClick={() => set(m)}
                    >
                      {m / 12}Y
                    </button>
                  ))}
                </div>
              </div>
              <Chart rows={q.data.rows} />
              <small>
                8% annual pay growth · 5% expense inflation · Estimates only
              </small>
            </>
          ) : (
            <p>
              {q.error
                ? reason(q.error)
                : "Connecting to the simulation engine…"}
            </p>
          )}
        </div>
      </div>
      <section id="how">
        <h2>How it works</h2>
        <div className="grid3">
          {[GitFork, SlidersHorizontal, ChartNoAxesCombined].map((Icon, i) => (
            <div key={i}>
              <Icon color="var(--a)" />
              <h3>
                {
                  [
                    "Describe your decision",
                    "Explore possible futures",
                    "Make an informed choice",
                  ][i]
                }
              </h3>
              <p>
                {
                  [
                    "Compare two to five alternatives and set your priorities.",
                    "Change costs and growth rates to see how the outcome shifts.",
                    "Check risks, review the trade-offs and save a plan.",
                  ][i]
                }
              </p>
            </div>
          ))}
        </div>
      </section>
      <section id="features">
        <h2>Compare a job offer, a move or a loan</h2>
        <p>
          Explore cash flow, simulated ranges and preference scores. Export your
          findings as a report.
        </p>
        <div className="actions">
          {categories.map((c) => (
            <button key={c} onClick={() => go("/app/new?category=" + c)}>
              {c}
            </button>
          ))}
        </div>
      </section>
      <section id="faq">
        <h2>Frequently asked questions</h2>
        <details>
          <summary>Can I rely on a projection?</summary>Outcomes depend on the
          assumptions you choose. They are estimates and carry no guarantee.
        </details>
        <details id="method">
          <summary>How are the numbers calculated?</summary>Monthly take-home
          less costs, loans and initial expenses gives cumulative savings.
          Seeded annual growth shocks generate ranges. Relative scores use your
          chosen weights.
        </details>
        <details id="privacy">
          <summary>Where does my information go?</summary>Saved decisions go to
          the configured database. Drafts stay in this browser session. External
          generative AI is off. Local mode shares one profile on this machine.
        </details>
      </section>
      <footer className="row pb-8">
        <Brand />
        <a href="#privacy">Privacy</a>
        <a href="#method">Methodology & limitations</a>
        <small>Better decisions. Clearer futures.</small>
      </footer>
    </div>
  );
}
function Login({ reset = false }) {
  const [mode, set] = useState(reset ? "Reset password" : "Sign in"),
    [msg, show] = useState("");
  if (!auth) return <Navigate to="/app" />;
  const target = location.origin + "/app";
  return (
    <main style={{ maxWidth: 490 }}>
      <Brand />
      <form
        className="panel stack mt-8"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const email = String(f.get("email")),
            password = String(f.get("password"));
          const r = await (mode === "Register"
            ? auth!.signUp({
                email,
                password,
                options: { emailRedirectTo: target },
              })
            : mode === "Forgot password"
              ? auth!.resetPasswordForEmail(email, {
                  redirectTo: location.origin + "/reset",
                })
              : reset
                ? auth!.updateUser({ password })
                : auth!.signInWithPassword({ email, password }));
          if (r.error) show(r.error.message);
          else if (mode === "Sign in" || reset) location.assign("/app");
          else show("Check your email to continue in this browser.");
        }}
      >
        <h1>{mode}</h1>
        {!reset && (
          <label>
            Email
            <input name="email" type="email" required />
          </label>
        )}
        {mode !== "Forgot password" && (
          <label>
            Password
            <input type="password" name="password" required minLength={8} />
          </label>
        )}
        <button className="primary">{mode}</button>
        {!reset && (
          <>
            <button
              type="button"
              onClick={async () => {
                const { error } = await auth!.signInWithOAuth({
                  provider: "google",
                  options: { redirectTo: target },
                });
                if (error) show(error.message);
              }}
            >
              Continue with Google
            </button>
            {["Sign in", "Register", "Forgot password"]
              .filter((x) => x !== mode)
              .map((x) => (
                <button key={x} type="button" onClick={() => set(x)}>
                  {x}
                </button>
              ))}
          </>
        )}
        <span role="status">{msg}</span>
      </form>
    </main>
  );
}
function App() {
  const [user, set] = useState<string | null | undefined>(
    auth ? undefined : "local",
  );
  useEffect(() => {
    const sub = auth?.onAuthStateChange((_, session) => {
      set(session?.user.id || null);
      if (!session) {
        client.clear();
        sessionStorage.clear();
      }
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  return (
    <Suspense fallback={<p>Loading workspace…</p>}>
      <Routes>
        <Route path="/shared" element={<Shared />} />
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/reset" element={<Login reset />} />
        <Route path="/example" element={<Workspace demo />} />
        <Route
          path="/app/*"
          element={
            user === undefined ? (
              <p>Checking session…</p>
            ) : user ? (
              <Workspace key={user} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Suspense>
  );
}
document.documentElement.classList.toggle(
  "dark",
  localStorage.theme === "dark",
);
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
