import csv, io
from typing import Literal
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from .schemas import Request, DischargeAuditReport
from .auditor import audit

app = FastAPI(title="ChronoDose Guard")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/sample-cases")
def samples():
    return [
        dict(
            title="Repeated ingredient",
            documents=[
                "Dolo 500 mg oral morning\nNorvasc 5 mg oral evening",
                "Tylenol 500 mg oral night",
            ],
        ),
        dict(
            title="Drug interaction",
            documents=[
                "Coumadin 2 mg oral evening",
                "Advil 200 mg oral afternoon\nLipitor 10 mg oral night",
            ],
        ),
        dict(
            title="Timing review",
            documents=[
                "Synthroid 50 mcg oral morning",
                "Caltrate 600 mg oral morning\nAmlong 5 mg oral afternoon",
            ],
        ),
    ]


@app.post("/analyze")
def analyze(data: Request) -> DischargeAuditReport:
    try:
        return audit(data.documents)
    except ValueError as error:
        raise HTTPException(
            422, "Check your input and limit it to 60 mentions."
        ) from error


@app.post("/export-plan")
def export(data: Request, format: Literal["json", "csv"] = "json"):
    report = analyze(data)
    if format == "json":
        return report
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["Status", "Entry"])
    writer.writerow(["Warning", report.disclaimer])
    for slot in report.timeline:
        for entry in slot.instructions:
            writer.writerow([slot.period, entry])
    for reason in report.review:
        writer.writerow(["Review", reason])
    for conflict in report.conflicts:
        writer.writerow([conflict.severity, conflict.explanation])
    return Response(
        out.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=review.csv"},
    )
