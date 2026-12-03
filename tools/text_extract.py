#!/usr/bin/env python3
"""Помечает текстовые блоки index.html атрибутом data-t и выгружает их в text.md.

  python3 tools/text_extract.py        — разметить и выгрузить
Повторный запуск безопасен: существующие data-t сохраняются.
"""
import re, pathlib, collections
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT / "index.html"
OUT  = ROOT / "text.md"

TEXT_TAGS = {"h1", "h2", "h3", "h4", "p", "li"}          # всегда берём
CLASS_TAGS = {"div": {"act-sub", "tag", "scene", "rule", "pairlab", "known"},
              "span": {"src"}, "button": {"opt"}}         # берём по классу
BLOCK_CHILD = re.compile(r"<(p|h[1-4]|li|div|section|ul|ol|button)\b", re.I)
VOID = {"br", "img", "meta", "link", "input", "hr", "source"}

class Walk(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=False)
        self.html = html
        self.starts = [0]
        for line in html.split("\n")[:-1]:
            self.starts.append(self.starts[-1] + len(line) + 1)
        self.stack, self.found, self.section = [], [], "head"

    def off(self):
        ln, col = self.getpos()
        return self.starts[ln - 1] + col

    def handle_starttag(self, tag, attrs):
        raw = self.get_starttag_text()
        start = self.off()
        if tag == "section":
            d = dict(attrs)
            if "act" in (d.get("class") or ""): self.section = d.get("id", "?")
        if tag in VOID or raw.endswith("/>"): return
        self.stack.append((tag, dict(attrs), start, start + len(raw)))

    def handle_startendtag(self, tag, attrs): pass

    def handle_endtag(self, tag):
        end = self.off()
        while self.stack:
            t, attrs, tag_start, inner_start = self.stack.pop()
            if t != tag: continue                      # незакрытый — пропускаем
            cls = set((attrs.get("class") or "").split())
            ok = t in TEXT_TAGS or (t in CLASS_TAGS and cls & CLASS_TAGS[t])
            if not ok: break
            inner = self.html[inner_start:end]
            if BLOCK_CHILD.search(inner): break        # это контейнер
            if not re.sub(r"<[^>]+>|&[a-z]+;|\s", "", inner): break
            self.found.append(dict(tag=t, cls=cls, sec=self.section,
                                   key=attrs.get("data-t"), inner=inner,
                                   tag_start=tag_start, inner_start=inner_start))
            break

def main():
    html = HTML.read_text(encoding="utf-8")
    w = Walk(html); w.feed(html)
    found = sorted(w.found, key=lambda f: f["inner_start"])

    counters = collections.Counter(); edits = []
    used = {f["key"] for f in found if f["key"]}
    for f in found:
        if not f["key"]:
            while True:  # не занимать ключ, который уже стоит на странице
                counters[(f["sec"], f["tag"])] += 1
                key = f"{f['sec']}.{f['tag']}{counters[(f['sec'], f['tag'])]}"
                if key not in used: break
            f["key"] = key; used.add(key)
            ins = f["tag_start"] + 1 + len(f["tag"])
            edits.append((ins, f' data-t="{f["key"]}"'))
    for pos, txt in sorted(edits, reverse=True):
        html = html[:pos] + txt + html[pos:]
    HTML.write_text(html, encoding="utf-8")

    lines = ["<!-- ТЕКСТ САЙТА «Почему вороны блеют? Введение в язык птиц»",
             "",
             "     Правьте только строки МЕЖДУ маркерами === ключ ===.",
             "     Сами маркеры и ключи не трогайте: по ним текст вернётся на страницу.",
             "     Разметку внутри абзаца (<em>…</em>, <b>…</b>, <br>, «мono») можно",
             "     оставлять, двигать, убирать и добавлять.",
             "     Блок можно сделать короче или длиннее, но пустым не оставляйте.",
             "",
             "     Когда закончите:  python3 tools/text_apply.py",
             "-->", ""]
    SEC = {"c0":"0 · Почему вороны блеют? (вступление)","c1":"1 · Два инструмента",
           "c2":"2 · Контакт","c3":"3 · Две тревоги","c4":"4 · Размер в высоте",
           "c5":"5 · Мобинг","c6":"6 · Порядок и счёт","c7":"7 · Ещё несколько фактов",
           "c8":"8 · Те же двенадцать секунд","cast":"Приложение · Пять птиц",
           "head":"Шапка","footer":"Подвал"}
    cur = None
    for f in found:
        if f["sec"] != cur:
            cur = f["sec"]
            lines += ["", "", "="*64, f"#  {SEC.get(cur, cur)}", "="*64, ""]
        kind = f["tag"] + ("." + ".".join(sorted(f["cls"])) if f["cls"] else "")
        lines += [f"=== {f['key']} ===   [{kind}]", f["inner"].strip(), ""]
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"блоков: {len(found)}   новых меток: {len(edits)}")
    print(f"текст → {OUT.relative_to(ROOT)}")

if __name__ == "__main__":
    main()
