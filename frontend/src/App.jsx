import Model from "./Model";
import "@fontsource-variable/manrope/index.css";
import {
  LayoutDashboard,
  CircleHelp,
  ClipboardList,
  Plus,
  X,
  ScanLine,
  Pill,
  Layers,
  ArrowLeftRight,
  Clock3,
  ChevronDown,
  FileText,
  FileJson,
  Sheet,
  CircleAlert,
  Activity,
  BookOpenCheck,
  ChevronRight,
} from "lucide-react";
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
const api =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : "/api");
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
        fail("Could not load samples. Please refresh.");
        wait(false);
      });
  }, []);
  const [page, view] = useState("Audit"),
    [menu, open] = useState(false);
  const guide = React.useRef(null);
  const results = React.useRef(null);
  useEffect(() => {
    const close = (e) => {
      if (!e.target.closest?.(".exports") || e.key === "Escape") open(false);
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", close);
    };
  }, []);
  function go(p) {
    view(p);
    requestAnimationFrame(() =>
      document.getElementById(p)?.scrollIntoView({ block: "start" }),
    );
  }
  const samples = [Layers, ArrowLeftRight, Clock3];
  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="brand" href="#Audit" onClick={() => view("Audit")}>
            <span>
              <ShieldCheck />
            </span>
            ChronoDose<b>Guard</b>
          </a>
          <nav>
            {[
              ["Audit", LayoutDashboard, "Workspace"],
              ["Timeline", Clock, "24-hour timeline"],
            ].map(([p, I, name]) => (
              <button
                key={p}
                className={page === p ? "on" : ""}
                onClick={() => go(p)}
              >
                <I />
                {name}
              </button>
            ))}
          </nav>
          <button
            className="help"
            aria-label="How to use this dashboard"
            onClick={() => guide.current.showModal()}
          >
            <CircleHelp />
          </button>
          <div className="exports">
            <button
              className="export"
              disabled={!report || busy}
              onClick={() => open(!menu)}
              aria-expanded={menu}
            >
              <Download />
              Export
              <ChevronDown />
            </button>
            {menu && (
              <div className="popover">
                {[
                  ["json", FileJson],
                  ["csv", Sheet],
                ].map(([f, I]) => (
                  <button
                    key={f}
                    onClick={() => {
                      open(false);
                      run(docs, f);
                    }}
                  >
                    <I />
                    Download {f.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="wrap" id="Audit">
        <div className="hero">
          <div className="intro">
            <div className="label">
              <Activity /> DISCHARGE REVIEW
            </div>
            <h1>
              Medication audit<span>.</span>
            </h1>
            <p>
              Compare prescriptions, spot conflicts and review a 24-hour plan.
            </p>
            <div className="samples">
              {cases.map((c, i) => {
                let I = samples[i] || Pill;
                return (
                  <button
                    key={i}
                    disabled={busy}
                    aria-pressed={i === active}
                    onClick={() => {
                      update(c.documents, i);
                      view("Audit");
                      run(c.documents);
                    }}
                  >
                    <I />
                    {c.title}
                  </button>
                );
              })}
            </div>
          </div>
          <Model />
        </div>
        <div className="notice">
          <Info />
          <span>
            <strong>Educational prototype.</strong> Use synthetic data only.
            This is not medical advice. A clinician must verify all entries.
          </span>
        </div>
        {error && (
          <div role="alert" className="warning">
            {error}
          </div>
        )}
        <div className="columns">
          <section className="panel">
            <h2>
              <i>
                <Files />
              </i>
              Source documents
              <button
                className="add"
                disabled={busy || docs.length >= 6}
                onClick={() => {
                  update([...docs, ""]);
                  requestAnimationFrame(() =>
                    document.getElementById("d" + docs.length)?.focus(),
                  );
                }}
              >
                <Plus />
                Add document
              </button>
            </h2>
            <p className="hint">
              Enter one medication per line with strength, route and timing.
            </p>
            <fieldset disabled={busy}>
              {docs.map((d, i) => (
                <div className="doc" key={i}>
                  <div>
                    <label htmlFor={"d" + i}>
                      <FileText />
                      Document {i + 1}
                    </label>
                    {docs.length > 1 && (
                      <button
                        aria-label={"Remove document " + (i + 1)}
                        onClick={() => update(docs.filter((_, j) => i !== j))}
                      >
                        <X />
                      </button>
                    )}
                  </div>
                  <textarea
                    id={"d" + i}
                    rows={Math.min(7, Math.max(2, d.split("\n").length))}
                    value={d}
                    maxLength={8000}
                    placeholder="e.g. Dolo 500 mg oral morning"
                    onChange={(e) =>
                      update(docs.map((v, j) => (j === i ? e.target.value : v)))
                    }
                  />
                </div>
              ))}
            </fieldset>
            <button
              className="primary"
              disabled={busy || docs.some((d) => !d.trim())}
              onClick={async () => {
                await run(docs);
                requestAnimationFrame(() =>
                  results.current?.scrollIntoView({ block: "nearest" }),
                );
              }}
            >
              <ScanLine />
              {busy ? "Working…" : "Run audit"}
              <ArrowRight />
            </button>
          </section>
          <section className="panel" ref={results} aria-live="polite">
            <h2>
              <i>
                <Network />
              </i>
              Conflict analysis
              {report && (
                <small className="count">
                  {report.medications.length} entries
                </small>
              )}
            </h2>
            {report ? (
              <div className="enter" key={active}>
                <div className="metrics">
                  {["High", "Medium", "Low"].map((s) => (
                    <div className={s} key={s}>
                      <span className="dot" />
                      {s}
                      <b>
                        {
                          report.conflicts.filter((c) => c.severity === s)
                            .length
                        }
                      </b>
                    </div>
                  ))}
                </div>
                {!report.conflicts.length && (
                  <div className="blank">
                    <BookOpenCheck />
                    No matching graph rules. Other risks may exist.
                  </div>
                )}
                {report.conflicts.map((c, i) => (
                  <details key={i} open={i === 0} className="conflict">
                    <summary>
                      <span className={"tag " + c.severity}>
                        <CircleAlert />
                        {c.severity}
                      </span>
                      {c.conflict_type.replace(/([a-z])([A-Z])/g, "$1 $2")}
                      <ChevronDown />
                    </summary>
                    <div className="path">
                      {c.path.map((node, j) => (
                        <React.Fragment key={j}>
                          {j !== 0 && (
                            <span className="edge">
                              <ChevronRight />
                            </span>
                          )}
                          <span
                            className={
                              j === 0 || j === c.path.length - 1
                                ? "drug"
                                : "salt"
                            }
                          >
                            {(j === 0 || j === c.path.length - 1) && <Pill />}
                            {node}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                    <p>
                      {c.explanation} {c.guideline}
                    </p>
                    <div className="quotes">
                      {c.evidence_quotes.map((q, j) => (
                        <div key={j}>
                          <strong>{c.source_docs[j]}</strong>“{q}”
                        </div>
                      ))}
                    </div>
                    <p className="verify">
                      <ShieldCheck />
                      {c.clinician_verification_note}
                    </p>
                  </details>
                ))}
                <div className="foot">
                  <span className="dot" />
                  {report.synthesis}
                </div>
              </div>
            ) : (
              <div className="blank">
                <ScanLine />
                {busy
                  ? "Checking medication entries…"
                  : "Run an audit to see the evidence."}
              </div>
            )}
          </section>
        </div>
        <section id="Timeline" className="panel">
          <h2>
            <i>
              <Clock />
            </i>
            24-hour draft timeline<span className="count">For review</span>
          </h2>
          <p className="hint">
            Only explicit, unflagged entries appear. Omission does not mean stop
            treatment.
          </p>
          {report ? (
            <>
              <div className="time">
                {report.timeline.map((s, i) => {
                  let I = icons[i];
                  return (
                    <div key={i}>
                      <h3>
                        <I />
                        {s.period}
                      </h3>
                      {s.instructions.length ? (
                        s.instructions.map((v, j) => <p key={j}>{v}</p>)
                      ) : (
                        <small>No draft entries</small>
                      )}
                    </div>
                  );
                })}
              </div>
              {!!report.review.length && (
                <details className="review" open>
                  <summary>
                    <ClipboardList />
                    Needs clinician review ({report.review.length})
                    <ChevronDown />
                  </summary>
                  {report.review.map((v, i) => (
                    <p key={i}>{v}</p>
                  ))}
                </details>
              )}
            </>
          ) : (
            <p>Run an audit to prepare the timeline.</p>
          )}
        </section>
      </main>
      <dialog ref={guide}>
        <h2>
          Using the workspace
          <button aria-label="Close" onClick={() => guide.current.close()}>
            <X />
          </button>
        </h2>
        <p>
          Choose a sample above the documents, or edit the synthetic entries.
          Each edit clears the old results.
        </p>
        <p>
          Use one order per line, for example “Dolo 500 mg oral morning”. Select
          Run audit, then open a conflict to compare its source quotes.
        </p>
        <p>
          Review the timeline and excluded entries before exporting. The graph
          is incomplete and cannot establish medication safety.
        </p>
        <p>
          Drag the capsule to rotate it. Use its pause button to stop motion.
        </p>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
