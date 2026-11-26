from __future__ import annotations

import html
import re
from pathlib import Path

import markdown
from markdown.extensions.toc import slugify as markdown_slugify


ROOT = Path(__file__).resolve().parent
SOURCE_DIR = ROOT / "source"
TEMPLATE_PATH = ROOT / "template.html"

PAGES = [
    {
        "source": SOURCE_DIR / "PACE_HEALTH_PRIVACY_POLICY.md",
        "output": ROOT / "health-privacy.html",
        "nav": "health",
        "description": "Pace consumer health data policy required by Washington's My Health My Data Act.",
        "canonical_url": "https://usepace.fit/health-privacy",
        "strip_first_comment": True,
    },
    {
        "source": SOURCE_DIR / "PACE_PRIVACY_POLICY.md",
        "output": ROOT / "privacy.html",
        "nav": "privacy",
        "description": "How Pace handles your personal information.",
        "canonical_url": "https://usepace.fit/privacy",
        "strip_first_comment": False,
    },
    {
        "source": SOURCE_DIR / "PACE_TERMS_OF_SERVICE.md",
        "output": ROOT / "terms.html",
        "nav": "terms",
        "description": "The terms governing your use of the Pace app.",
        "canonical_url": "https://usepace.fit/terms",
        "strip_first_comment": False,
    },
    {
        "source": SOURCE_DIR / "PACE_SAFETY.md",
        "output": ROOT / "safety.html",
        "nav": "safety",
        "description": "Crisis and eating disorder helplines, and what the Pace coach is and is not.",
        "canonical_url": "https://usepace.fit/safety",
        "strip_first_comment": False,
    },
]

TABLE_RE = re.compile(r"(<table>.*?</table>)", re.DOTALL)
COMMENT_RE = re.compile(r"\n?<!--.*?-->\n?", re.DOTALL)
H1_RE = re.compile(r"^#\s+(.+?)\s*$", re.MULTILINE)
TAG_RE = re.compile(r"<[^>]+>")
NUMBERED_HEADING_RE = re.compile(r"^(\d+(?:\.\d+)*)\b")

META_P_RE = re.compile(r"(</h1>\s*)<p>(<strong>[^<]+:</strong>.*?)</p>", re.DOTALL)
META_ITEM_RE = re.compile(r"<strong>([^<]+:)</strong>(\s*)(.*?)(?=\s*<strong>[^<]+:</strong>|\s*\Z)", re.DOTALL)
NUM_HEADING_RE = re.compile(r'<(h[2-4]) id="(section-[0-9-]+)">(\d+(?:\.\d+)*\.?)(\s+)(.*?)</\1>', re.DOTALL)
POSTAL_RE = re.compile(r"<p>(<strong>Mail:</strong>\n)")
SIGNOFF_RE = re.compile(r"<hr>\n<p>(<em>[^<]*</em>)</p>\s*\Z")
PHONE_RE = re.compile(r"(?<![\d-])(1-\d{3}-\d{3}-\d{4})(?![\d-])")
HEADING_ID_RE = re.compile(r'<h[2-4] id="([^"]+)"')
WS_RE = re.compile(r"\s+")


INLINE_TAG_RE = re.compile(r"</?(?:span|strong|em|a|code|b|i)\b[^>]*>")


def visible_text(fragment: str) -> str:
    text = TAG_RE.sub(" ", INLINE_TAG_RE.sub("", fragment))
    return WS_RE.sub(" ", html.unescape(text)).strip()


def decorate_meta(rendered: str) -> str:
    def repl(match: re.Match) -> str:
        inner = match.group(2)
        items = META_ITEM_RE.findall(inner)
        if len(items) < 3:
            return match.group(0)
        spans = "\n".join(
            f'<span class="doc-meta-item"><strong>{label}</strong>{gap}<span class="doc-meta-value">{value}</span></span>'
            for label, gap, value in items
        )
        return f'{match.group(1)}<p class="doc-meta">{spans}</p>'
    return META_P_RE.sub(repl, rendered, count=1)


def decorate_headings(rendered: str) -> str:
    def repl(match: re.Match) -> str:
        tag, anchor, number, gap, title = match.groups()
        depth = len(number.rstrip(".").split("."))
        return (
            f'<{tag} id="{anchor}" class="has-num sec-depth-{depth}">'
            f'<span class="sec-num">{number}</span>{gap}<span class="sec-title">{title}</span></{tag}>'
        )
    return NUM_HEADING_RE.sub(repl, rendered)


