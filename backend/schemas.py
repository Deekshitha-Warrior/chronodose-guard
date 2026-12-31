from typing import Literal, Annotated
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)
]
Period = Literal["Morning", "Afternoon", "Evening", "Night"]


class Strict(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class Request(Strict):
    documents: list[Text] = Field(min_length=1, max_length=6)


class ExtractedMed(Strict):
    drug: Text
    salt: Text
    strength: Text
    frequency: Text
    route: Text
    source_doc: Text
    quote: Text
    periods: list[Period]
    complete: bool


class GraphConflict(Strict):
    conflict_type: Literal["DuplicateSalt", "Interaction", "TimingClash"]
    severity: Literal["High", "Medium", "Low"]
    source_docs: list[Text] = Field(min_length=2, max_length=2)
    evidence_quotes: list[Text] = Field(min_length=2, max_length=2)
    path: list[Text] = Field(min_length=3)
    explanation: Text
    clinician_verification_note: Text
    guideline: Text


class ScheduleSlot(Strict):
    period: Period
    instructions: list[Text]


class DischargeAuditReport(Strict):
    medications: list[ExtractedMed]
    conflicts: list[GraphConflict]
    timeline: list[ScheduleSlot] = Field(min_length=4, max_length=4)
    review: list[Text]
    synthesis: Text
    disclaimer: Text
