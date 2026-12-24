import functools, os, threading, tempfile
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def compare(page, inspect):
    from playwright.sync_api import expect

    l = page.locator
    expect(l("#choices .fraction")).to_have_text(["$53.09", "$71.44"])
    l("#choices button").first.press("Enter")
    link = "#year=2022-2023&category=Internet&from=2021-2022"
    assert page.url.endswith(link)
    expect(l("#answer")).to_contain_text("Correct")
    expect(l("#change")).to_contain_text("−$15,975,007.71")
    expect(l("#reverseCount")).to_contain_text("32 pairs")
    inspect()
    for round_no in range(2, 6):
        l("#next").click()
        expect(l("#round")).to_contain_text(f"{round_no} of 5")
        l("#skip").click()
    expect(l("#answer")).to_contain_text("1 / 5 final")
    l("#next").click()
    expect(l("#round")).to_contain_text("1 of 5")
    page.goto(page.url.split("#")[0] + link)
    expect(l("#bills .fraction")).to_have_text(["$53.09", "$71.44"])
    l("#flip").press("Enter")
    expect(l("#change")).to_contain_text("+$15,975,007.71")
    assert l("#fromYear").input_value() == "2022-2023"
    l("#evidence button").first.click()
    expect(l("#count")).to_contain_text("263 rows")
    l("#forward").click()
    expect(l("#pg")).to_contain_text("2 / ")
    l("#back").click()
    l("#auditScope").select_option("all")
    expect(l("#count")).to_contain_text("356 rows")
    with page.expect_download() as download:
        l("#export").click()
    csv = download.value.path().read_text()
    assert len(csv.splitlines()) == 357 and '"-0.13"' in csv
    l("#compareDepartment").select_option("Health Canada")
    expect(l("#comparison")).to_contain_text("$26,985,209.23")
    l("#mediaTypes button").first.click()
    assert l("#auditScope").input_value() not in ("medium", "all")
    l("#compareDepartment").select_option("Canadian Heritage")
    expect(l("#meaning")).to_contain_text("No matching rows")
    l("#bills button").first.click()
    assert l("#export").is_disabled()
    inspect()
    l("#reset").click()
    l("#reverse").click()
    assert page.url != page.url.split("#")[0] + link
    expect(l("#meaning")).to_contain_text("faster")
    l("#fromYear").select_option(
        "2018-2019" if l("#toYear").input_value() != "2018-2019" else "2019-2020"
    )
    l("#moreFilters summary").click()
    l("#compareLanguage").select_option("French")
    assert "language=French" in page.url
    page.reload()
    expect(l("#compareLanguage")).to_have_value("French")
    l("#reset").click()
    inspect()
    page.goto(page.url.split("#")[0] + "#year=2023-2024&category=Internet")
    expect(l("#total")).to_contain_text("$60,746,596.05")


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
            compare(page, inspect)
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
