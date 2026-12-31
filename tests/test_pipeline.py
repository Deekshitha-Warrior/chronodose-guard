import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from backend.main import app, samples
from backend.auditor import audit
from backend.med_nlp import strip_pii
from backend.schemas import GraphConflict, Request

client = TestClient(app)


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)


@pytest.mark.parametrize(
    "i,kind", list(enumerate(["DuplicateSalt", "Interaction", "TimingClash"]))
)
def test_cases(i, kind):
    docs = samples()[i]["documents"]
    report = audit(docs)
    c = report.conflicts[0]
    assert c.conflict_type == kind
    assert all(q in d for q, d in zip(c.evidence_quotes, docs))
    if i == 1:
        assert c.path == ["Coumadin", "warfarin", "ibuprofen", "Advil"]
    assert sum(len(s.instructions) for s in report.timeline) == 1
    assert len(report.review) == 2
    with pytest.raises(ValidationError):
        GraphConflict(**{**c.model_dump(), "severity": "Critical"})


def test_pii():
    assert (
        strip_pii("Patient: Jane Doe\nID: AB123\n+91 9876543210").splitlines()
        == ["[removed]"] * 3
    )


def test_strict():
    with pytest.raises(ValidationError):
        Request(documents=[123])
    assert client.post("/analyze", json={"documents": [" "]}).status_code == 422


@pytest.mark.parametrize(
    "line",
    [
        "stop Dolo 500 mg oral morning",
        "Unknown drug",
        "Dolo 500 mg BID",
        "Dolo 0 mg oral morning",
    ],
)
def test_uncertain(line):
    r = audit([line, "Lipitor 10 mg oral night"])
    assert r.review and not any(s.instructions for s in r.timeline)


def test_api():
    docs = client.get("/sample-cases").json()[0]["documents"]
    for path in ["/analyze", "/export-plan", "/export-plan?format=csv"]:
        r = client.post(path, json=dict(documents=docs))
        assert r.status_code == 200 and "Norvasc" in r.text and "Educational" in r.text


def test_ranking():
    r = audit(["Synthroid\nCaltrate\nViagra\nNitrostat"])
    assert [c.severity for c in r.conflicts] == ["High", "Medium"]
    assert "contraindication" in r.conflicts[0].path[2]


def test_gemini_boundary(monkeypatch):
    from google import genai
    from unittest.mock import MagicMock

    fake = MagicMock()
    call = fake.return_value.__enter__.return_value.models.generate_content
    call.return_value.text = "0"
    monkeypatch.setattr(genai, "Client", fake)
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    docs = [
        "Unlabelled Jane Smith\nCoumadin 2 mg oral morning",
        "Advil 200 mg oral night",
    ]
    report = audit(docs)
    assert "Jane" not in str(call.call_args)
    assert report.synthesis.startswith("Gemini review priority")
    call.side_effect = TimeoutError
    fallback = audit(docs)
    assert "unavailable" in fallback.synthesis
    assert (
        fallback.conflicts == report.conflicts and fallback.timeline == report.timeline
    )