def decorate_tables(rendered: str) -> str:
    out, pos, last_id = [], 0, None
    for match in re.finditer(r'<h[2-4] id="([^"]+)"|(<table>.*?</table>)', rendered, re.DOTALL):
        if match.group(1):
            last_id = match.group(1)
            continue
        table = match.group(2)
        cols = len(re.findall(r"<th\b", table))
        label = f'aria-labelledby="{last_id}"' if last_id else 'aria-label="Scrollable table"'
        out.append(rendered[pos:match.start()])
        out.append(f'<div class="table-wrapper table-cols-{cols}" tabindex="0" role="region" {label}>\n{table}\n</div>')
        pos = match.end()
    out.append(rendered[pos:])
    return "".join(out)


def decorate_safety(rendered: str) -> str:
    rendered = re.sub(r"(</h1>\n)(<p>.*?</p>\n<p>.*?</p>)", r'\1<div class="safety-resources">\n\2\n</div>', rendered, count=1, flags=re.DOTALL)
    return PHONE_RE.sub(r'<span class="nb">\1</span>', rendered)


DOC_HEAD_RE = re.compile(r'\A\s*(<h1 id="[^"]+">.*?</h1>)(\s*<p class="doc-meta">.*?</p>)?', re.DOTALL)


def decorate_frame(rendered: str) -> str:
    match = DOC_HEAD_RE.match(rendered)
    if not match:
        raise ValueError("Rendered page does not start with an H1.")
    head = match.group(1) + (match.group(2) or "")
    rest = rendered[match.end():].strip("\n")
    return f'<header class="doc-head">\n{head}\n</header>\n<div class="doc-body">\n{rest}\n</div>'


def decorate(rendered: str, nav: str) -> str:
    before = visible_text(rendered)
    out = decorate_meta(rendered)
    out = decorate_headings(out)
    out = decorate_tables(out)
    out = POSTAL_RE.sub(r'<p class="postal">\1', out)
    out = SIGNOFF_RE.sub(r'<hr>\n<p class="doc-signoff">\1</p>\n', out)
    if nav == "safety":
        out = decorate_safety(out)
    out = decorate_frame(out)
    if visible_text(out) != before:
        raise ValueError(f"decorate() changed visible text on the {nav} page")
    return out


def extract_title(source: str) -> str:
    match = H1_RE.search(source)
    if not match:
        raise ValueError("Source markdown does not contain an H1 title.")
    title = match.group(1)
    title = re.sub(r"[*_`]+", "", title)
    return html.unescape(title).strip()


def strip_internal_comment(source: str) -> str:
    return COMMENT_RE.sub("\n", source, count=1).strip() + "\n"


def slugify_heading(value: str, separator: str) -> str:
    text = html.unescape(TAG_RE.sub("", value)).strip()
    match = NUMBERED_HEADING_RE.match(text)
    if match:
        return "section-" + match.group(1).replace(".", separator)
    return markdown_slugify(value, separator)


def render_markdown(source: str) -> str:
    rendered = markdown.markdown(
        source,
        extensions=["extra", "toc", "sane_lists", "smarty"],
        extension_configs={
            "toc": {
                "slugify": slugify_heading,
            }
        },
        output_format="html5",
    )
    return rendered


def apply_template(
    template: str,
    *,
    title: str,
    description: str,
    canonical_url: str,
    nav: str,
    content: str,
) -> str:
    replacements = {
        "{{title}}": html.escape(title, quote=True),
        "{{description}}": html.escape(description, quote=True),
        "{{canonical_url}}": html.escape(canonical_url, quote=True),
        "{{content}}": content,
        "{{page_class}}": "doc-" + nav,
        "{{home_active}}": ' class="active" aria-current="page"' if nav == "home" else "",
        "{{privacy_active}}": ' class="active" aria-current="page"' if nav == "privacy" else "",
        "{{health_active}}": ' class="active" aria-current="page"' if nav == "health" else "",
        "{{terms_active}}": ' class="active" aria-current="page"' if nav == "terms" else "",
    }
    page = template
    for placeholder, value in replacements.items():
        page = page.replace(placeholder, value)
    return page


def main() -> None:
    template = TEMPLATE_PATH.read_text(encoding="utf-8")
    generated = []

    for page in PAGES:
        source_path = page["source"]
        output_path = page["output"]
        source = source_path.read_text(encoding="utf-8")
        render_source = strip_internal_comment(source) if page["strip_first_comment"] else source
        title = extract_title(source)
        body = decorate(render_markdown(render_source), page["nav"])
        output = apply_template(
            template,
            title=title,
            description=page["description"],
            canonical_url=page["canonical_url"],
            nav=page["nav"],
            content=body,
        )
        output_path.write_text(output, encoding="utf-8")
        generated.append((source_path, output_path, source, output))

    print("Generated policy HTML:")
    for source_path, output_path, source, output in generated:
        size = output_path.stat().st_size
        print(
            f"- {source_path.relative_to(ROOT)} -> {output_path.name}: "
            f"{size:,} bytes, {len(source):,} source chars, {len(output):,} output chars"
        )


if __name__ == "__main__":
    main()
