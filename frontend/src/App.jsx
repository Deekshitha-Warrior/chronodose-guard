import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  Network,
  Files,
  Download,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Clock,
  ArrowRight,
  Info,
} from "lucide-react";
import "./style.css";
const api = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://127.0.0.1:8000" : "/api");
const icons = [Sunrise, Sun, Sunset, Moon];
function App() {
  const [cases, setCases] = useState([]),
    [docs, setDocs] = useState([""]),
    [report, set] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [active, select] = useState(0);
  function update(d, i = -1) {
    setDocs(d);
    select(i);
    set(null);
    fail("");
  }
  async function run(d, format) {
    wait(true);
    fail("");
    try {
      const r = await fetch(
        api + (format ? "/export-plan?format=" + format : "/analyze"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documents: d }),
        },
      );
      if (!r.ok)
        throw Error(
          "Use 1–6 nonempty documents with at most 60 medication mentions in total.",
        );
      if (!format) set(await r.json());
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await r.blob());
        link.download = "discharge-review." + format;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
    } catch (e) {
      fail(
        e instanceof TypeError
          ? "Cannot reach the audit service. Refresh and try again."
          : e.message,
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    wait(true);
    fetch(api + "/sample-cases")
      .then((r) => r.json())
      .then((c) => {
        setCases(c);
        update(c[0].documents, 0);
        run(c[0].documents);
      })
      .catch(() => {
        fail("Start FastAPI and refresh.");
        wait(false);
      });
  }, []);
  return (
    <>
      <header className="bg-[#102e39] text-white">
        <div className="max-w-6xl mx-auto p-5 flex items-center gap-3">
          <span className="bg-teal-600 p-2 rounded-xl">
            <ShieldCheck />
          </span>
          <strong className="text-xl tracking-tight">
            ChronoDose <span className="text-teal-300">Guard</span>
          </strong>
          <span className="ml-auto text-xs text-teal-100">
            Discharge review
          </span>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-5 space-y-5">
        <div className="flex gap-2 items-center bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-2 text-xs">
          <Info className="shrink-0" />
          Educational software prototype only. Not medical advice. Use synthetic
          data only. A clinician must verify every entry.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-bold text-3xl tracking-tight mr-auto">
            Medication audit
          </h1>
          {["json", "csv"].map((f) => (
            <button
              key={f}
              disabled={!report || busy}
              onClick={() => run(docs, f)}
            >
              <Download />
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <small className="mr-2 font-semibold uppercase tracking-widest">
            Sample cases
          </small>
          {cases.map((c, i) => (
            <button
              key={i}
              disabled={busy}
              className={
                active === i ? "bg-teal-50 text-teal-800 border-teal-600" : ""
              }
              onClick={() => {
                update(c.documents, i);
                run(c.documents);
              }}
            >
              {c.title}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <div className="grid md:grid-cols-[36%_1fr] gap-5 items-start">
          <section>
            <h2>
              <Files />
              Source documents
            </h2>
            <small>
              One order per line. Include the name, strength, route and day
              period.
            </small>
            <fieldset disabled={busy} className="mt-5">
              {docs.map((d, i) => (
                <div key={i}>
                  <div className="flex justify-between items-center">
                    <label htmlFor={"d" + i} className="font-semibold">
                      Document {i + 1}
                    </label>
                    {docs.length > 1 && (
                      <button
                        className="text-xs border-none text-slate-500"
                        onClick={() => update(docs.filter((_, j) => i !== j))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <textarea
                    id={"d" + i}
                    rows="3"
                    maxLength={8000}
                    value={d}
                    onChange={(e) =>
                      update(docs.map((v, j) => (j === i ? e.target.value : v)))
                    }
                  />
                </div>
              ))}
              <button
                className="w-full border-dashed text-teal-700"
                disabled={docs.length >= 6}
                onClick={() => update([...docs, ""])}
              >
                + Add document
              </button>
              <button
                disabled={docs.some((d) => !d.trim())}
                className="w-full bg-teal-700 text-white py-3 mt-3 hover:bg-teal-800"
                onClick={() => run(docs)}
              >
                {busy ? "Working…" : "Run audit"}
                <ArrowRight />
              </button>
            </fieldset>
          </section>
          <div className="space-y-5 min-w-0">
            {report ? (
              <>
                <section>
                  <h2>
                    <Network />
                    Conflict graph{" "}
                    <span className="ml-auto text-xs font-medium text-slate-500">
                      {report.medications.length} entries
                    </span>
                  </h2>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {["High", "Medium", "Low"].map((s) => (
                      <div
                        key={s}
                        className={s + " rounded-lg px-3 py-2 font-medium"}
                      >
                        <b className="text-xl mr-2">
                          {
                            report.conflicts.filter((c) => c.severity === s)
                              .length
                          }
                        </b>
                        {s}
                      </div>
                    ))}
                  </div>
                  {!report.conflicts.length && (
                    <p>No matching graph rules. Other risks may exist.</p>
                  )}
                  {report.conflicts.map((c, i) => (
                    <details
                      key={i}
                      open={i === 0}
                      className="border rounded-xl p-4 mb-3 break-words"
                    >
                      <summary>
                        <span
                          className={
                            c.severity + " px-2 py-1 rounded mr-2 text-xs"
                          }
                        >
                          {c.severity}
                        </span>
                        {c.conflict_type.replace(/([a-z])([A-Z])/g, "$1 $2")}
                      </summary>
                      <div className="flex flex-wrap gap-2 items-center my-4">
                        {c.path.map((n, j) => (
                          <React.Fragment key={j}>
                            {j > 0 && <ArrowRight className="text-slate-400" />}
                            <span className="rounded-lg bg-teal-50 px-3 py-2 text-teal-800 font-semibold">
                              {n}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                      <p>
                        {c.explanation} {c.guideline}
                      </p>
                      <div className="my-3 bg-slate-50 p-3 rounded-lg">
                        {c.evidence_quotes.map((q, j) => (
                          <p key={j} className="text-xs py-1">
                            <b>{c.source_docs[j]}</b> “{q}”
                          </p>
                        ))}
                      </div>
                      <small>{c.clinician_verification_note}</small>
                    </details>
                  ))}
                  <small>{report.synthesis}</small>
                </section>
                <section>
                  <h2>
                    <Clock />
                    24-hour draft timeline
                  </h2>
                  <small>
                    Only explicit, unflagged entries appear here. Omission does
                    not mean stop treatment.
                  </small>
                  {report.timeline.map(({ period, instructions }, i) => {
                    const Icon = icons[i];
                    return (
                      <div key={period} className="flex gap-3 border-b py-3">
                        <Icon className="text-teal-700 shrink-0" />
                        <b className="w-20 shrink-0">{period}</b>
                        <span>{instructions.join(" • ") || "—"}</span>
                      </div>
                    );
                  })}
                  {!!report.review.length && (
                    <details className="mt-4" open>
                      <summary>
                        Needs clinician review ({report.review.length})
                      </summary>
                      {report.review.map((v, i) => (
                        <small key={i} className="mt-2">
                          {v}
                        </small>
                      ))}
                    </details>
                  )}
                </section>
              </>
            ) : (
              <section>
                {busy
                  ? "Preparing report…"
                  : "Run an audit to view conflicts and the timeline."}
              </section>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
