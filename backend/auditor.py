import os
from itertools import combinations
from dotenv import load_dotenv
from .med_nlp import parse, periods
from .graph_rag import retrieve
from .schemas import GraphConflict, ScheduleSlot, DischargeAuditReport

load_dotenv()
NOTICE = "Educational software prototype only. Not medical advice. Use synthetic data only. A clinician must verify every entry before use."


def synthesize(conflicts):
    key = os.getenv("GEMINI_API_KEY")
    if not conflicts or not key:
        return "Local graph review"
    # Only allow a choice among evidence-backed review priorities.
    options = list(
        dict.fromkeys(
            c.guideline for c in conflicts if c.severity == conflicts[0].severity
        )
    )
    try:
        from google import genai

        with genai.Client(api_key=key, http_options={"timeout": 8000}) as client:
            result = client.models.generate_content(
                model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
                contents="Prioritize one clinician review check based on these interaction mechanisms. Return only its zero-based integer index. "
                + str(list(enumerate(options))),
            )
            choice = int(result.text.strip())
            if 0 <= choice < len(options):
                return "Gemini review priority · " + options[choice]
    except Exception:
        pass
    return "Gemini unavailable · local graph review"


def audit(documents):
    meds, review = parse(documents)
    conflicts = []
    blocked = set()
    for (i, x), (j, y) in combinations(enumerate(meds), 2):
        match = retrieve(x, y)
        if not match:
            continue
        kind, severity, path, guide = match
        blocked.update([i, j])
        explanation = {
            "DuplicateSalt": f"Both entries contain {x.salt}. They may repeat the same treatment.",
            "Interaction": f"The graph flags {x.salt} together with {y.salt}.",
            "TimingClash": "These entries may need separation. Day periods alone cannot verify the interval.",
        }[kind]
        conflicts.append(
            GraphConflict(
                conflict_type=kind,
                severity=severity,
                path=path,
                source_docs=[x.source_doc, y.source_doc],
                evidence_quotes=[x.quote, y.quote],
                explanation=explanation,
                guideline=guide.split(" ", 1)[1],
                clinician_verification_note="Ask the discharge clinician to reconcile both entries and confirm the final instructions.",
            )
        )
    conflicts.sort(key=lambda c: ["High", "Medium", "Low"].index(c.severity))
    slots = {p: [] for p in periods}
    uncertain = bool(review) or any(not m.complete for m in meds)
    for i, m in enumerate(meds):
        if uncertain or i in blocked:
            review.append(
                f"{m.source_doc} · {m.drug} · "
                + ("conflict" if i in blocked else "incomplete document review")
            )
        else:
            slots[m.periods[0]].append(
                f"{m.drug} · {m.strength} by mouth · {m.source_doc}"
            )
    return DischargeAuditReport(
        medications=meds,
        conflicts=conflicts,
        review=review,
        timeline=[ScheduleSlot(period=p, instructions=v) for p, v in slots.items()],
        synthesis=synthesize(conflicts),
        disclaimer=NOTICE,
    )
