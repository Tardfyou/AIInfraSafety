"""Render local day and night WebP stills using the site's own terrain renderer."""

import argparse
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

STATIC = Path(__file__).resolve().parents[1] / "radar" / "static"
PLACES = ("fuji", "valley", "sound")


def local_asset(route):
    """Provide only the local renderer scripts and meshes, without starting a server."""
    url = urlsplit(route.request.url)
    if url.netloc != "127.0.0.1":
        route.abort()
        return
    if url.path == "/":
        route.fulfill(
            content_type="text/html",
            body='<body style="margin:0"><canvas style="display:block"></canvas></body>',
        )
        return
    files = {
        "/assets/" + s: s
        for s in ("motion.js", "terrain.js", *(f"scenery/{key}.mesh" for key in PLACES))
    }
    if url.path not in files:
        route.abort()
        return
    kind = (
        "application/javascript" if url.path.endswith(".js") else "application/octet-stream"
    )
    route.fulfill(path=STATIC / files[url.path], content_type=kind)


def bake(out, ffmpeg):
    out.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as temp, sync_playwright() as p:
        png = Path(temp) / "frame.png"
        browser = p.chromium.launch()
        try:
            page = browser.new_page(
                viewport={"width": 2096, "height": 1272}, device_scale_factor=1
            )
            page.route("**/*", local_asset)
            page.goto("http://127.0.0.1/")
            page.evaluate("""async()=>{
               const {landscapeRenderer,fetchSite}=await import('/assets/terrain.js');
               const scene=landscapeRenderer(document.querySelector('canvas'));
               window.site=async id=>{
                  scene.setSite(await fetchSite(id,new AbortController().signal));
                  scene.resize(2080,1220);
               };
               window.draw=night=>scene.draw(0,{yaw:0,x:0,pitch:0,zoom:1},night);
            }""")
            for key in PLACES:
                page.evaluate("k=>site(k)", key)
                for night in (False, True):
                    page.evaluate("n=>draw(n)", night)
                    page.locator("canvas").screenshot(path=png)
                    dest = out / (key + ("-night" if night else "") + ".webp")
                    subprocess.run(
                        [
                            ffmpeg,
                            "-v",
                            "error",
                            "-y",
                            "-i",
                            str(png),
                            "-c:v",
                            "libwebp",
                            "-compression_level",
                            "6",
                            "-quality",
                            "87",
                            str(dest),
                        ],
                        check=True,
                    )
                    print(dest.name, dest.stat().st_size, "bytes")
        finally:
            browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--output", type=Path, default=STATIC / "scenery")
    args = parser.parse_args()
    bake(args.output, args.ffmpeg)
