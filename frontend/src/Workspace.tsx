import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Plus,
  Folder,
  ChartColumn,
  MessageSquare,
  MapPin,
  Calculator,
  Briefcase,
  Target,
  FileText,
  Bell,
  Settings,
  BookOpen,
  PanelLeft,
  LogOut,
  Activity,
} from "lucide-react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { Theme } from "./main";
import { Brand, Field } from "./ui";
import { api, auth, reason } from "./auth";
import { type Obj, sample, download, money } from "./data";
import { Wizard, Results, Priorities } from "./Decision";
import { City, Finance, Career, Goals, Assistant } from "./Planners";
const links = [
  "Overview",
  "New decision",
  "My decisions",
  "Compare scenarios",
  "AI assistant",
  "Explore cities",
  "Financial planner",
  "Career planner",
  "Goals and milestones",
  "Reports",
  "Notifications",
  "Settings",
  "Help and methodology",
];
const paths = [
  "",
  "new",
  "saved",
  "compare",
  "assistant",
  "cities",
  "finance",
  "career",
  "goals",
  "reports",
  "notifications",
  "settings",
  "help",
  "admin",
];
const icons = [
  LayoutDashboard,
  Plus,
  Folder,
  ChartColumn,
  MessageSquare,
  MapPin,
  Calculator,
  Briefcase,
  Target,
  FileText,
  Bell,
  Settings,
  BookOpen,
  Activity,
];
const other: Record<string, string[]> = {
  Hindi: [
    "अवलोकन",
    "नया निर्णय",
    "मेरे निर्णय",
    "तुलना",
    "सहायक",
    "शहर",
    "वित्त",
    "करियर",
    "लक्ष्य",
    "रिपोर्ट",
    "सूचनाएं",
    "सेटिंग",
    "सहायता",
  ],
  Telugu: [
    "అవలోకనం",
    "కొత్త నిర్ణయం",
    "నా నిర్ణయాలు",
    "పోలిక",
    "సహాయకుడు",
    "నగరాలు",
    "ఆర్థిక ప్రణాళిక",
    "వృత్తి",
    "లక్ష్యాలు",
    "నివేదికలు",
    "సూచనలు",
    "సెట్టింగులు",
    "సహాయం",
  ],
};
export default function Workspace({ demo = false }: { demo?: boolean }) {
  if (demo)
    return (
      <main>
        <header>
          <Brand />
          <a href="/app" className="btn">
            Open workspace
          </a>
        </header>
        <Results demo original={sample()} />
      </main>
    );
  return <Shell />;
}
function Shell() {
  const path = useLocation(),
    go = useNavigate(),
    client = useQueryClient(),
    page = path.pathname.split("/")[2] || "";
  const [collapsed, toggle] = useState(false),
    [msg, show] = useState(""),
    [active, setActive] = useState<Obj | null>(() =>
      JSON.parse(sessionStorage.active || "null"),
    );
  const q = useQuery({
    queryKey: ["workspace"],
    queryFn: async () =>
      Object.fromEntries(
        await Promise.all(
          [
            "profile",
            "decisions",
            "goals",
            "notifications",
            "conversations",
            "runs",
          ].map(async (key) => [key, (await api.get("/" + key)).data]),
        ),
      ),
  });
  const admin = useQuery({
    queryKey: ["metrics"],
    queryFn: async () => (await api.get("/admin/metrics")).data,
  });
  const data = q.data || {},
    profile = data.profile || {},
    decisions: Obj[] = data.decisions || [],
    goals: Obj[] = data.goals || [],
    notifications: Obj[] = data.notifications || [];
  const labels = [
    ...(other[profile.language] || links),
    ...(admin.data ? ["Administration"] : []),
  ];
  function nav(p: string) {
    show("");
    go("/app/" + p);
    window.scrollTo(0, 0);
  }
  function remember(x: Obj) {
    setActive(x);
    sessionStorage.active = JSON.stringify(x);
  }
  function edit(d: Obj, id?: string) {
    remember({ d, id });
    nav("new");
  }
  async function reload() {
    await client.invalidateQueries({ queryKey: ["workspace"] });
  }
  async function notify(message: string) {
    if (profile.notify !== false)
      await api.post("/notifications", { message, read: false });
    await reload();
  }
  async function mutate(action: () => Promise<any>, message: string) {
    try {
      await action();
      await reload();
      show(message);
    } catch (e) {
      show(reason(e));
    }
  }
  const add = (kind: string, x: Obj) =>
    mutate(() => api.post("/" + kind, x), "Saved");
  const update = (kind: string, id: string, x: Obj) =>
    mutate(() => api.put("/" + kind + "/" + id, x), "Updated");
  const remove = (kind: string, id: string) => {
    if (confirm("Delete this record?"))
      return mutate(() => api.delete("/" + kind + "/" + id), "Deleted");
  };
  function open(d: Obj, r: Obj, id?: string) {
    remember({ d, r, id });
    nav("results");
  }
  async function save(d: Obj, r: Obj, check = false) {
    await mutate(
      async () => {
        if (check) {
          await api.patch("/profile", {
            checklist: [
              "Confirm net pay",
              "Check expenses",
              "Review growth",
            ].map((name) => ({ name, done: false })),
          });
          return;
        }
        const body = { d, r, complete: false };
        const id = active?.id;
        if (id) await api.put("/decisions/" + id, body);
        const saved = id || (await api.post("/decisions", body)).data.id;
        remember({ ...body, id: saved });
        await api.post("/runs", { ...body, decision: saved });
        await notify("Saved " + d.title);
      },
      check ? "Checklist saved to Overview" : "Decision saved",
    );
  }
  const navigate = (p: string) => {
    if (p === "new") {
      setActive(null);
      sessionStorage.removeItem("active");
    }
    nav(p);
  };
  const upcoming = [
    ...goals.map((g) => g.data),
    ...decisions.map((x) => x.data.d),
  ]
    .filter((x) => x.deadline >= format(new Date(), "yyyy-MM-dd"))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const finished = decisions.filter((x) => x.data.complete).length;
  function list(records: Obj[], history = false) {
    return records.length ? (
      records.map(({ data: x, id, updated_at }: Obj) => (
        <div key={id} className="panel">
          <small>
            {x.d.category} ·{" "}
            {format(new Date(updated_at), "dd MMM yyyy HH:mm:ss")}
          </small>
          <h3>{x.d.title}</h3>
          <p>{x.r.summary}</p>
          <div className="actions">
            {x.r.rows.map((r: Obj) => (
              <span key={r.name}>
                {r.name} · {money(r.total)}
              </span>
            ))}
          </div>
          <div className="line" />
          <div className="actions">
            <button onClick={() => open(x.d, x.r, history ? undefined : id)}>
              View results
            </button>
            {!history && (
              <>
                <button onClick={() => edit(x.d, id)}>Edit</button>
                <button onClick={() => add("decisions", x)}>Duplicate</button>
                <button
                  onClick={() =>
                    update("decisions", id, { ...x, complete: !x.complete })
                  }
                >
                  {x.complete ? "Reopen" : "Complete"}
                </button>
              </>
            )}
            <button onClick={() => remove(history ? "runs" : "decisions", id)}>
              Delete
            </button>
          </div>
        </div>
      ))
    ) : (
      <p>No saved decisions yet. Start a comparison and save it here.</p>
    );
  }
  function content() {
    if (q.error)
      return (
        <div role="alert">
          {reason(q.error)} <button onClick={() => q.refetch()}>Retry</button>
        </div>
      );
    if (!q.data) return <p role="status">Connecting to your workspace…</p>;
    switch (page) {
      case "new":
        return (
          <Wizard
            initial={active?.d}
            profile={profile}
            open={async (d: Obj, r: Obj) => {
              open(d, r, active?.id);
              await notify("Simulation completed · " + d.title);
            }}
          />
        );
      case "results":
        return active ? (
          <Results
            original={active.d}
            edit={(d: Obj) => edit(d, active.id)}
            save={save}
            notify={notify}
          />
        ) : (
          list(decisions)
        );
      case "saved":
        return list(decisions);
      case "reports":
      case "compare":
        return (
          <>
            <p>
              Saved versions show projected totals. Open any version to rerun,
              adjust priorities or export a report.
            </p>
            {list(data.runs, true)}
          </>
        );
      case "finance":
        return <Finance />;
      case "cities":
        return <City edit={edit} />;
      case "career":
        return <Career add={add} />;
      case "assistant":
        return (
          <Assistant
            {...{ add, remove, update, decisions }}
            records={data.conversations}
          />
        );
      case "goals":
        return (
          <Goals {...{ add, remove, update, decisions }} records={goals} />
        );
      case "notifications":
        return (
          <>
            {upcoming.map((x, i) => (
              <p key={i}>
                Due {x.deadline} · {x.title || x.name}
              </p>
            ))}
            {!notifications.length && <p>No activity yet.</p>}
            {notifications.map((x) => (
              <div className="panel row" key={x.id}>
                {x.data.message}
                {x.data.read ? (
                  <small>Read</small>
                ) : (
                  <button
                    onClick={() =>
                      update("notifications", x.id, { ...x.data, read: true })
                    }
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </>
        );
      case "settings":
        return (
          <Preferences
            profile={profile}
            save={(x: Obj) =>
              mutate(() => api.patch("/profile", x), "Profile updated")
            }
          />
        );
      case "help":
        return (
          <div className="panel">
            <h2>How to read a simulation</h2>
            <p>
              Start with net pay and subtract living costs, debt and cash costs.
              Baseline growth compounds each year. Annual shocks use the chosen
              distribution and spread. All alternatives share the same shocks.
              The shaded area shows the middle 80% of simulated paths.
            </p>
            <p>
              Scores use relative min–max scaling. Ties get half credit. Your
              weights are normalized to 100 points. Hard limits remove an option
              from consideration. A higher score reflects your priorities.
            </p>
            <p>
              Costs and role requirements are examples. Replace them with your
              own figures. Estimates exclude taxes, asset resale values and
              investment advice. No external language service is active.
            </p>
          </div>
        );
      case "admin":
        return admin.data ? (
          <div className="fields">
            {Object.entries(admin.data).map(([k, v]) => (
              <div key={k} className="panel">
                {k}
                <h2>{String(v)}</h2>
              </div>
            ))}
          </div>
        ) : (
          <p>Administrator access required.</p>
        );
      default:
        return (
          <>
            <div className="row">
              <h1>Welcome{profile.name ? ", " + profile.name : ""}</h1>
              <button className="primary" onClick={() => navigate("new")}>
                <Plus size={18} />
                New decision
              </button>
            </div>
            {!profile.onboarded && (
              <div className="panel">
                <h2>Make this workspace yours</h2>
                <p>
                  Set a name, planning horizon and priorities. All profile
                  questions are optional.
                </p>
                <button onClick={() => nav("settings")}>Set preferences</button>{" "}
                <button
                  onClick={() =>
                    mutate(
                      () => api.patch("/profile", { onboarded: true }),
                      "Preferences skipped",
                    )
                  }
                >
                  Skip
                </button>
              </div>
            )}
            <div className="grid3">
              {["Saved", "Active", "Completed"].map((x, i) => (
                <div key={x} className="panel">
                  <small>{x} · latest 50</small>
                  <h1>
                    {
                      [decisions.length, decisions.length - finished, finished][
                        i
                      ]
                    }
                  </h1>
                </div>
              ))}
            </div>
            <div className="actions">
              <button onClick={() => nav("assistant")}>Ask assistant</button>
              <button onClick={() => nav("cities")}>Compare cities</button>
              <button onClick={() => nav("finance")}>Calculate EMI</button>
            </div>
            {profile.checklist?.map((x: Obj, i: number) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={x.done}
                  onChange={() =>
                    mutate(
                      () =>
                        api.patch("/profile", {
                          checklist: profile.checklist.map(
                            (y: Obj, j: number) =>
                              i === j ? { ...y, done: !y.done } : y,
                          ),
                        }),
                      "Checklist updated",
                    )
                  }
                />
                {x.name}
              </label>
            ))}
            <h2>Recent decisions</h2>
            {list(decisions.slice(0, 3))}
            <h2>Goals and deadlines</h2>
            {!goals.length && !upcoming.length && (
              <p>No upcoming dates. Add a goal or set a decision deadline.</p>
            )}
            {goals.map((g) => (
              <p key={g.id}>
                {g.data.name} · {g.data.progress} / {g.data.target}
              </p>
            ))}
            {upcoming.map((x, i) => (
              <p key={i}>
                {x.deadline} · {x.title || x.name}
              </p>
            ))}
          </>
        );
    }
  }
  return (
    <div className="shell">
      <aside style={{ width: collapsed ? 78 : 246 }}>
        {!collapsed && <Brand />}
        <button aria-label="Toggle sidebar" onClick={() => toggle(!collapsed)}>
          <PanelLeft size={19} />
        </button>
        {labels.map((l, i) => {
          const Icon = icons[i];
          return (
            <button
              key={i}
              title={l}
              className={page === paths[i] ? "selected" : ""}
              onClick={() => navigate(paths[i])}
            >
              <Icon size={17} />
              {!collapsed && l}
            </button>
          );
        })}
      </aside>
      <main className="stack" style={{ alignContent: "start" }}>
        <div className="mobile">
          <Brand />
          <label>
            Navigate
            <select value={page} onChange={(e) => navigate(e.target.value)}>
              {labels.map((l, i) => (
                <option key={i} value={paths[i]}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="row">
          <small>
            {auth
              ? "Personal workspace"
              : "Local workspace · shared on this computer"}{" "}
            · Rules only
          </small>
          <div className="actions">
            <Theme />
            {auth && (
              <button
                onClick={async () => {
                  await auth!.signOut();
                  location.assign("/");
                }}
              >
                <LogOut size={16} />
                Sign out
              </button>
            )}
          </div>
        </div>
        {page && page !== "new" && page !== "results" && (
          <h1>{labels[paths.indexOf(page)]}</h1>
        )}
        {msg && (
          <div role="status" className="tag">
            {msg}
          </div>
        )}
        {content()}
      </main>
    </div>
  );
}
function Preferences({ profile, save }: Obj) {
  const { register, handleSubmit } = useForm({ defaultValues: profile as Obj });
  const [d, set] = useState<Obj>({ ...sample(), ...profile });
  return (
    <form
      className="stack"
      onSubmit={handleSubmit((v) =>
        save({
          ...v,
          weights: d.weights,
          months: d.months,
          language: d.language || "English",
          onboarded: true,
        }),
      )}
    >
      <div className="panel">
        <div className="fields">
          {[
            "name",
            "age range",
            "country",
            "city",
            "employment",
            "industry",
            "experience",
            "income range",
            "goals",
            "risk tolerance",
          ].map((k) => (
            <label key={k}>
              {k}
              <input {...register(k)} />
            </label>
          ))}
        </div>
        <Field
          obj={d}
          k="language"
          type="text"
          label="Navigation language"
          choices={Object.keys({ English: 1, ...other })}
          set={set}
        />
        <Field
          obj={d}
          k="months"
          label="Default simulation months"
          min={1}
          max={120}
          set={set}
        />
        <label>
          <input type="checkbox" {...register("consent")} />
          Allow local Ollama topic classification if available
        </label>
        <label>
          <input
            type="checkbox"
            defaultChecked={profile.notify !== false}
            {...register("notify")}
          />
          In-app notifications
        </label>
        <Priorities d={d} set={set} />
        <button className="primary">Save profile</button>
      </div>
      <div className="actions">
        <button
          type="button"
          onClick={async () =>
            download((await api.get("/export")).data, "my-data.json")
          }
        >
          Export my data
        </button>
        <button
          type="button"
          onClick={async () => {
            if (
              prompt(
                "All saved data will be erased. Type DELETE to continue.",
              ) === "DELETE"
            ) {
              try {
                await api.delete("/account");
                sessionStorage.clear();
                await auth?.signOut();
                location.assign("/");
              } catch (e) {
                alert(reason(e));
              }
            }
          }}
        >
          Delete account
        </button>
      </div>
    </form>
  );
}
