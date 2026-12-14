import { useState, useEffect, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, reason } from "./auth";
import {
  type Obj,
  sample,
  option,
  schema,
  categories,
  templates,
  money,
  pct,
  download,
} from "./data";
import { Chart, Field, Fields, colors } from "./ui";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  Tooltip,
  YAxis,
} from "recharts";
import { Sharing } from "./Share";
const Tree = lazy(() => import("./Tree"));
export const costs = {
  rent: "Rent",
  food: "Food",
  transport: "Transport",
  utilities: "Utilities",
  health: "Healthcare",
  internet: "Internet",
  travel: "Travel",
  other: "Other expenses",
};
export function Priorities({ d, set }: Obj) {
  return (
    <div>
      <h3>Priorities</h3>
      <p>
        Weights are relative. Higher is better except for expense, commute and
        shortfall risk.
      </p>
      <div className="fields">
        {Object.keys(d.weights).map((k) => (
          <Field
            key={k}
            k={k}
            type="range"
            max={100}
            step={1}
            obj={d.weights}
            set={(weights: Obj) => set({ ...d, weights })}
          />
        ))}
      </div>
    </div>
  );
}
export function Wizard({ initial, open, profile }: Obj) {
  const [d, set] = useState<Obj>(
    () =>
      initial ||
      JSON.parse(sessionStorage.draft || "null") || {
        ...sample(-1),
        category:
          new URLSearchParams(location.search).get("category") || "Career",
        months: profile.months || 60,
        weights: profile.weights || sample().weights,
      },
  );
  const [step, next] = useState(0),
    [msg, show] = useState(""),
    [busy, wait] = useState(false);
  const [text, describe] = useState("");
  useEffect(() => {
    sessionStorage.draft = JSON.stringify(d);
  }, [d]);
  function change(i: number, o: Obj) {
    set({
      ...d,
      options: d.options.map((a: Obj, j: number) => (i === j ? o : a)),
    });
  }
  async function advance() {
    show("");
    wait(true);
    try {
      if (step === 0 && text.trim()) {
        const { data: r } = await api.post("/ai/parse-decision", {
          text,
          consent: !!profile.consent,
        });
        const options = (r.options.length >= 2 ? r.options : d.options).map(
          (a: Obj, i: number) => ({
            ...option(a.name),
            ctc: a.ctc || r.amounts[i] || 0,
            rent: a.rent || 0,
          }),
        );
        set({
          ...d,
          title: d.title || text.slice(0, 110),
          category: r.category,
          months: r.months || d.months,
          options,
          metrics: [],
        });
        show(r.provider + " · " + r.questions.join(" "));
      } else if (!schema.safeParse(d).success)
        throw Error(
          "Enter a title, distinct names and monthly pay for each option.",
        );
      if (step === 3) {
        const id = (await api.post("/simulations", d)).data.id;
        for (let i = 0; i < 100; i++) {
          const j = (await api.get("/simulations/" + id)).data;
          if (j.state === "COMPLETED") {
            sessionStorage.removeItem("draft");
            await open(d, j.result);
            return;
          }
          if (["FAILED", "CANCELLED"].includes(j.state))
            throw Error(
              "Check the ranges, distinct names and weights, then try again.",
            );
          await new Promise((r) => setTimeout(r, 450));
        }
        throw Error("Job still processing. Try again later.");
      }
      next(step + 1);
    } catch (e) {
      show(reason(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>
          {
            [
              "Describe your decision",
              "Review alternatives",
              "Set priorities",
              "Check assumptions",
            ][step]
          }
        </h1>
        <small>Step {step + 1} of 4 · Draft in this tab</small>
      </div>
      {msg && <div role="alert">{msg}</div>}
      {step === 0 && (
        <>
          <div className="panel">
            <Field
              obj={d}
              k="title"
              label="Decision title"
              type="text"
              set={set}
            />
            <label>
              Describe your options (optional)
              <textarea
                value={text}
                onChange={(e) => describe(e.target.value)}
                placeholder="4 LPA in Hyderabad vs 6 LPA in Bangalore over five years"
              />
            </label>
            <p>
              Rule-based extraction recognizes Indian salary expressions and
              selected cities. Review the values in the next step.
            </p>
            <Field
              obj={d}
              k="category"
              label="Category"
              type="text"
              choices={categories}
              set={set}
            />
          </div>
          <h2>Or start from an illustrative template</h2>
          <div className="grid2">
            {templates.map((t, i) => (
              <button
                key={t}
                onClick={() => {
                  set(sample(i));
                  describe("");
                  next(1);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      {step === 1 && (
        <>
          <div className="panel">
            <Fields
              obj={d}
              set={set}
              labels={{
                title: "Decision title",
                deadline: "Decision deadline",
              }}
            />
            <p>
              All amounts in INR. Zero means excluded. CTC is for reference.
              Enter net pay separately. Growth and expense changes apply
              annually.
            </p>
          </div>
          {d.options.map((o: Obj, i: number) => (
            <div className="panel" key={i}>
              <div className="row">
                <h2>Option {i + 1}</h2>
                {d.options.length > 2 && (
                  <button
                    onClick={() =>
                      set({
                        ...d,
                        options: d.options.filter(
                          (_: Obj, j: number) => i !== j,
                        ),
                        metrics: [],
                      })
                    }
                  >
                    Remove & reset metrics
                  </button>
                )}
              </div>
              <Fields
                obj={o}
                set={(a: Obj) => change(i, a)}
                labels={{
                  name: "Alternative",
                  ctc: "Annual CTC",
                  income: "Monthly net pay / revenue",
                  ...costs,
                  growth: "Pay growth %",
                  inflation: "Cost inflation %",
                  upfront: "Move / tuition / upfront",
                  gap: "Initial unpaid months",
                  career: "Growth rating / 100",
                  balance: "Life balance / 100",
                  stability: "Stability / 100",
                  commute: "Daily commute (min)",
                }}
              />
              <details>
                <summary>Loans, business costs, reserves and bonuses</summary>
                <Fields
                  obj={o}
                  set={(a: Obj) => change(i, a)}
                  labels={{
                    loan: "Principal financed",
                    rate: "Annual interest %",
                    term: "Loan term (months)",
                    hours: "Hours per week",
                    revenueCost: "Monthly operating cost",
                    reserves: "Starting cash buffer",
                    bonus: "Annual net bonus",
                  }}
                />
              </details>
            </div>
          ))}
          {d.options.length < 5 && (
            <button
              onClick={() =>
                set({
                  ...d,
                  options: [
                    ...d.options,
                    option("Option " + (d.options.length + 1)),
                  ],
                  metrics: [],
                })
              }
            >
              Add alternative {d.metrics.length ? "and reset metrics" : ""}
            </button>
          )}
        </>
      )}
      {step === 2 && (
        <div className="panel">
          <Priorities d={d} set={set} />
          <Field
            k="minimum"
            label="Minimum first-month savings"
            min={-1e9}
            obj={d}
            set={set}
          />
          {d.metrics.map((m: Obj, i: number) => {
            const update = (a: Obj) =>
              set({
                ...d,
                metrics: d.metrics.map((x: Obj, j: number) =>
                  j === i ? a : x,
                ),
              });
            return (
              <div key={i}>
                <div className="line" />
                <Field obj={m} k="label" type="text" set={update} />
                <Field obj={m} k="weight" max={100} set={update} />
                <label>
                  <input
                    type="checkbox"
                    checked={m.lower}
                    onChange={() => update({ ...m, lower: !m.lower })}
                  />
                  Lower is better
                </label>
                <label>
                  Hard limit (optional)
                  <input
                    type="number"
                    value={m.limit ?? ""}
                    onChange={(e) =>
                      update({
                        ...m,
                        limit: e.target.value === "" ? null : +e.target.value,
                      })
                    }
                  />
                </label>
                {d.options.map((o: Obj, j: number) => (
                  <label key={j}>
                    {o.name}
                    <input
                      type="number"
                      value={m.values[j]}
                      onChange={(e) => {
                        const values = [...m.values];
                        values[j] = +e.target.value;
                        update({ ...m, values });
                      }}
                    />
                  </label>
                ))}
                <button
                  onClick={() =>
                    set({
                      ...d,
                      metrics: d.metrics.filter((_: Obj, j: number) => i !== j),
                    })
                  }
                >
                  Remove metric
                </button>
              </div>
            );
          })}
          <button
            onClick={() =>
              set({
                ...d,
                metrics: [
                  ...d.metrics,
                  {
                    label: "Family proximity",
                    lower: false,
                    weight: 20,
                    values: d.options.map(() => 50),
                  },
                ],
              })
            }
          >
            Add custom metric
          </button>
        </div>
      )}
      {step === 3 && (
        <div className="panel">
          <h2>{d.title}</h2>
          {d.options.map((o: Obj) => (
            <p key={o.name}>
              {o.name} · {money(o.income)} monthly pay · {o.growth}% growth ·{" "}
              {o.inflation}% inflation
            </p>
          ))}
          <Fields
            obj={d}
            set={set}
            labels={{
              months: "Months (1–120)",
              goal: "Savings target",
              seed: "Random seed",
              spread: "Growth spread (0–15 pp)",
              notes: "Source / assumptions",
            }}
          />
          <Field
            obj={d}
            k="iterations"
            choices={[1000, 5000, 10000]}
            set={set}
          />
          <Field
            obj={d}
            k="distribution"
            type="text"
            choices={[
              "fixed",
              "normal",
              "triangular",
              "uniform",
              "lognormal",
              "discrete",
            ]}
            set={set}
          />
          <Field
            obj={d}
            k="correlation"
            label="Underlying pay / cost shock correlation"
            type="range"
            min={-1}
            max={1}
            step={0.1}
            set={set}
          />
          <p>
            Figures are user inputs or examples. Growth shocks are shared across
            options. Loan principal finances an external purchase. Include only
            cash paid upfront. Asset values and taxes are excluded.
          </p>
        </div>
      )}
      <div className="actions">
        {step > 0 && (
          <button
            disabled={busy}
            onClick={() => {
              show("");
              next(step - 1);
            }}
          >
            Back
          </button>
        )}
        <button disabled={busy} className="primary" onClick={advance}>
          {busy ? "Processing…" : step === 3 ? "Run simulation" : "Continue"}
        </button>
      </div>
    </div>
  );
}
export function Results({ original, demo, save, edit, notify }: Obj) {
  const [d, set] = useState<Obj>(original),
    [tab, view] = useState("Overview"),
    [ix, pick] = useState(1),
    [debounced, ready] = useState(d);
  useEffect(() => {
    const id = setTimeout(() => ready(d), 240);
    return () => clearTimeout(id);
  }, [d]);
  const q = useQuery({
    queryKey: ["simulation", debounced, demo],
    queryFn: async () =>
      (await api.post(demo ? "/demo" : "/simulate", debounced)).data,
    placeholderData: (prev) => prev,
    staleTime: 300000,
  });
  const rows: Obj[] = q.data?.rows || [],
    o = d.options[ix];
  function update(v: Obj) {
    set({
      ...d,
      options: d.options.map((a: Obj, j: number) => (j === ix ? v : a)),
    });
  }
  const stale = d !== debounced || q.isFetching || !!q.error;
  async function pdf() {
    try {
      download(
        (await api.post("/pdf", d, { responseType: "blob" })).data,
        "FuturePath.pdf",
      );
      await notify("Generated PDF · " + d.title);
    } catch (e) {
      alert(reason(e));
    }
  }
  return (
    <div className="stack">
      <div>
        <small>
          {demo ? "Illustrative example" : d.category} · {d.months} months ·
          Model 1.0 · {new Date().toLocaleDateString()}
        </small>
        <h1>{d.title}</h1>
      </div>
      <div className="actions">
        {!demo && (
          <>
            <button onClick={() => edit(d)}>Edit assumptions</button>
            <button
              disabled={stale}
              className="primary"
              onClick={() => save(d, q.data)}
            >
              Save decision
            </button>
            <button disabled={stale} onClick={pdf}>
              Download PDF
            </button>
          </>
        )}
        <button onClick={() => window.print()}>Print</button>
        <button
          disabled={stale}
          onClick={() =>
            download({ decision: d, result: q.data }, "decision.json")
          }
        >
          JSON
        </button>
        <button
          disabled={stale}
          onClick={() =>
            download(
              [
                "Option,Income,Expenses,Savings,Total,Score",
                ...rows.map((r) =>
                  [
                    '"' +
                      r.name.replace(/^[=+@\-\s]+/, "").replaceAll('"', '""') +
                      '"',
                    r.income,
                    r.expense,
                    r.savings,
                    r.total,
                    r.score,
                  ].join(","),
                ),
              ].join("\n"),
              "results.csv",
            )
          }
        >
          CSV
        </button>
      </div>
      <div className="actions">
        {["Overview", "Cash flow", "Risk", "What if", "Decision tree"].map(
          (t) => (
            <button
              key={t}
              className={tab === t ? "selected" : ""}
              onClick={() => view(t)}
            >
              {t}
            </button>
          ),
        )}
      </div>
      {q.error && <div role="alert">{reason(q.error)}</div>}
      {(q.isFetching || d !== debounced) && (
        <small role="status">Calculating projections…</small>
      )}
      {rows.length > 0 && (
        <>
          <div
            style={{ background: "var(--soft)", padding: 18, borderRadius: 10 }}
          >
            <b>{q.data.summary}</b>
            <div>
              Based on your weights and constraints. Estimates depend on
              assumptions and are never guaranteed.
            </div>
          </div>
          <div className="fields">
            {rows.map((r, i) => (
              <div className="panel" key={r.name}>
                <b style={{ color: colors[i] }}>● {r.name}</b>
                <div className="stat">{money(r.savings)}</div>
                <small>First month savings</small>
                <h3>{r.score.toFixed(1)} / 100 alignment</h3>
                {r.violations.length > 0 && (
                  <div className="warn">Missed {r.violations.join(", ")}</div>
                )}
                <details>
                  <summary>Score breakdown</summary>
                  {r.parts.map((p: Obj, j: number) => (
                    <div key={j}>
                      {p.label} +{p.points.toFixed(1)}
                    </div>
                  ))}
                </details>
              </div>
            ))}
          </div>
          {tab === "Overview" && (
            <>
              <div className="panel">
                <h2>Cumulative savings</h2>
                <Chart rows={rows} band />
                <small>
                  Lines show baseline savings. Shaded ranges cover the 10th to
                  90th percentiles across {d.iterations.toLocaleString()}{" "}
                  simulated paths.
                </small>
              </div>
              <div className="panel">
                <h2>Before deciding</h2>
                <p>
                  {d.notes} Check net income, compare recurring expenses and
                  test a period without pay. Revisit your priorities before
                  committing.
                </p>
                {!demo && (
                  <button onClick={() => save(d, q.data, true)}>
                    Save action checklist
                  </button>
                )}
              </div>
            </>
          )}
          {!demo && tab === "Overview" && !stale && <Sharing d={d} />}
          {tab === "Cash flow" && (
            <div className="panel">
              <Chart rows={rows} bar />
              <p>Green · income, blue · costs, amber · savings</p>
              <div style={{ overflow: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>INR</th>
                      {rows.map((r) => (
                        <th key={r.name}>{r.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries({
                      income: "Net pay",
                      expense: "Costs incl. EMI",
                      emi: "EMI",
                      annual: "First 12 months or less",
                      total: "Cumulative",
                      hourly: "Hourly incl. commute",
                      foregone: "Foregone pay",
                      matchIncome: "Pay to match option 1",
                      breakEven: "Recover upfront (month)",
                      runway: "Initial runway (months)",
                      margin: "Initial net margin",
                    }).map(([k, v]) => (
                      <tr key={k}>
                        <td>{v}</td>
                        {rows.map((r) => (
                          <td key={r.name}>
                            {r[k] == null
                              ? "—"
                              : ["runway", "breakEven"].includes(k)
                                ? +r[k].toFixed(1)
                                : k === "margin"
                                  ? pct(r[k])
                                  : money(r[k])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {tab === "Risk" &&
            rows.map((r) => (
              <div className="panel" key={r.name}>
                <h2>{r.name}</h2>
                <p>
                  {pct(r.risk)} cash shortfall · {pct(r.goal)} reach{" "}
                  {money(d.goal)} · {pct(r.beats[0])} strictly beat option 1
                </p>
                <div className="fields">
                  {["mean", "sd", "p10", "p25", "p50", "p75", "p90"].map(
                    (k) => (
                      <div key={k}>
                        {k.toUpperCase()} <b>{money(r[k])}</b>
                      </div>
                    ),
                  )}
                </div>
                <ResponsiveContainer height={180} width="100%">
                  <BarChart data={r.hist}>
                    <XAxis dataKey="value" tickFormatter={money} />
                    <YAxis />
                    <Bar dataKey="count" fill="var(--a)" />
                    <Tooltip />
                  </BarChart>
                </ResponsiveContainer>
                <small>
                  Path counts by ending savings. Shortfall includes initial
                  costs and uses your starting reserves. These are conditional
                  frequencies.
                </small>
              </div>
            ))}
          {tab === "What if" && (
            <div className="panel">
              <div className="actions">
                {rows.map((r, i) => (
                  <button
                    key={i}
                    className={i === ix ? "selected" : ""}
                    onClick={() => pick(i)}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
              <h3>Adjust {o.name}</h3>
              {Object.entries({
                income: Math.max(100000, original.options[ix].income * 2),
                rent: Math.max(50000, original.options[ix].rent * 2),
                growth: 30,
                inflation: 25,
                gap: 12,
                upfront: 500000,
                rate: 30,
                bonus: 100000,
              }).map(([k, max]) => (
                <Field
                  key={k}
                  obj={o}
                  k={k}
                  set={update}
                  max={max}
                  step={max > 100 ? 500 : 1}
                  label={k}
                  type="range"
                />
              ))}
              <div className="actions">
                {[-3, 0, 3].map((v, j) => (
                  <button
                    key={v}
                    onClick={() =>
                      update({
                        ...original.options[ix],
                        growth: Math.min(
                          100,
                          Math.max(-50, original.options[ix].growth + v),
                        ),
                      })
                    }
                  >
                    {["Pessimistic", "Baseline", "Optimistic"][j]}
                  </button>
                ))}
                <button onClick={() => set(original)}>Reset all</button>
              </div>
              <p>
                Presets shift the original growth rate by ±3 points. Active pay
                to match the first option’s initial savings is{" "}
                {money(rows[ix].matchIncome)}. Projected total{" "}
                {money(rows[ix].total)}.
              </p>
              <h3>Change in final savings</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  layout="vertical"
                  data={Object.entries(rows[ix].sensitivity).map(
                    ([name, value]) => ({ name, value }),
                  )}
                >
                  <XAxis type="number" tickFormatter={money} />
                  <YAxis type="category" dataKey="name" width={130} />
                  <Tooltip />
                  <Bar dataKey="value" fill="var(--a)" />
                </BarChart>
              </ResponsiveContainer>
              <Priorities d={d} set={set} />
            </div>
          )}
          {tab === "Decision tree" && (
            <Suspense fallback="Loading tree…">
              <Tree d={d} rows={rows} demo={demo} />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
}
