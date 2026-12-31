import networkx as nx
from rank_bm25 import BM25Okapi

G = nx.Graph()
aliases = {}
for row in """paracetamol acetaminophen Tylenol Dolo Crocin Calpol Panadol
ibuprofen Advil Motrin Brufen
warfarin Coumadin Jantoven
aspirin Ecosprin Disprin
levothyroxine Synthroid Eltroxin Thyronorm
calcium Tums Caltrate
metformin Glucophage Glycomet
amlodipine Norvasc Amlong
atorvastatin Lipitor Atorva
rosuvastatin Crestor Rosuvas
omeprazole Prilosec Omez
pantoprazole Protonix Pantocid
clopidogrel Plavix Clopilet
lisinopril Zestril Prinivil
losartan Cozaar Losar
cetirizine Zyrtec Cetzine
loratadine Claritin Lorfast
naproxen Aleve Naprosyn
sildenafil Viagra Revatio
nitroglycerin Nitrostat Nitroquick
amoxicillin Amoxil Novamox
azithromycin Zithromax Azee""".splitlines():
    salt, *names = row.split()
    for name in [salt, *names]:
        aliases[name.lower()] = salt
        G.add_edge("drug:" + name.lower(), salt, kind="ingredient")

guides = [
    "DuplicateSalt Compare all labels and confirm whether a repeated ingredient was intended.",
    "Interaction warfarin aspirin ibuprofen naproxen Review both medicines together for bleeding risk.",
    "TimingClash Review timing because calcium can affect levothyroxine absorption.",
    "Interaction sildenafil nitroglycerin Check for a contraindicated combination and blood pressure risk.",
    "Interaction Check whether omeprazole affects clopidogrel activity.",
]
index = BM25Okapi([g.lower().split() for g in guides])
for a, b, k, s, i in [
    ("warfarin", "ibuprofen", "Interaction", "High", 1),
    ("warfarin", "naproxen", "Interaction", "High", 1),
    ("warfarin", "aspirin", "Interaction", "High", 1),
    ("levothyroxine", "calcium", "TimingClash", "Medium", 2),
    ("sildenafil", "nitroglycerin", "Interaction", "High", 3),
    ("clopidogrel", "omeprazole", "Interaction", "Medium", 4),
]:
    G.add_edge(a, b, kind=k, severity=s, guide=i)
    if i == 3:
        for salt in (a, b):
            G.add_edge(salt, "contraindication:nitrates+PDE5", kind="contraindication")


def retrieve(x, y):
    a, b = [next(G.neighbors("drug:" + m.drug.lower())) for m in (x, y)]
    if a == b:
        rule = dict(kind="DuplicateSalt", severity="High", guide=0)
        path = [x.drug, a, y.drug]
    else:
        rule = G.get_edge_data(a, b)
        if not rule:
            return
        path = [x.drug, a, b, y.drug]
        if rule["guide"] == 3:
            path.insert(2, "contraindication:nitrates+PDE5")
    kind = rule["kind"]
    scores = index.get_scores([a, b, kind.lower()])
    candidates = [i for i, g in enumerate(guides) if g.startswith(kind)]
    best = max(candidates, key=lambda i: float(scores[i]) + 0.5 * (i == rule["guide"]))
    return (
        kind,
        rule["severity"],
        path,
        guides[best]
        .replace("warfarin aspirin ibuprofen naproxen ", "")
        .replace("sildenafil nitroglycerin ", ""),
    )
