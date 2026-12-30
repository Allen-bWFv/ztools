import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const start = html.indexOf("const MAX_SAFE_BIGINT");
const end = html.indexOf("const fields = {", start);
assert.ok(start >= 0 && end > start);
const api = runInNewContext(html.slice(start, end) + "\n({calculateEstimate, calculateTargetPriceCents})");
const rates = { sharePercent: 10, processorPercent: 2.9, fixedFeeCents: 30 };

test("separately rounded fees and totals", () => {
  const result = api.calculateEstimate({ ...rates, priceCents: 2000, sales: 3 });
  assert.equal(result.shareCents, 200);
  assert.equal(result.processorCents, 58);
  assert.equal(result.netPerSaleCents, 1712);
  assert.equal(result.totalNetCents, 5136);
});

test("target solver returns the first qualifying cent", () => {
  for (let target = 1; target <= 500; target += 7) {
    const result = api.calculateTargetPriceCents({ ...rates, targetNetCents: target });
    assert.ok(!result.error, result.error);
    for (let price = 0; price < result.priceCents; price++) {
      assert.ok(api.calculateEstimate({ ...rates, priceCents: price, sales: 1 }).netPerSaleCents < target);
    }
    assert.ok(api.calculateEstimate({ ...rates, priceCents: result.priceCents, sales: 1 }).netPerSaleCents >= target);
  }
});

test("invalid margins are reported", () => {
  assert.ok(api.calculateTargetPriceCents({ sharePercent: 80, processorPercent: 20,
    fixedFeeCents: 30, targetNetCents: 100 }).error);
});
