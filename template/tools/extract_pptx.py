# Dump a .pptx into material the deck can be written from.
#   python3 tools/extract_pptx.py <deck.pptx> [out_dir=assets/source]
# Writes <out_dir>/slides.json ([{n, title, texts, notes, images, layout}]) and <out_dir>/slides.md (readable),
# and saves every embedded picture as <out_dir>/img/s<NN>_<k>.<ext>.   Requires: pip install python-pptx
import json, os, sys
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE


def shape_texts(shape, out):
    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        for s in shape.shapes:
            shape_texts(s, out)
        return
    if shape.has_text_frame:
        t = '\n'.join(p.text for p in shape.text_frame.paragraphs).strip()
        if t:
            out.append(t)
    if getattr(shape, 'has_table', False) and shape.has_table:
        rows = [' | '.join(c.text.strip() for c in r.cells) for r in shape.table.rows]
        out.append('\n'.join(rows))


def main(path, out_dir):
    prs = Presentation(path)
    os.makedirs(os.path.join(out_dir, 'img'), exist_ok=True)
    slides = []
    for n, slide in enumerate(prs.slides, 1):
        texts, images = [], []
        for shape in slide.shapes:
            shape_texts(shape, texts)
            if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                img = shape.image
                name = f's{n:02d}_{len(images) + 1}.{img.ext}'
                open(os.path.join(out_dir, 'img', name), 'wb').write(img.blob)
                images.append(name)
        title = slide.shapes.title.text.strip() if slide.shapes.title is not None and slide.shapes.title.has_text_frame else (texts[0].split('\n')[0] if texts else '')
        notes = slide.notes_slide.notes_text_frame.text.strip() if slide.has_notes_slide else ''
        slides.append({'n': n, 'title': title, 'texts': texts, 'notes': notes, 'images': images, 'layout': slide.slide_layout.name})
    json.dump(slides, open(os.path.join(out_dir, 'slides.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(out_dir, 'slides.md'), 'w', encoding='utf-8') as f:
        for s in slides:
            f.write(f"## Slide {s['n']}: {s['title']}\n\n")
            for t in s['texts']:
                f.write(t + '\n\n')
            if s['images']:
                f.write('Images: ' + ', '.join(s['images']) + '\n\n')
            if s['notes']:
                f.write('> Notes: ' + s['notes'].replace('\n', '\n> ') + '\n\n')
    print(f"{len(slides)} slides → {out_dir}/slides.json, slides.md, img/ ({sum(len(s['images']) for s in slides)} images)")


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'assets/source')
