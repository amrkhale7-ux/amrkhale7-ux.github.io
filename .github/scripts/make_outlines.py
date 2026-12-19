"""Cut the outline part out of each oyka lecture PDF.

Every lecture PDF has four parts. Part 2 starts with an oyka divider page
("PART 2 · Outline Summary Sheet") and ends right before the "PART 3" divider.
This script copies those pages into <name>_Outline_oyka.pdf and adds a
"Summary out line" entry with the same title to library.json.

If the divider isn't found, nothing is cut for that file (no guessing).
The admin can then type the pages by hand in the file's "outline_pages" field (e.g. 15-18).
"""
import argparse, datetime, json, os, re, sys
import logging
from pypdf import PdfReader, PdfWriter

logging.getLogger("pypdf").setLevel(logging.ERROR)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIB = os.path.join(ROOT, 'library.json')
# lectures already cut once: if their outline entry goes missing (e.g. the CMS saved an
# older copy of library.json), it gets linked again instead of being lost.
DONE = os.path.join(ROOT, '.github', 'outlines-done.json')


def norm(t):
    return re.sub(r'\s+', '', t or '').upper()


def find_range(reader):
    """Return (first, last) 0-based pages of the outline part, or None."""
    txt = [norm(p.extract_text()) for p in reader.pages]
    start = next((i for i, t in enumerate(txt)
                  if 'PART2' in t and 'OUTLINE' in t and len(t) < 400), None)
    if start is None:
        return None
    end = next((i - 1 for i in range(start + 1, len(txt))
                if re.search(r'PART[3-9]', txt[i]) and len(txt[i]) < 400), None)
    if end is None:
        return None
    body = txt[start + 1:end + 1]
    if not (1 <= len(body) <= 15) or not any('OUTLINESUMMARYSHEET' in t for t in body):
        return None
    return start, end


def parse_pages(spec, n):
    m = re.fullmatch(r'\s*(\d+)\s*[-–]\s*(\d+)\s*', str(spec or ''))
    if not m:
        return None
    a, b = int(m.group(1)) - 1, int(m.group(2)) - 1
    return (a, b) if 0 <= a <= b < n else None


def outline_url(url):
    base = url[:-len('.pdf')]
    base = base[:-len('_oyka')] if base.endswith('_oyka') else base
    return base + '_Outline_oyka.pdf'


def cut(src, dst, rng):
    r = PdfReader(src)
    w = PdfWriter()
    for i in range(rng[0], rng[1] + 1):
        w.add_page(r.pages[i])
    title = os.path.basename(dst)[:-4].replace('_', ' ')
    w.add_metadata({'/Title': title, '/Author': 'oyka team'})
    with open(dst, 'wb') as fh:
        w.write(fh)
    return rng[1] - rng[0] + 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', help='only cut files added on or after this date (YYYY-MM-DD)')
    ap.add_argument('--only', nargs='*', default=[], help='section|part pairs to cut regardless of date')
    ap.add_argument('--today', default=datetime.date.today().isoformat())
    a = ap.parse_args()
    only = {tuple(x.split('|')) for x in a.only}

    done = json.load(open(DONE, encoding='utf-8')) if os.path.exists(DONE) else []
    raw = open(LIB, encoding='utf-8').read()
    lib = json.loads(raw)
    changed, report = False, []
    for sec in lib.get('sections', []):
        files = sec.get('files') or []
        i = 0
        while i < len(files):
            f = files[i]
            i += 1
            if not isinstance(f, dict) or f.get('kind', 'explain') != 'explain':
                continue
            url = str(f.get('file') or '')
            if not (url.startswith('/files/') and url.lower().endswith('.pdf')):
                continue
            part = f.get('part') or 'lectures'
            ourl = outline_url(url)
            if any(isinstance(g, dict) and g.get('kind') == 'summary' and g.get('file') == ourl for g in files):
                continue
            src, dst = ROOT + url, ROOT + ourl
            if not os.path.exists(src):
                continue
            if str(f.get('outline_pages') or '').strip() == '0':
                continue  # admin turned the outline off for this file
            added = str(f.get('added') or '')[:10]
            wanted = (sec.get('name'), part) in only or (a.since and added >= a.since) or url in done
            if not wanted:
                continue
            if not os.path.exists(dst):
                reader = PdfReader(src)
                rng = parse_pages(f.get('outline_pages'), len(reader.pages)) or find_range(reader)
                if not rng:
                    msg = f"{sec.get('name')} / {f.get('title_en')}: outline divider not found, nothing cut"
                    print(f'::warning::{msg}')
                    report.append('skip ' + msg)
                    continue
                pages = cut(src, dst, rng)
                report.append(f"cut {sec.get('name')} / {f.get('title_en')}: pages {rng[0]+1}-{rng[1]+1} -> {ourl}")
            else:
                pages = len(PdfReader(dst).pages)
                report.append(f"relink {sec.get('name')} / {f.get('title_en')} -> {ourl}")
            entry = {'part': part, 'kind': 'summary', 'title_en': f.get('title_en', ''),
                     'title_ar': f.get('title_ar', ''), 'file': ourl, 'pages': pages, 'added': a.today}
            if url not in done:
                done.append(url)
            files.insert(i, entry)
            i += 1
            changed = True
    if changed:
        with open(LIB, 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(lib, indent=2, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))
        with open(DONE, 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(done, indent=2) + '\n')
    print('\n'.join(report) or 'nothing to do')


if __name__ == '__main__':
    main()
