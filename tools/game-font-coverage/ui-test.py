"""Exercise the local page with real browser engines. No external requests."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(page, base, width):
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/")
                       else (external.append(route.request.url), route.abort())[-1])
    assert page.goto(base + "/", wait_until="networkidle").status == 200
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("#sample").click()
    page.locator("#results").wait_for(state="visible")
    assert int(page.locator("#missing").inner_text().replace(",", "")) > 0
    assert int(page.locator("#fallback").inner_text().replace(",", "")) > 0
    page.locator("#filter").select_option("missing")
    assert page.locator("#rows tr").count() > 0
    page.locator("#search").fill("U+")
    assert page.locator("#rows tr").count() > 0
    page.locator("#language").click()
    assert page.locator("h1").inner_text() == "游戏字体覆盖检查器"
    with page.expect_download() as event:
        page.locator("#export").click()
    with TemporaryDirectory() as directory:
        target = Path(directory) / "report.csv"
        event.value.save_as(target)
        report = target.read_text(encoding="utf-8-sig")
        assert "codepoint" in report and "Missing" in report and "U+1F680" in report
    page.locator("#clear").click()
    assert page.locator("#results").is_hidden()
    page.locator("#font0").set_input_files(ROOT / "ExampleLatin.ttf")
    page.locator("#font1").set_input_files(ROOT / "ExampleFallback.ttf")
    page.locator('input[value="text"]').check()
    page.locator("#plain-text").fill("AéΩ🚀")
    page.locator("#run").click()
    page.locator("#results").wait_for(state="visible")
    assert page.locator("#missing").inner_text() == "1"
    assert page.locator("#fallback").inner_text() == "2"
    page.locator("#clear").click()
    page.locator("#run").click()
    assert page.locator("#status").inner_text()
    assert not errors, errors
    assert not external, external
    return {"width": width, "sample": True, "localFiles": True, "export": True,
            "bilingual": True, "externalRequests": len(external)}


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:" + str(server.server_port)
    results = []
    try:
        with sync_playwright() as p:
            for engine in ("chromium", "webkit"):
                browser = getattr(p, engine).launch(headless=True)
                for width in (375, 1280):
                    context = browser.new_context(viewport={"width": width, "height": 900})
                    results.append({"browser": engine, **exercise(context.new_page(), base, width)})
                    context.close()
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print(json.dumps(results, ensure_ascii=False))
