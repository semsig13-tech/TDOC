#!/usr/bin/env python3
"""
Проверка: все ссылки, которые бот может выдать, реально существуют на опубликованном портале.

  python rag/check_urls.py                 # сверка страниц с sitemap.xml портала
  python rag/check_urls.py --images        # + проверка каждой картинки (HEAD-запросы)

Запускайте ПОСЛЕ сборки корпуса (rag/out/manifest.json) и после публикации сайта.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, unquote


def fetch(url: str, method: str = "GET", range_get: bool = False) -> tuple[int, bytes]:
    headers = {"User-Agent": "tdoc-rag-check"}
    if range_get:
        headers["Range"] = "bytes=0-0"
    req = urllib.request.Request(quote(url, safe=":/%#?&=()+,;@!$*'~"), method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            if range_get:
                return r.status, r.read(1)
            return r.status, r.read() if method == "GET" else b""
    except urllib.error.HTTPError as e:
        return e.code, b""
    except Exception:  # noqa: BLE001
        return 0, b""


def check_image(url: str) -> tuple[str, int]:
    # Некоторые CDN/хостинги некорректно обрабатывают HEAD для статических файлов.
    # Если HEAD не дал 200, проверяем доступность реальным GET с Range, не скачивая весь файл.
    head_code, _ = fetch(url, "HEAD")
    if head_code == 200:
        return url, head_code
    get_code, _ = fetch(url, "GET", range_get=True)
    return url, get_code


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="rag/out")
    ap.add_argument("--images", action="store_true")
    a = ap.parse_args()

    manifest = json.loads((Path(a.out) / "manifest.json").read_text(encoding="utf-8"))
    base = manifest["base_url"]
    preview = (Path(a.out) / "preview.md").read_text(encoding="utf-8")

    urls = set(re.findall(r"^URL: (\S+)$", preview, flags=re.M))
    pages = {unquote(u.split("#")[0]) for u in urls}
    imgs = {unquote(u) for u in re.findall(r"^Ссылка на изображение: (\S+)$", preview, flags=re.M)}

    code, xml = fetch(base + "/sitemap.xml")
    if code != 200:
        print(f"Не удалось получить {base}/sitemap.xml (HTTP {code})")
        return 2
    site = {unquote(u).rstrip("/") for u in re.findall(r"<loc>([^<]+)</loc>", xml.decode("utf-8", "replace"))}
    missing = sorted(p for p in pages if p.rstrip("/") not in site and p.rstrip("/") != base)
    print(f"Страниц в ссылках бота: {len(pages)}; в sitemap портала: {len(site)}; не найдено: {len(missing)}")
    for m in missing:
        print("  ✗", m)

    bad_img: list[str] = []
    if a.images:
        with ThreadPoolExecutor(8) as ex:
            results = list(ex.map(check_image, sorted(imgs)))
        bad_img = [(u, c) for u, c in results if c not in (200, 206)]
        print(f"Картинок: {len(imgs)}; недоступно: {len(bad_img)}")
        for u, code in bad_img[:30]:
            print(f"  ✗ HTTP {code}: {u}")
    return 1 if missing or bad_img else 0


if __name__ == "__main__":
    sys.exit(main())
