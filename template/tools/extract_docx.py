# Dump a .docx (speech script, brief, revision list) to plain text, keeping headings and tables.
#   python3 tools/extract_docx.py <file.docx> [out.txt]      Requires: pip install python-docx
import sys
from docx import Document


def main(path, out):
    doc = Document(path)
    lines = []
    for block in doc.element.body.iterchildren():
        tag = block.tag.split('}')[-1]
        if tag == 'p':
            p = next(x for x in doc.paragraphs if x._p is block)
            t = p.text.strip()
            if not t:
                continue
            style = (p.style.name or '').lower()
            lines.append(('#' * int(style[-1]) + ' ' if style.startswith('heading') and style[-1].isdigit() else '') + t)
        elif tag == 'tbl':
            tbl = next(x for x in doc.tables if x._tbl is block)
            for row in tbl.rows:
                lines.append(' | '.join(c.text.strip() for c in row.cells))
            lines.append('')
    text = '\n'.join(lines)
    if out:
        open(out, 'w', encoding='utf-8').write(text)
        print(f'{len(lines)} lines → {out}')
    else:
        print(text)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
