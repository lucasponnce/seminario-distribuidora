import re
from docx import Document
from docx.oxml.ns import qn

SRC = r"docs/DOCUMENTACION DISTRIBUIDORA.docx"
OUT = r"docs/DOCUMENTACION DISTRIBUIDORA.md"

doc = Document(SRC)
lines = []


def para_text(el):
    text = ""
    for node in el.iter():
        if node.tag == qn("w:t"):
            text += node.text or ""
    return text


def iter_blocks(doc):
    body = doc.element.body
    for child in body.iterchildren():
        if child.tag == qn("w:p"):
            yield ("p", child)
        elif child.tag == qn("w:tbl"):
            yield ("tbl", child)


def tbl_to_md(tbl_el):
    rows = []
    for tr in tbl_el.iter(qn("w:tr")):
        cells = []
        for tc in tr.iter(qn("w:tc")):
            text = ""
            for p in tc.iter(qn("w:p")):
                for t in p.iter(qn("w:t")):
                    text += t.text or ""
                text += " "
            cells.append(re.sub(r"\s+", " ", text).strip())
        rows.append(cells)
    if not rows:
        return []
    n = max(len(r) for r in rows)
    nr = []
    for r in rows:
        nr.append(r + [""] * (n - len(r)))
    sep = ["---"] * n
    out = ["| " + " | ".join(nr[0]) + " |", "| " + " | ".join(sep) + " |"]
    for r in nr[1:]:
        out.append("| " + " | ".join(r) + " |")
    return out


for kind, el in iter_blocks(doc):
    if kind == "tbl":
        lines.extend(tbl_to_md(el))
        lines.append("")
        continue
    p = el
    text = para_text(el).strip()
    style = p.pPr.pStyle.val if p.pPr is not None and p.pPr.pStyle is not None else None
    if not text and style not in (None,):
        lines.append("")
        continue
    if style and style.startswith("Heading"):
        lvl = 0
        m = re.search(r"(\d+)", style)
        if m:
            lvl = int(m.group(1))
        lines.append("#" * lvl + " " + text if lvl > 0 else "## " + text)
        lines.append("")
        continue
    if p.pPr is not None and p.pPr.numPr is not None:
        lines.append("- " + text)
        continue
    if text:
        lines.append(text)
    else:
        lines.append("")

raw = "\n".join(lines)
raw = re.sub(r"\n{3,}", "\n\n", raw)
with open(OUT, "w", encoding="utf-8") as f:
    f.write(raw.strip() + "\n")
print(f"OK {len(lines)} lineas, {len(raw)} chars")