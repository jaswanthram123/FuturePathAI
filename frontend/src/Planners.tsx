import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, reason } from "./auth";
import { cities, option, sample, money, type Obj } from "./data";
import { Fields, Field } from "./ui";
import { costs } from "./Decision";
export function City({ edit }: Obj) {
  const [d, set] = useState<Obj>({ ...sample(), category: "Relocation" });
  const total = (o: Obj) =>
    Object.keys(costs).reduce((sum, k) => sum + Number(o[k]), 0);
  const [a, b] = d.options;
  return (
    <div className="stack">
      <p>
        Illustrative INR budgets for Hyderabad and Bangalore from the project
        example. Other cities start blank at zero. Enter monthly costs for your
        household before comparing.
      </p>
      <div className="grid2">
        {d.options.map((o: Obj, i: number) => {
          function update(v: Obj) {
            set({
              ...d,
              options: d.options.map((x: Obj, j: number) => (i === j ? v : x)),
            });
          }
          return (
            <div className="panel" key={i}>
              <Field
                k="name"
                obj={o}
                label="City"
                choices={cities}
                type="text"
                set={(v: Obj) =>
                  update(
                    sample().options.find((x: Obj) => x.name === v.name) ||
                      option(v.name),
                  )
                }
              />
              <Fields
                obj={o}
                set={update}
                labels={{
                  income: "Take-home",
                  ...costs,
                  commute: "Commute (min)",
                }}
              />
              <h3>Estimated costs {money(total(o))}</h3>
            </div>
          );
        })}
      </div>
      <div className="panel">
        <h2>
          {money(+a.income - total(a) + total(b))} monthly pay in {b.name}
        </h2>
        Matches the disposable income of {money(a.income - total(a))} in{" "}
        {a.name}.
      </div>
      <button
        className="primary"
        onClick={() => edit({ ...d, title: a.name + " vs " + b.name })}
      >
        Compare scenarios
      </button>
    </div>
  );
}
export function Finance() {
  const [f, set] = useState({
      principal: 100000,
      rate: 12,
      months: 12,
      inflation: 5,
      monthly: 0,
    }),
    [r, show] = useState<Obj>();
  return (
    <div className="stack">
      <div className="panel">
        <Fields
          obj={f}
          set={(o: any) => {
            set(o);
            show(undefined);
          }}
          labels={{
            principal: "Capital / loan (₹)",
            rate: "Annual nominal rate %",
            months: "Term in months",
            inflation: "Annual inflation %",
            monthly: "Monthly savings deposit",
          }}
        />
        <button
          onClick={async () => {
            try {
              show((await api.post("/finance", f)).data);
            } catch (e) {
              alert(reason(e));
            }
          }}
        >
          Calculate
        </button>
      </div>
      {r && (
        <div className="panel">
          <h2>Loan repayment</h2>
          <p>
            Monthly EMI {money(r.emi)} · total interest {money(r.interest)}
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={r.schedule}>
              <XAxis dataKey="month" />
              <YAxis width={80} />
              <Line dataKey="balance" stroke="var(--a)" />
              <Tooltip />
            </LineChart>
          </ResponsiveContainer>
          <details>
            <summary>Amortization schedule</summary>
            <div style={{ overflow: "auto" }}>
              <table>
                <thead>
                  <tr>
                    {["Month", "Principal", "Interest", "Balance"].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.schedule.map((s: Obj) => (
                    <tr key={s.month}>
                      <td>{s.month}</td>
                      <td>{money(s.principal)}</td>
                      <td>{money(s.interest)}</td>
                      <td>{money(s.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <h2>Separate savings scenario</h2>
          <p>
            Future value {money(r.future)} · inflation-adjusted {money(r.real)}.
            Present value of the initial amount if received at maturity{" "}
            {money(r.present)}. Monthly compounding and end-of-month deposits.
            Hypothetical rate, no guaranteed returns.
          </p>
        </div>
      )}
    </div>
  );
}
const roles: Record<string, string> = {
  "Java Developer": "Java, Spring, SQL, JUnit",
  "Full Stack Developer": "TypeScript, React, HTTP, SQL",
  "AI Engineer": "Python, NumPy, Evaluation, FastAPI",
  "Python Developer": "Python, pytest, SQL",
  "Frontend Developer": "HTML, CSS, TypeScript, React",
  "Backend Developer": "HTTP, SQL, Testing, Security",
  "Data Analyst": "SQL, Statistics, Excel",
  "Data Engineer": "SQL, Python, ETL",
  "DevOps Engineer": "Linux, CI, Docker",
  "Cloud Engineer": "Networking, Linux, IAM",
  "Software Testing Engineer": "Testing, Playwright, HTTP",
  Custom: "",
};
export function Career({ add }: Obj) {
  const [p, set] = useState<Obj>({
    role: "",
    targetRole: "Java Developer",
    skills: "",
    required: roles["Java Developer"],
    hours: 5,
    cost: 0,
  });
  const gap = p.required
    .split(",")
    .map((v: string) => v.trim())
    .filter(
      (v: string) =>
        v &&
        !p.skills
          .toLowerCase()
          .split(",")
          .map((x: string) => x.trim())
          .includes(v.toLowerCase()),
    );
  return (
    <div className="panel">
      <p>
        Editable example skill lists. Exact, case-insensitive matching against
        your comma-separated skills.
      </p>
      <Field
        obj={p}
        k="targetRole"
        label="Target role"
        choices={Object.keys(roles)}
        type="text"
        set={(a: Obj) => set({ ...a, required: roles[a.targetRole] })}
      />
      <Fields
        obj={p}
        set={set}
        labels={{
          role: "Current role",
          skills: "Current skills",
          required: "Target skills",
          hours: "Hours per week",
          cost: "Weekly cost",
        }}
      />
      <h3>Roadmap · one week per gap</h3>
      {gap.map((g: string, i: number) => (
        <p key={i}>
          Week {i + 1} · Practise {g} for {p.hours} hours. Add a working example
          and a test to your portfolio.
        </p>
      ))}
      <p>
        {gap.length * p.hours} hours · {money(gap.length * p.cost)} total ·
        Project idea — build and document a budget tracker with{" "}
        {gap.join(", ") || "your existing skills"}.
      </p>
      <button
        onClick={() =>
          add("goals", {
            name: p.targetRole + " skills",
            target: gap.length || 1,
            progress: 0,
            monthly: 1,
            lessons: gap.join(", "),
            deadline: "",
          })
        }
      >
        Track as goal
      </button>
    </div>
  );
}
export function Goals({ add, records, update, remove, decisions }: Obj) {
  const [g, set] = useState<Obj>({
    name: "",
    target: 500000,
    progress: 0,
    monthly: 10000,
    deadline: "",
    lessons: "",
    linked: "None",
  });
  return (
    <div className="stack">
      <div className="panel">
        <Fields
          obj={g}
          set={set}
          labels={{
            name: "Goal",
            target: "Target amount or units",
            progress: "Current amount",
            monthly: "Monthly contribution",
            deadline: "Target date",
            lessons: "Milestones / notes",
          }}
        />
        <Field
          obj={g}
          k="linked"
          label="Linked decision"
          choices={["None", ...decisions.map((x: Obj) => x.data.d.title)]}
          type="text"
          set={set}
        />
        <button
          className="primary"
          disabled={!g.name.trim() || g.target <= 0}
          onClick={() => add("goals", { ...g, history: [] })}
        >
          Create goal
        </button>
      </div>
      {records.map(({ id, data: x }: Obj) => (
        <div className="panel" key={id}>
          <h2>{x.name}</h2>
          <progress
            style={{ width: "100%" }}
            value={x.progress}
            max={x.target}
          />
          <p>
            {x.progress} of {x.target} ·{" "}
            {x.monthly > 0
              ? Math.ceil(Math.max(0, x.target - x.progress) / x.monthly) +
                " months at current pace"
              : "Set contributions"}{" "}
            · {x.deadline} · {x.linked}
          </p>
          <p>{x.lessons}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const value = Number(new FormData(e.currentTarget).get("value"));
              update("goals", id, {
                ...x,
                progress: value,
                history: [
                  ...(x.history || []),
                  { date: new Date().toLocaleDateString(), value },
                ],
              });
            }}
          >
            <label>
              Actual progress
              <input
                name="value"
                type="number"
                required
                min="0"
                defaultValue={x.progress}
              />
            </label>
            <button>Update progress</button>{" "}
            <button type="button" onClick={() => remove("goals", id)}>
              Delete
            </button>
          </form>
          <details>
            <summary>History</summary>
            {x.history?.map((h: Obj, i: number) => (
              <p key={i}>
                {h.date} · {h.value}
              </p>
            ))}
          </details>
        </div>
      ))}
    </div>
  );
}
export function Assistant({ decisions, records, add, remove, update }: Obj) {
  const [text, set] = useState(""),
    [id, choose] = useState(""),
    [msg, show] = useState("");
  async function send(t: string) {
    try {
      const decision = decisions.find((r: Obj) => r.id === id)?.data.d;
      const r = await api.post("/ai/chat", { text: t, decision });
      await add("conversations", { name: t, message: r.data.message });
      set("");
    } catch (e) {
      show(reason(e));
    }
  }
  return (
    <div className="stack">
      <div className="panel">
        <p>
          Rules only · choose a saved decision to use its numbers for this
          question.
        </p>
        <label>
          Context
          <select value={id} onChange={(e) => choose(e.target.value)}>
            <option value="">No saved context</option>
            {decisions.map((r: Obj) => (
              <option key={r.id} value={r.id}>
                {r.data.d.title}
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          {["Explain scores", "Show risks", "Match salary", "Checklist"].map(
            (t) => (
              <button key={t} onClick={() => send(t)}>
                {t}
              </button>
            ),
          )}
        </div>
        <label>
          Question
          <textarea value={text} onChange={(e) => set(e.target.value)} />
        </label>
        <button disabled={!text.trim()} onClick={() => send(text)}>
          Ask assistant
        </button>
        {msg}
      </div>
      {records.map((r: Obj) => (
        <div key={r.id} className="panel">
          <b>{r.data.name}</b>
          <p style={{ whiteSpace: "pre-line" }}>{r.data.message}</p>
          <button
            onClick={() => {
              const name = prompt("Title", r.data.name);
              if (name) update("conversations", r.id, { ...r.data, name });
            }}
          >
            Rename
          </button>{" "}
          <button onClick={() => remove("conversations", r.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}
