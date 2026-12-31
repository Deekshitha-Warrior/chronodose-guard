import re
from .graph_rag import aliases
from .schemas import ExtractedMed

names = re.compile(r"\b(?:" + "|".join(aliases) + r")\b", re.I)
periods = ["Morning", "Afternoon", "Evening", "Night"]


def strip_pii(text):
    text = re.sub(
        r"(?im)\b(?:patient(?: name)?|name|mrn|uhid|(?:patient )?id|phone|mobile|dob)\s*[:#=-]?\s*[^,;\n]+",
        "[removed]",
        text,
    )
    text = re.sub(r"[\w.+-]+@[\w.-]+|\+?\d[\d ()-]{7,}\d", "[removed]", text)
    return text


def parse(documents):
    meds, review = [], []
    for num, doc in enumerate(documents, 1):
        source = f"Document {num}"
        for line in doc.splitlines():
            line = line.strip()
            if not line:
                continue
            clean = strip_pii(line)
            hits = list(names.finditer(clean))
            if not hits or clean != line:
                review.append(f"{source}: unrecognized or redacted line")
            for hit in hits:
                drug = hit.group()
                strength = re.search(r"\b\d+(?:\.\d+)?\s*(?:mg|mcg|g)\b", clean, re.I)
                route = re.search(
                    r"\b(?:oral|po|iv|topical|sublingual|im)\b", clean, re.I
                )
                slots = [
                    p for p in periods if re.search(r"\b" + p + r"\b", clean, re.I)
                ]
                freq = re.search(
                    r"\b(?:once daily|twice daily|daily|bid|tid|od|prn|q\d+h)\b",
                    clean,
                    re.I,
                )
                full = re.fullmatch(
                    r"\w+\s+([1-9]\d*(?:\.\d+)?|0\.\d*[1-9]\d*)\s*(?:mg|mcg|g)\s+(?:oral|po)\s+(?:(?:once )?daily\s+)?(?:morning|afternoon|evening|night)",
                    clean,
                    re.I,
                )
                meds.append(
                    ExtractedMed(
                        drug=drug,
                        salt=aliases[drug.lower()],
                        strength=strength.group() if strength else "unknown",
                        frequency=freq.group()
                        if freq
                        else ("daily" if full else "unknown"),
                        route=route.group() if route else "unknown",
                        source_doc=source,
                        quote=clean,
                        periods=slots,
                        complete=bool(full and clean == line),
                    )
                )
                if len(meds) > 60:
                    raise ValueError("Limit input to 60 medication mentions.")
    return meds, review
