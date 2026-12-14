import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { type Obj, download, money } from "./data";
import { api, reason } from "./auth";
import { useState } from "react";
export default function Tree({ d, rows, demo }: Obj) {
  const [nodes, setNodes, change] = useNodesState<Node>([
    { id: "root", position: { x: 150, y: 0 }, data: { label: d.title } },
    ...rows.map((r: Obj, i: number) => ({
      id: String(i),
      position: { x: i * 190, y: 130 },
      data: { label: r.name + " · " + money(r.total) },
    })),
  ]);
  const [edges, setEdges, modify] = useEdgesState<Edge>(
    rows.map((_: Obj, i: number) => ({
      id: "a" + i,
      source: "root",
      target: String(i),
    })),
  );
  const [parent, pick] = useState("0"),
    [name, label] = useState(""),
    [p, prob] = useState(0.5),
    [v, value] = useState(0);
  const events = edges
    .filter((e) => e.source === parent)
    .map((e) => nodes.find((n) => n.id === e.target)?.data as Obj)
    .filter(Boolean);
  function create() {
    const id = crypto.randomUUID();
    setNodes((a) => [
      ...a,
      {
        id,
        position: { x: a.length * 70, y: 300 },
        data: { label: name + " · " + p * 100 + "% · " + money(v), p, v },
      },
    ]);
    setEdges((a) => addEdge({ id: "e" + id, source: parent, target: id }, a));
  }
  return (
    <div className="panel">
      <h2>Decision tree</h2>
      <p>
        Top node · choice. Second level · baseline options. Add mutually
        exclusive event outcomes with net values. Drag nodes to move, select and
        press Delete to remove.
      </p>
      <div style={{ height: 330, color: "#192b25" }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={change}
          onEdgesChange={modify}
          onConnect={(e) => setEdges((a) => addEdge(e, a))}
          fitView
          deleteKeyCode={["Delete", "Backspace"]}
        >
          <Controls />
          <Background />
        </ReactFlow>
      </div>
      <div className="fields">
        <label>
          Branch
          <select value={parent} onChange={(e) => pick(e.target.value)}>
            {nodes
              .filter((n) => n.id !== "root")
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {String(n.data.label)}
                </option>
              ))}
          </select>
        </label>
        <label>
          Event
          <input value={name} onChange={(e) => label(e.target.value)} />
        </label>
        <label>
          Probability 0–1
          <input
            type="number"
            step=".01"
            value={p}
            onChange={(e) => prob(+e.target.value)}
          />
        </label>
        <label>
          Net outcome
          <input
            type="number"
            value={v}
            onChange={(e) => value(+e.target.value)}
          />
        </label>
      </div>
      <p>
        {Math.abs(events.reduce((s, n) => s + n.p, 0) - 1) < 1e-8
          ? "Expected direct value " +
            money(events.reduce((s, n) => s + n.p * n.v, 0))
          : "Expected value requires direct event probabilities totaling 100%."}
      </p>
      <div className="actions">
        <button disabled={!name || p < 0 || p > 1} onClick={create}>
          Add event
        </button>
        <button onClick={() => download({ nodes, edges }, "tree.json")}>
          Export tree
        </button>
        {!demo && (
          <>
            <button
              onClick={() =>
                api
                  .post("/trees", { title: d.title, nodes, edges })
                  .then(() => alert("Tree saved"))
                  .catch((e) => alert(reason(e)))
              }
            >
              Save tree
            </button>
            <button
              onClick={async () => {
                const x = (await api.get("/trees")).data.find(
                  (r: Obj) => r.data.title === d.title,
                );
                if (x) {
                  setNodes(x.data.nodes);
                  setEdges(x.data.edges);
                } else alert("No saved tree for this title.");
              }}
            >
              Load latest
            </button>
          </>
        )}
      </div>
    </div>
  );
}
