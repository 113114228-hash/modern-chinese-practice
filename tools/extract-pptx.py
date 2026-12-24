"""
Extract the text of every slide of a .pptx (teaching slides) into a plain
text file, one block per slide, keeping ruby/pinyin runs on the same line.

    python -I tools/extract-pptx.py deck.pptx > deck.txt

Only reads the XML inside the zip; never runs anything from the file.
"""
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

NS = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "p": "http://schemas.openxmlformats.org/presentationml/2006/main"}


def slide_order(z):
    names = [n for n in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)]
    return sorted(names, key=lambda n: int(re.findall(r"\d+", n)[-1]))


def para_text(p):
    return "".join(t.text or "" for t in p.iter("{%s}t" % NS["a"])).strip()


def main(path):
    out = []
    with zipfile.ZipFile(path) as z:
        for i, name in enumerate(slide_order(z), 1):
            root = ET.fromstring(z.read(name))
            lines = []
            # text boxes / shapes
            for sp in root.iter("{%s}txBody" % NS["a"]) or []:
                pass
            for body in root.iter():
                if body.tag.endswith("}txBody"):
                    for p in body.findall("a:p", NS):
                        t = para_text(p)
                        if t:
                            lines.append(t)
            # tables (cells already include txBody, so they are covered above)
            if lines:
                out.append(f"=== slide {i} ===\n" + "\n".join(lines))
    sys.stdout.reconfigure(encoding="utf-8")
    print("\n".join(out))


if __name__ == "__main__":
    main(sys.argv[1])
