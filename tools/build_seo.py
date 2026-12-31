#!/usr/bin/env python3
"""把 content/*.json 的文字預先寫進 HTML（給搜尋引擎看），並產生 sitemap.xml、robots.txt。

用法（在專案根目錄）：  python3 tools/build_seo.py
改完 content/ 的 JSON 之後執行一次再 commit 即可。可重複執行，不會越寫越多。
網頁上的 JS 仍會照舊重新畫一次內容，所以這支腳本不影響畫面。
"""
import json
import re
import sys
from datetime import date
from html import escape as esc
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# 之後如果買了自己的網域，只要改這一行
BASE = "https://vina790218-del.github.io/music-portfolio/"


def load(name):
    return json.loads((ROOT / "content" / name).read_text(encoding="utf-8"))


def q(s):
    return esc(str(s), quote=True)


def safe_media(u):
    return bool(u) and re.match(r"^(https?://|media/)", u)


profile = load("profile.json")
awards = load("awards.json")
resume = load("resume.json")
locations = load("locations.json")
pricing = load("pricing.json")


# ---------- 各區塊的靜態 HTML（結構、class 與 js/main.js 一致） ----------
def about_html():
    paras = profile.get("about") or []
    if not paras:
        return ""
    box = []
    if profile.get("studioName"):
        box.append('<p class="studio-name">%s</p>' % q(profile["studioName"]))
        if profile.get("studioNameEn"):
            box.append('<p class="studio-name-en">%s</p>' % q(profile["studioNameEn"]))
    box += ["<p>%s</p>" % q(p) for p in paras]
    if profile.get("spotifyUrl"):
        box.append('<a class="button ghost" href="%s" target="_blank" rel="noopener">作品連結（Spotify）</a>' % q(profile["spotifyUrl"]))
    fig = ""
    if safe_media(profile.get("portrait")):
        fig = '<figure class="portrait"><img src="%s" alt="%s" loading="lazy"></figure>' % (
            q(profile["portrait"]), q(profile.get("portraitAlt") or profile["name"]))
    return '<div class="about-grid">%s<div class="about-text">%s</div></div>' % (fig, "".join(box))


def awards_html():
    if not awards:
        return ""
    photo = None
    lis = []
    for a in awards:
        if not photo and safe_media(a.get("photo")):
            photo = a
        detail = "　".join(x for x in [
            a.get("award"), a.get("category"),
            "《%s》" % a["work"] if a.get("work") else "", a.get("result")] if x)
        lis.append('<li><span class="award-year">%s</span><span>%s</span></li>' % (q(a.get("year") or "—"), q(detail)))
    ul = '<ul class="award-list">%s</ul>' % "".join(lis)
    if photo:
        return '<div class="award-grid"><figure class="award-photo"><img src="%s" alt="%s" loading="lazy"></figure>%s</div>' % (
            q(photo["photo"]), q(photo.get("photoAlt") or photo["award"]), ul)
    return ul


def resume_html():
    out = []
    for g in resume.get("groups", []):
        lis = "".join("<li>%s</li>" % q(t) for t in g.get("items", []))
        out.append('<div class="resume-group"><h3>%s</h3><ul class="resume-list">%s</ul></div>' % (q(g["title"]), lis))
    return "".join(out)


def locations_html():
    cards = []
    for l in locations:
        c = ["<h3>%s</h3>" % q(l["name"])]
        if l.get("address"):
            url = l.get("mapUrl") or "https://www.google.com/maps/search/?api=1&query=" + re.sub(
                r"[^\w]", lambda m: "%%%02X" % ord(m.group()) if ord(m.group()) < 128 else m.group(), l["address"])
            c.append('<p class="loc-addr">%s</p>' % q(l["address"]))
            c.append('<p class="work-links"><a href="%s" target="_blank" rel="noopener">在 Google 地圖開啟</a></p>' % q(url))
        if l.get("subjects"):
            c.append('<p class="note">教學項目：%s</p>' % q("、".join(l["subjects"])))
        if l.get("hours"):
            c.append('<p class="note">上課時間：%s</p>' % q(l["hours"]))
        cards.append('<article class="loc">%s</article>' % "".join(c))
    return '<div class="loc-grid">%s</div>' % "".join(cards) if cards else ""


def flow_html():
    lis = []
    for s in pricing.get("steps", []):
        li = "<strong>%s</strong>" % q(s["title"])
        if s.get("description"):
            li += "<span>%s</span>" % q(s["description"])
        lis.append("<li>%s</li>" % li)
    return '<ol class="steps">%s</ol>' % "".join(lis) if lis else ""


def hero_photo_html():
    if safe_media(profile.get("heroPhoto")):
        return '<img src="%s" alt="%s">' % (q(profile["heroPhoto"]), q(profile.get("heroPhotoAlt") or profile["name"]))
    return ""


# ---------- 寫入工具 ----------
def set_slot(html, elem_id, inner):
    """替換 id 元素的內容；用 <!--seo-->...<!--/seo--> 標記，第一次執行時自動加上。"""
    mark = "<!--seo-->%s<!--/seo-->" % inner
    pat_marked = re.compile(r'(\bid="%s"[^>]*>)<!--seo-->.*?<!--/seo-->' % re.escape(elem_id), re.S)
    if pat_marked.search(html):
        return pat_marked.sub(lambda m: m.group(1) + mark, html, count=1)
    pat_empty = re.compile(r'(\bid="%s"[^>]*>)(</(?:div|h1|p|a|figure)>)' % re.escape(elem_id))
    if not pat_empty.search(html):
        print("  ! 找不到空的 #%s，略過" % elem_id)
        return html
    return pat_empty.sub(lambda m: m.group(1) + mark + m.group(2), html, count=1)


