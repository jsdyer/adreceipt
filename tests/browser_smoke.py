import functools, os, threading, tempfile
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def activity(page):
    click = page.click
    text = page.inner_text
    click("#reveal")
    assert "60,746,596.05" in text("#total")
    assert "64.49" in text("#lines")
    assert "8,553,474.73" in text("#types")
    page.locator("#allocation input").first.press("End")
    click("#play")
    assert "Move" in text("#score")
    page.select_option("#department", index=1)
    click("#lines button:last-child")
    click("#clear")
    click("#history button:nth-child(2)")


def check():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT / "dist"))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    output = ROOT / "browser-checks"
    output.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.getenv("CHROMIUM_PATH") or None, args=["--no-sandbox"]
        )
        for w in [360, 1280, 320]:
            page = browser.new_page(
                viewport={"width": w, "height": 900}, reduced_motion="reduce"
            )
            page.set_default_timeout(7000)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.route(
                "**/assets/*.js",
                lambda route: route.fulfill(content_type="text/javascript", body=""),
            )
            page.goto("http://127.0.0.1:%s/" % server.server_port)
            page.wait_for_selector("#workspace", state="visible")

            def inspect():
                assert not errors, errors
                measured = page.evaluate("document.documentElement.scrollWidth")
                assert measured <= w + 1, (
                    measured,
                    w,
                    page.evaluate(
                        '[...document.querySelectorAll("*")].filter(x=>x.getBoundingClientRect().right>innerWidth+2).map(n=>n.tagName+"#"+n.id).slice(0,10)'
                    ),
                )

            inspect()
            page.screenshot(path=output / (str(w) + ".png"), full_page=True)
            activity(page)
            inspect()
            original = page.url
            page.reload()
            page.wait_for_selector("#workspace")
            assert page.url == original, (original, page.url)
            page.locator("#source-link").click()
            assert page.url == original
            inspect()
            # A new selection in the same tab must replace the displayed comparison.
            import json

            preset = json.loads((ROOT / "scripts/edition.json").read_text())["presets"][
                1
            ][1]
            if original.split("#")[-1] != preset:
                with page.expect_request("**/series.json"):
                    page.evaluate("(p) => { location.hash = p }", preset)
                page.wait_for_selector("#workspace")
                assert not errors
            page.close()
        browser.close()
    server.shutdown()
    print("Browser checks passed")


if __name__ == "__main__":
    check()
