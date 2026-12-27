"""Dependency-free receiver checks of the public Node replay and exported files."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
REPLAY = ROOT / "replay.cjs"
NOTE = "Keep the proof sheet with the drying rack."
W_NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
CASES = [
    ("default", [], 49, 133, "spare 7", "Spare capacity (prints): 7."),
    ("fit", ["56"], 56, 140, "spare 0", "No capacity remains."),
    ("over", ["61"], 61, 145, "over by 5", "Ask for room for 5 more prints"),
]


def need(condition, label):
    if not condition:
        raise AssertionError(label)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def invoke(cwd, *args, ok=True):
    p = subprocess.run(
        ["node", str(REPLAY), *args], cwd=cwd,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=45, check=False,
    )
    need((p.returncode == 0) == ok, f"Unexpected replay exit {p.returncode}:\n{p.stdout}")
    return p.stdout


def check_source_map():
    mapping = json.loads((ROOT / "SOURCES.json").read_text(encoding="utf-8"))
    lines = (ROOT / "kernel.js").read_bytes().splitlines(keepends=True)
    spans = mapping["lines_1_based_inclusive"]
    need(bool(spans), "The published source map must contain mapped spans")
    for row in spans:
        start, end = row["kernel"]
        need(1 <= start <= end <= len(lines), f"Invalid mapped span: {row['path']}")
        need(sha(b"".join(lines[start - 1:end])) == row["sha256"],
             f"Mapped kernel bytes differ: {row['path']} lines {start}-{end}")
    print(f"PASS source map: {len(spans)} published mapped kernel ranges")


def check_export(case, folder):
    label, args, changed, total, capacity, decision = case
    stdout = invoke(folder, *args)
    need(stdout.count("saved state unchanged") == 12, f"{label}: denial controls")
    exported = list(folder.glob("capacity-*"))
    need(len(exported) == 1, f"{label}: exactly one output folder")
    run = exported[0]
    need({p.name for p in run.iterdir()} == {"state.json", "handoff.docx"},
         f"{label}: output files")
    state_file = run / "state.json"
    original_state = state_file.read_bytes()
    saved = json.loads(original_state)
    w = saved["job"]
    comparison = w["studio"]["workContract"]["check"]["comparison"]
    terms = {t["item"].rsplit("/", 1)[-1]: t["value"] for t in comparison["terms"]}
    need(terms == {"marigold": changed, "lagoon": 53, "orchid": 31},
         f"{label}: correction isolated to the assigned item")
    need(sum(terms.values()) == total and comparison["limit"]["value"] == 140,
         f"{label}: arithmetic")
    excluded = comparison["exclusions"]
    need(len(excluded) == 1 and excluded[0]["item"].endswith("/iris")
         and excluded[0]["status"] == "delivered" and "28" in excluded[0]["source"]["quote"],
         f"{label}: delivered work excluded")
    a = w["artifact"]
    sections = {s["id"]: s["body"] for s in a["sections"]}
    need(sections["note"] == NOTE, f"{label}: owner note preserved")
    need(f"Capacity: {total}/140 prints · {capacity}" in sections["comparison"],
         f"{label}: saved capacity conclusion")
    need(decision in sections["decision"], f"{label}: saved decision")
    need(sections["decision"].startswith("The confirmed work fits") == (total <= 140),
         f"{label}: fit versus over decision")
    binding = w["approvalBinding"]
    need(w["accepted"]["rev"] == w["rev"] == binding["revision"]
         and binding["workId"] == w["id"] and binding["hash"] == a["hash"]
         and binding["comparisonBasis"] == w["studio"]["workContract"]["basis"],
         f"{label}: current approval identity")
    need(saved["retired"]["rev"] < w["rev"] and saved["retired"]["approval"] != binding["digest"],
         f"{label}: old approval retired")
    docx = run / "handoff.docx"
    data = docx.read_bytes()
    digest = sha(data)
    need(digest == w["staged"]["files"]["Word"] == binding["files"]["Word"],
         f"{label}: staged, approved and actual download hash")
    need(digest in stdout, f"{label}: first fresh-process output hash")
    with zipfile.ZipFile(docx) as z:
        need(z.testzip() is None, f"{label}: DOCX ZIP CRC")
        need({"[Content_Types].xml", "_rels/.rels", "word/document.xml",
              "docProps/custom.xml"} <= set(z.namelist()), f"{label}: DOCX structural parts")
        doc = ET.fromstring(z.read("word/document.xml"))
        paragraphs = ["".join(t.text or "" for t in p.findall(".//w:t", W_NS))
                      for p in doc.findall(".//w:p", W_NS)]
        expected = [a["title"], a["documentLabel"]]
        for section in a["sections"]:
            expected.append(section["title"])
            expected.extend(line for line in section["body"].split("\n") if line.strip())
        need(paragraphs == expected, f"{label}: exact editable Word paragraphs")
        props = {p.attrib["name"]: next(iter(p)).text
                 for p in ET.fromstring(z.read("docProps/custom.xml"))}
        need(props["WorkId"] == w["id"] and props["Revision"] == str(w["rev"])
             and props["ArtifactHash"] == a["hash"]
             and props["ApprovalScope"] == "release for download"
             and props["SourceVersions"] == ";".join(f"{row[0]}@{row[1]}" for row in binding["sources"]),
             f"{label}: Word identity matches approved state")
    # Reopen in a separately created directory, not the writer process or store.
    receiver = folder / "receiver"
    receiver.mkdir()
    (receiver / "state.json").write_bytes(original_state)
    invoke(receiver, "--resume")
    need((receiver / "handoff.docx").read_bytes() == data,
         f"{label}: fresh reader byte-for-byte export")
    need((receiver / "state.json").read_bytes() == original_state,
         f"{label}: verified reader leaves saved input unchanged")
    # A conflicting approved-file digest must not produce even a first export.
    bad = folder / "tampered"
    bad.mkdir()
    saved["job"]["approvalBinding"]["files"]["Word"] = "0" * 64
    (bad / "state.json").write_text(json.dumps(saved), encoding="utf-8")
    invoke(bad, "--resume", ok=False)
    need(not (bad / "handoff.docx").exists(), f"{label}: tampered approval refused")
    print(f"PASS {label}: {total}/140, approved Word {digest}; fresh reopen and tamper refusal")


def main():
    check_source_map()
    with tempfile.TemporaryDirectory(prefix="outcome-review-") as output:
        top = Path(output)
        for case in CASES:
            folder = top / case[0]
            folder.mkdir()
            check_export(case, folder)
        invalid = top / "invalid"
        invalid.mkdir()
        invoke(invalid, "64", ok=False)
        need(not list(invalid.iterdir()), "Rejected unchanged count made an output")
        print("PASS unchanged count refused before output")


if __name__ == "__main__":
    main()
