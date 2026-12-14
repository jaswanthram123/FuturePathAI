import { z } from "zod";
export type Obj = Record<string, any>;
export const cities =
  "Hyderabad Bangalore Chennai Mumbai Pune Delhi Noida Gurugram Kolkata Ahmedabad Guntur Visakhapatnam Vijayawada".split(
    " ",
  );
export const categories = [
  "Career",
  "Education",
  "Financial",
  "Relocation",
  "Business",
  "Custom",
];
export const templates = [
  "Hyderabad ₹4 LPA vs Bangalore ₹6 LPA",
  "Job vs higher studies",
  "Rent vs buy",
  "Remote vs office",
  "Loan repayment planning",
  "Employment vs starting a business",
];
export const option = (
  name: string,
  income = 0,
  rent = 0,
  food = 0,
  transport = 0,
  other = 0,
  ctc = 0,
): Obj => ({
  name,
  income,
  rent,
  food,
  transport,
  other,
  ctc,
  utilities: 0,
  health: 0,
  travel: 0,
  internet: 0,
  upfront: 0,
  growth: 0,
  inflation: 0,
  loan: 0,
  term: 12,
  rate: 0,
  bonus: 0,
  gap: 0,
  career: 50,
  balance: 50,
  stability: 50,
  hours: 40,
  commute: 0,
  reserves: 0,
  revenueCost: 0,
});
export function sample(i = 0): Obj {
  const pairs = [
    [
      option("Hyderabad", 30000, 7000, 5000, 2000, 4000, 400000),
      option("Bangalore", 43000, 13000, 6000, 3000, 5000, 600000),
    ],
    [
      option("Job", 30000, 8000),
      { ...option("Degree", 55000, 8500), upfront: 180000, gap: 24 },
    ],
    [
      option("Rent", 60000, 15000),
      {
        ...option("Buy", 60000),
        loan: 2400000,
        upfront: 600000,
        term: 240,
        rate: 8,
      },
    ],
    [
      option("Remote", 40000, 6000),
      { ...option("Office", 48000, 11000, 0, 3000), commute: 75 },
    ],
    [24, 48].map((term) => ({
      ...option(term + " months", 45000, 12000),
      loan: 350000,
      rate: 10,
      term,
    })),
    [
      option("Employment", 42000, 14000),
      {
        ...option("Business", 85000, 14000),
        revenueCost: 35000,
        upfront: 250000,
      },
    ],
  ];
  return {
    title: templates[i] || "",
    category:
      ["Career", "Education", "Financial", "Career", "Financial", "Business"][
        i
      ] || "Custom",
    options: pairs[i]?.map((o, j) => ({
      ...o,
      growth: i === 0 ? 8 : 0,
      inflation: i === 0 ? 5 : 0,
      career: i === 0 ? 65 + j * 15 : 50,
      balance: i === 0 ? 85 - j * 20 : 50,
    })) || [option("Option A"), option("Option B")],
    months: 60,
    seed: 42,
    iterations: 1000,
    spread: 3,
    correlation: 0.5,
    distribution: "normal",
    minimum: 0,
    goal: 500000,
    weights: {
      savings: 40,
      total: 10,
      income: 0,
      expense: 0,
      career: 25,
      balance: 25,
      commute: 0,
      stability: 0,
      risk: 0,
    },
    metrics: [],
    deadline: "",
    notes:
      i >= 0 ? "Illustrative template. Verify every amount and rating." : "",
  };
}
export const schema = z.object({
  title: z.string().trim().min(1).max(120),
  options: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        income: z.number().nonnegative(),
      }),
    )
    .min(2)
    .max(5),
});
export const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const pct = (n: number) => (n * 100).toFixed(1) + "%";
export function download(value: any, name: string) {
  const url = URL.createObjectURL(
    value instanceof Blob
      ? value
      : new Blob([
          typeof value === "string" ? value : JSON.stringify(value, null, 2),
        ]),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
