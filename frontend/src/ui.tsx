import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { money, type Obj } from "./data";
export const colors = ["var(--a)", "var(--b)", "#b36c28", "#a94d68", "#8575bd"];
export function Brand() {
  return (
    <a className="brand" href="/">
      <img alt="" src="/path.svg" />
      FuturePath AI
    </a>
  );
}
export function Field({
  obj,
  k,
  label,
  set,
  type = "number",
  choices,
  min = 0,
  max,
  step = "any",
}: Obj) {
  const props = {
    value: obj[k] ?? "",
    onChange: (e: any) =>
      set({
        ...obj,
        [k]:
          type === "number" || type === "range"
            ? e.target.value === ""
              ? ""
              : Number(e.target.value)
            : e.target.value,
      }),
  };
  return (
    <label>
      {label || k}
      {type === "range" && " · " + obj[k]}
      {choices ? (
        <select {...props}>
          {choices.map((v: any) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : (
        <input type={type} min={min} max={max} step={step} {...props} />
      )}
    </label>
  );
}
export function Fields({ obj, set, labels }: Obj) {
  return (
    <div className="fields">
      {Object.entries(labels).map(([k, label]) => (
        <Field
          key={k}
          obj={obj}
          k={k}
          set={set}
          label={label}
          min={["growth", "inflation"].includes(k) ? -50 : 0}
          type={
            typeof obj[k] === "string" &&
            [
              "title",
              "name",
              "notes",
              "role",
              "skills",
              "targetRole",
              "required",
              "city",
              "lessons",
            ].includes(k)
              ? "text"
              : k === "deadline"
                ? "date"
                : "number"
          }
        />
      ))}
    </div>
  );
}
export function Chart({ rows, bar = false, band = false }: Obj) {
  const data = bar
    ? rows
    : rows[0].series.map((p: Obj, i: number) =>
        Object.assign(
          { month: p.month },
          ...rows.map((r: Obj, j: number) => ({
            ["v" + j]: r.series[i].base,
            ["b" + j]: r.series[i].band,
          })),
        ),
      );
  const axis = (
    <>
      <CartesianGrid
        vertical={false}
        stroke="var(--line)"
        strokeDasharray="4 4"
      />
      <XAxis
        minTickGap={25}
        dataKey={bar ? "name" : "month"}
        axisLine={false}
        tickLine={false}
        tickFormatter={(v) => (bar ? v : v % 12 === 0 ? v / 12 + "y" : v + "m")}
      />
      <YAxis
        width={62}
        axisLine={false}
        tickLine={false}
        tickFormatter={(v) =>
          Math.abs(v) >= 100000
            ? "₹" + +(v / 100000).toFixed(1) + "L"
            : Math.abs(v) >= 1000
              ? "₹" + v / 1000 + "k"
              : money(v)
        }
      />
      <Tooltip
        contentStyle={{
          background: "var(--paper)",
          borderColor: "var(--line)",
        }}
        formatter={(v: any) =>
          Array.isArray(v) ? v.map(money).join(" – ") : money(v)
        }
        labelFormatter={(v) => (bar ? v : "Month " + v)}
      />
    </>
  );
  return (
    <div
      style={{ height: 228, fontSize: 12 }}
      role="group"
      aria-label={
        bar ? "Monthly cash flow" : "Projected cumulative savings by month"
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        {bar ? (
          <BarChart data={data}>
            {axis}
            {["income", "expense", "savings"].map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                fill={colors[i]}
                radius={[4, 4, 0, 0]}
              />
            ))}
          </BarChart>
        ) : (
          <AreaChart data={data} margin={{ right: 16, top: 14 }}>
            {axis}
            {band &&
              rows.map((r: Obj, j: number) => (
                <Area
                  key={j}
                  dataKey={"b" + j}
                  name={r.name + " P10–90"}
                  stroke="none"
                  fill={colors[j]}
                  fillOpacity={0.12}
                  isAnimationActive={false}
                />
              ))}
            {rows.map((r: Obj, j: number) => (
              <Area
                key={j}
                dataKey={"v" + j}
                name={r.name}
                stroke={colors[j]}
                strokeWidth={3}
                fill={colors[j]}
                fillOpacity={0.055}
                dot={{ r: 3, fill: colors[j] }}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
