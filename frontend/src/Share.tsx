import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, reason } from "./auth";
import { Brand } from "./ui";
import type { Obj } from "./data";
export function Shared() {
  const q = useQuery({
    queryKey: ["public-report", location.hash],
    queryFn: async () =>
      (await api.post("/shared", { token: location.hash.slice(1) })).data,
  });
  return (
    <main className="stack">
      <Brand />
      <h1>Shared preference scores</h1>
      <p>
        Read-only · financial values and names removed. Scores reflect the
        creator’s priorities.
      </p>
      {q.data?.scores.map((v: number, i: number) => (
        <div className="panel" key={i}>
          Option {i + 1} · {v.toFixed(1)} / 100
        </div>
      ))}
      {q.error && <p>Link unavailable, revoked or expired.</p>}
      {q.isLoading && <p>Loading report…</p>}
    </main>
  );
}
export function Sharing({ d }: Obj) {
  const [link, set] = useState("");
  const q = useQuery({
    queryKey: ["shares"],
    queryFn: async () => (await api.get("/shares")).data,
  });
  async function create() {
    if (
      !confirm(
        "Share only the alignment scores in option order with anyone who has the link for 24 hours? Names, finances and notes will be removed.",
      )
    )
      return;
    try {
      const { data } = await api.post("/shares", {
        decision: d,
        consent: true,
      });
      set(location.origin + "/shared#" + data.token);
      q.refetch();
    } catch (e) {
      alert(reason(e));
    }
  }
  return (
    <details className="panel">
      <summary>Private report · sharing controls</summary>
      <p>
        Links contain ordered preference scores only. A new link expires after
        24 hours.
      </p>
      <button onClick={create}>Create redacted link</button>
      {link && (
        <label>
          Copy this private link
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <h3>All active links</h3>
      {q.data?.map((r: Obj) => (
        <div className="row" key={r.id}>
          <small>Expires {new Date(r.expires).toLocaleString()}</small>
          <button
            onClick={async () => {
              await api.delete("/shares/" + r.id);
              set("");
              q.refetch();
            }}
          >
            Revoke
          </button>
        </div>
      ))}
    </details>
  );
}
