#!/usr/bin/env python3
"""Возвращает отредактированный текст обратно в index.html.

  python3 tools/text_apply.py                     — из text.md
  python3 tools/text_apply.py ПУТЬ.txt            — из другого файла
  python3 tools/text_apply.py https://docs.google.com/document/d/…/edit
                                                  — прямо из Google-документа
                                                    (доступ «у кого есть ссылка»)
  …  --check                                      — только показать, ничего не писать

Понимает оба формата: маркер отдельной строкой и маркер с текстом на той же
строке (так бывает после копирования через мессенджер или Google Docs).

Разметка внутри абзацев не теряется:
  • если текст блока не менялся — блок остаётся как был, со всеми тегами;
  • если менялся — фразы, которые раньше были в <em>/<b>/<span>/<a> и дословно
    уцелели, оборачиваются заново; перенос строки = <br>, пустая строка = <br><br>.
Перед записью делает копию index.html.bak
"""
import re, sys, pathlib, shutil, difflib, html as H, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT / "index.html"
MARK  = re.compile(r"^\s*=== *([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+) *=== *(?:\[[^\]]*\])?\s*(.*)$")
RULER = re.compile(r"^\s*(#\s*)?={10,}\s*$")
CHAT  = re.compile(r"^\[\d\d[./]\d\d[./]\d{4},? \d\d:\d\d(?::\d\d)?\] [^:]{1,40}: ?")
ELEM  = re.compile(r'<(h1|h2|h3|h4|p|li|span|div|button)([^>]*data-t="([^"]+)"[^>]*)>(.*?)</\1>', re.S)
INLINE = re.compile(r'<(em|b|strong|i|span|a)(\s[^>]*)?>(.*?)</\1>', re.S)

def plain(x):
    return re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", x))).strip()

def load_source(arg):
    if arg.startswith("http"):
        m = re.search(r"/document/d/([A-Za-z0-9_\-]+)", arg)
        if not m: sys.exit("не похоже на ссылку на Google-документ")
        url = f"https://docs.google.com/document/d/{m.group(1)}/export?format=txt"
        with urllib.request.urlopen(url, timeout=60) as r:
            raw = r.read().decode("utf-8-sig")
        if raw.lstrip().startswith("<"):
            sys.exit("документ не открылся — включите доступ «Все, у кого есть ссылка»")
        return raw
    return pathlib.Path(arg).expanduser().read_text(encoding="utf-8-sig")

def read_blocks(raw):
    lines = [CHAT.sub("", l) for l in raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    blocks, key, buf, in_comment = {}, None, [], False
    def close():
        if key is not None:
            b = list(buf)
            while b and not b[0].strip(): b.pop(0)
            while b and not b[-1].strip(): b.pop()
            blocks[key] = b
    for l in lines:
        s = l.strip()
        if s.startswith("<!--"): in_comment = True
        if in_comment:
            if "-->" in s: in_comment = False
            continue
        m = MARK.match(l)
        if m:
            close(); key, buf = m.group(1), []
            if m.group(2).strip(): buf.append(m.group(2))
        elif RULER.match(l) or s.startswith("#  "):
            close(); key, buf = None, []
        elif key is not None:
            buf.append(l)
    close()
    return blocks

def to_html(lines):
    paras, cur = [], []
    for l in lines:
        if l.strip(): cur.append(H.escape(l.strip(), quote=False))
        elif cur: paras.append("<br>".join(cur)); cur = []
    if cur: paras.append("<br>".join(cur))
    return "<br><br>".join(paras)

def rewrap(old_inner, out):
    """Заново обернуть фразы, которые в старом блоке были в инлайн-тегах."""
    restored, lost, pos = [], [], 0
    for im in INLINE.finditer(old_inner):
        tag, attrs, body = im.group(1), im.group(2) or "", im.group(3)
        needle = H.escape(plain(body), quote=False)
        if not needle: continue
        def free(i):       # не внутри уже вставленного тега
            return out.rfind("<", 0, i) <= out.rfind(">", 0, i)
        idx = out.find(needle, pos)
        while idx != -1 and not free(idx): idx = out.find(needle, idx + 1)
        if idx == -1:
            idx = out.find(needle)
            while idx != -1 and not free(idx): idx = out.find(needle, idx + 1)
        if idx == -1:
            lost.append(f"<{tag}>{plain(body)}</{tag}>"); continue
        o = f"<{tag}{attrs}>"
        out = out[:idx] + o + needle + f"</{tag}>" + out[idx + len(needle):]
        pos = idx + len(o) + len(needle) + len(tag) + 3
        restored.append(plain(body))
    return out, restored, lost

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check = "--check" in sys.argv
    src = args[0] if args else str(ROOT / "text.md")
    blocks = read_blocks(load_source(src))
    if not blocks: sys.exit("не найдено ни одного блока === ключ ===")

    html = HTML.read_text(encoding="utf-8")
    seen, changed, lost_all, empty, n_restored = set(), [], [], [], 0
    edits = []
    for m in ELEM.finditer(html):
        key, old = m.group(3), m.group(4)
        seen.add(key)
        if key not in blocks: continue
        new_lines = blocks[key]
        if not any(l.strip() for l in new_lines): empty.append(key); continue
        if plain(old) == plain(" ".join(new_lines)): continue
        out, restored, lost = rewrap(old, to_html(new_lines))
        n_restored += len(restored)
        lost_all += [(key, t) for t in lost]
        changed.append((key, plain(old), plain(out)))
        edits.append((m.start(4), m.end(4), out))
    for a, b, out in sorted(edits, reverse=True):
        html = html[:a] + out + html[b:]

    print(f"изменено блоков: {len(changed)}   разметка возвращена: {n_restored}   "
          f"не вернулась: {len(lost_all)}")
    for key, o, n in changed[:200]:
        print(f"\n  ── {key}")
        for line in difflib.unified_diff([o], [n], lineterm="", n=0):
            if line.startswith(("---", "+++", "@@")): continue
            print("    " + line[:160] + ("…" if len(line) > 160 else ""))
    if lost_all:
        print("\nразметка, которую не удалось вернуть (фраза переписана):")
        for k, t in lost_all: print(f"   {k:12s} {t[:90]}")
    if empty: print("\nпустые блоки пропущены:", ", ".join(empty))
    missing = sorted(set(blocks) - seen)
    if missing: print("\nключей нет на странице (опечатка?):", ", ".join(missing))

    if check: print("\n--check: ничего не записано"); return
    if not changed: print("нечего применять"); return
    shutil.copy(HTML, HTML.with_suffix(".html.bak"))
    HTML.write_text(html, encoding="utf-8")
    print(f"\nзаписано в {HTML.name}; прежняя версия — {HTML.name}.bak")

if __name__ == "__main__":
    main()