def set_head(html, block):
    mark = "<!--seo-head-->\n%s\n  <!--/seo-head-->" % block
    pat = re.compile(r"<!--seo-head-->.*?<!--/seo-head-->", re.S)
    if pat.search(html):
        return pat.sub(lambda m: mark, html, count=1)
    return html.replace("</head>", "  " + mark + "\n</head>", 1)


def head_block(page, title, desc, image=None, jsonld=None, noindex=False):
    if noindex:
        return '  <meta name="robots" content="noindex,nofollow">'
    url = BASE + page
    img = BASE + image if image else None
    lines = [
        '  <link rel="canonical" href="%s">' % q(url),
        '  <meta property="og:type" content="website">',
        '  <meta property="og:locale" content="zh_TW">',
        '  <meta property="og:site_name" content="%s">' % q(profile.get("studioName", "")),
        '  <meta property="og:title" content="%s">' % q(title),
        '  <meta property="og:description" content="%s">' % q(desc),
        '  <meta property="og:url" content="%s">' % q(url),
    ]
    if img:
        lines += ['  <meta property="og:image" content="%s">' % q(img),
                  '  <meta name="twitter:card" content="summary_large_image">']
    else:
        lines += ['  <meta name="twitter:card" content="summary">']
    if jsonld:
        lines.append('  <script type="application/ld+json">%s</script>'
                     % json.dumps(jsonld, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"))
    return "\n".join(lines)


def person_jsonld():
    same = [profile.get(k) for k in ("facebookUrl", "instagramUrl", "youtubeChannelUrl", "spotifyUrl")]
    same = [s for s in same if s]
    studio = {
        "@type": "Organization", "@id": BASE + "#studio",
        "name": profile.get("studioName"), "alternateName": profile.get("studioNameEn"),
        "url": BASE, "founder": {"@id": BASE + "#person"},
    }
    person = {
        "@type": "Person", "@id": BASE + "#person",
        "name": profile["name"], "url": BASE,
        "jobTitle": ["音樂製作人", "編曲人", "吉他手"],
        "description": profile.get("tagline"),
        "image": BASE + profile["portrait"] if profile.get("portrait") else None,
        "alumniOf": {"@type": "CollegeOrUniversity", "name": "靜宜大學"},
        "worksFor": {"@id": BASE + "#studio"},
        "knowsAbout": ["音樂製作", "編曲", "吉他教學", "電影電視配樂", "客製歌曲"],
        "sameAs": same,
    }
    person = {k: v for k, v in person.items() if v}
    studio = {k: v for k, v in studio.items() if v}
    return {"@context": "https://schema.org", "@graph": [person, studio]}


def get_meta(html, name):
    m = re.search(r'<meta name="%s" content="([^"]*)"' % name, html)
    return m.group(1) if m else ""


def get_title(html):
    return re.search(r"<title>(.*?)</title>", html, re.S).group(1)


def process(page, slots, image=None, jsonld=None, noindex=False, unhide=()):
    path = ROOT / page
    html = path.read_text(encoding="utf-8")
    for elem_id, inner in slots:
        html = set_slot(html, elem_id, inner)
    for elem_id in unhide:  # 有內容的區塊，靜態就顯示
        html = re.sub(r'(id="%s"[^>]*?)\s+hidden' % elem_id, r"\1", html, count=1)
    html = set_head(html, head_block(page if page != "index.html" else "", get_title(html),
                                     get_meta(html, "description"), image, jsonld, noindex))
    path.write_text(html, encoding="utf-8")
    print("✓ %s" % page)


def main():
    process("index.html", [
        ("hero-role", q(profile.get("role", ""))),
        ("hero-name", q(profile["name"])),
        ("hero-tagline", q(profile.get("tagline", ""))),
        ("hero-teaching", q(profile.get("teachingNote", ""))),
        ("hero-photo", hero_photo_html()),
        ("about-body", about_html()),
        ("awards-body", awards_html()),
        ("resume-body", resume_html()),
        ("locations-body", locations_html()),
        ("footer-text", q(profile.get("footer", ""))),
    ], image=profile.get("heroPhoto"), jsonld=person_jsonld(), unhide=("hero-teaching", "hero-photo"))

    process("awards.html", [
        ("awards-body", awards_html()),
        ("resume-body", resume_html()),
        ("footer-text", q(profile.get("footer", ""))),
    ], image=profile.get("heroPhoto"))

    process("pricing.html", [
        ("pricing-intro", q(pricing.get("intro", ""))),
        ("flow-body", flow_html()),
        ("footer-text", q(profile.get("footer", ""))),
    ], image=profile.get("heroPhoto"))

    # 需求表單與客人專屬試聽頁不該被搜尋到
    for page in ("start.html", "listen.html"):
        process(page, [], noindex=True)

    today = date.today().isoformat()
    urls = ["", "awards.html", "pricing.html"]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        sm.append("  <url><loc>%s</loc><lastmod>%s</lastmod></url>" % (BASE + u, today))
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text("User-agent: *\nAllow: /\n\nSitemap: %ssitemap.xml\n" % BASE, encoding="utf-8")
    print("✓ sitemap.xml, robots.txt")


if __name__ == "__main__":
    sys.exit(main())
