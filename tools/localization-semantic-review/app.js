(() => {
  "use strict";
  function parseCSV(input) {
    const s = input.replace(/^\uFEFF/, "");
    const rows = []; let row = [], field = "", quoted = false, after = false;
    function endField() { row.push(field); field = ""; after = false; }
    function endRow() { endField(); if (row.some(v => v.trim())) rows.push(row); row = []; }
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (quoted) {
        if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') { quoted = false; after = true; }
        else field += c;
      } else if (c === '"' && !field && !after) quoted = true;
      else if (c === ",") endField();
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && s[i + 1] === "\n") i++;
        endRow();
      } else if (after || c === '"') throw Error("Invalid CSV quoting.");
      else field += c;
    }
    if (quoted) throw Error("Unclosed CSV quote.");
    if (field || row.length || after) endRow();
    if (!rows.length) throw Error("Add a header and at least one row.");
    const header = rows.shift().map(v => v.trim().toLowerCase());
    if (new Set(header).size !== header.length) throw Error("Duplicate column name.");
    const source = header.indexOf("source"), target = header.indexOf("target"), key = header.indexOf("key");
    if (source < 0 || target < 0) throw Error("The header must contain source and target.");
    if (rows.length < 1 || rows.length > 8) throw Error("Use 1–8 rows.");
    return rows.map((r, i) => {
      if (r.length !== header.length) throw Error("Column count differs on row " + (i + 1) + ".");
      const a = r[source].trim(), b = r[target].trim();
      if (!a || !b || [...a].length > 300 || [...b].length > 300)
        throw Error("Source and target must each contain 1–300 characters on row " + (i + 1) + ".");
      return {key: key < 0 ? String(i + 1) : r[key], source: a, target: b};
    });
  }
  if (typeof module !== "undefined" && module.exports) module.exports = {parseCSV};
  if (typeof document === "undefined") return;
  const $ = id => document.getElementById(id);
  const example = 'key,source,target\nmenu.play,Start a new game.,开始新游戏。\n' +
    'quest.reward,You earned 20 coins.,大门将在黎明时打开。\n' +
    'gate.open,The gate opens at dawn.,你获得了 20 枚金币。\n' +
    'hud.health,Health: {value},生命值：{value}';
  const labels = {
    placeholder_difference: "Placeholder names or counts differ.",
    number_difference: "Numeric values or formatting differ. Check locale conventions.",
    possible_row_mixup: "Another target row is semantically closer in this sample. Check for a swapped translation."
  };
  function resetResults() { $("results").hidden = true; $("findings").replaceChildren(); }
  function restore() { $("csv").value = example; $("file").value = ""; $("status").textContent = ""; resetResults(); }
  function add(parent, tag, value, cls) {
    const el = document.createElement(tag); el.textContent = value;
    if (cls) el.className = cls;
    parent.appendChild(el); return el;
  }
  $("example").addEventListener("click", restore);
  $("clear").addEventListener("click", () => {
    $("csv").value = ""; $("file").value = ""; $("status").textContent = ""; resetResults();
  });
  $("file").addEventListener("change", async () => {
    const file = $("file").files[0]; if (!file) return;
    if (file.size > 16384) { $("status").textContent = "File must be at most 16 KB."; return; }
    try { $("csv").value = await file.text(); $("status").textContent = "File opened locally. Review it before analyzing."; resetResults(); }
    catch { $("status").textContent = "Could not read the file."; }
  });
  $("analyze").addEventListener("click", async () => {
    resetResults();
    let rows;
    try {
      rows = parseCSV($("csv").value);
      const body = JSON.stringify({pairs: rows.map(({source, target}) => ({source, target}))});
      if (new TextEncoder().encode(body).length > 8192) throw Error("Sample is too large.");
      $("analyze").disabled = true;
      $("status").textContent = "Analyzing on the site server. This may take up to two minutes…";
      const response = await fetch("./api/analyze", {
        method: "POST", headers: {"Content-Type": "application/json"}, body,
        signal: AbortSignal.timeout(125000), credentials: "omit", cache: "no-store"
      });
      if (response.status === 429) throw Error("The review service is busy. Please try again later.");
      if (!response.ok) throw Error("The review service is unavailable. Please try again later.");
      const data = await response.json();
      if (!Array.isArray(data.results) || data.results.length !== rows.length) throw Error("Unexpected response.");
      data.results.forEach((result, i) => {
        const article = document.createElement("article");
        add(article, "h3", "Row " + (i + 1) + " · " + rows[i].key);
        add(article, "p", rows[i].source + " → " + rows[i].target);
        if (!result.reasons.length) add(article, "p", "No issue detected by these checks. Human review may still find errors.");
        for (const reason of result.reasons) {
          let message = labels[reason] || "Review this row.";
          if (reason === "possible_row_mixup" && Number.isInteger(result.possible_target_row) && rows[result.possible_target_row])
            message += " Compare with row " + (result.possible_target_row + 1) + ".";
          add(article, "p", message, "flag");
        }
        $("findings").appendChild(article);
      });
      $("results").hidden = false;
      $("status").textContent = "Review complete for " + rows.length + " rows.";
    } catch (error) {
      $("status").textContent = error.name === "TimeoutError" ? "The review timed out. Try a smaller sample." : error.message;
    } finally { $("analyze").disabled = false; }
  });
  restore();
})();
