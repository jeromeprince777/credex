import type { Snapshot } from "./reports";
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const count = (n: number) => n.toLocaleString("en-US");

const css = `
*{box-sizing:border-box}body{margin:0;color:#192520;background:#f8f8f3 radial-gradient(#384d3c12 .8px,transparent .8px) center top/17px 17px;font:16px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
main{max-width:830px;margin:auto;padding:26px 20px 60px}
header,.row,footer{display:flex;align-items:center;justify-content:space-between;gap:14px}header{margin-bottom:30px;flex-wrap:wrap}a{color:#00694c}header a{font-size:14px;font-weight:650}
.brand{font-size:22px;letter-spacing:-1px;font-weight:800;text-decoration:none;color:#192520}.brand:before{content:'≡';background:#007354;padding:1px 9px 4px;color:white;border-radius:9px;margin-right:8px}
article{background:#fffef9;border-top:8px solid #22332b;box-shadow:0 4px 25px #172f2017;padding:clamp(16px,4vw,40px)}
h1,h2,p{margin:0}h1{font:600 13px monospace;letter-spacing:1px;text-transform:uppercase}h2{font-size:18px;letter-spacing:-.4px}
.hero{background:#def4e6;padding:22px;border-radius:12px;color:#005942;margin:16px 0}.amount{display:block;font-size:clamp(32px,7vw,56px);font-weight:750;letter-spacing:-1.8px;line-height:1.25}.amount small{font-size:15px;letter-spacing:0;font-weight:500}
.row{margin-top:9px}.row b{text-align:right}section,footer{padding-top:22px;margin-top:22px;border-top:1px dashed #a3afa5}
small,p,details{font-size:14px;color:#4b5d54}p{margin-top:9px}.green{color:#006e4f}.bars{display:grid;grid-template-columns:80px 1fr auto;gap:8px 16px;font-size:14px;align-items:center;text-transform:capitalize}.bars b{text-align:right}.track{height:6px;background:#eaeee8;border-radius:6px;overflow:hidden}.track i{display:block;background:#007354;height:100%}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #007354;outline-offset:3px}
summary{display:list-item;cursor:pointer;font-weight:650;color:#00694c;margin-top:12px}details{padding-bottom:4px}button,.button{background:#007354;color:#fff;border:0;padding:12px 18px;font:600 14px system-ui;cursor:pointer;text-decoration:none;border-radius:8px}footer{flex-wrap:wrap}
@media(max-width:510px){main{padding:18px 10px 44px}.hero{padding:16px}.row{gap:6px}.bars{gap:8px}h2{font-size:16px}header{margin-bottom:18px}summary{padding:11px 0;margin-top:2px}header a{display:inline-flex;align-items:center;min-height:44px}.brand{font-size:19px}}
`;

export function publicHtml(report: Snapshot, url: string) {
  const title =
    escape(report.monthly) + " estimated monthly savings | Token Receipt";
  const summary = escape(
    "Compare " +
      report.before +
      " current spend with " +
      report.after +
      " optimised. Estimated annual savings " +
      report.annual +
      ".",
  );
  const link = escape(url);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title}</title><meta name="description" content="${summary}"><link rel="canonical" href="${link}">
 <meta property="og:type" content="website"><meta property="og:url" content="${link}"><meta property="og:title" content="${title}"><meta property="og:description" content="${summary}">
 <meta property="og:image" content="${link}/card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${title}">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${summary}"><meta name="twitter:image" content="${link}/card.png">
 <style>${css}</style></head><body><main><header><a href="/" class="brand">Token Receipt</a><a href="/">Try your own stack →</a></header><article>
 <h1>Shared monthly receipt · USD</h1>
 <div class="hero">Estimated savings<strong class="amount">${escape(report.monthly)} <small>/ month</small></strong><b>${escape(report.annual)} per year</b></div>
 <div class="row">Current monthly spend<b>${escape(report.before)}</b></div>
 <div class="row">Optimised monthly spend<b>${escape(report.after)}</b></div>
 <section class="bars" aria-label="Monthly savings by change">${report.changes.map((c) => `<span>${c.key}</span><div class="track"><i style="width:${c.percent}%"></i></div><b>${escape(c.value)}</b>`).join("")}</section>
 ${report.rows
   .map(
     ({ line: l, ...r }, i) => `<section>
 <div class="row"><h2>${i + 1}. ${escape(l.task)}</h2><b class="green">${escape(r.savings)} saved</b></div>
 <p>${escape(r.model)} · ${count(l.requests)} requests per month · ${escape(l.quality)}</p>
 <div class="row"><span>${r.strategy === "route" ? "Route " + count(r.legs[0].requests) + " to " : r.strategy === "switch" ? "Switch to " : "Keep "}${escape(r.legs[0].model)}</span><b>${escape(r.before)} → ${escape(r.after)}</b></div>
 <p>${escape(r.reason ?? (r.feasible ? "Lowest eligible cost under the selected settings." : "No qualifying plan within budget. Baseline retained."))} ${escape(r.tradeoff)}</p>
 <details><summary>Show the math</summary>
 <p>${l.prefix}% repeated prefix · ${l.batch}% can wait · ${l.easy}% easy traffic</p>
 <p>Baseline · ${count(l.requests)} × (${count(l.input)} × $${r.inputRate} + ${count(l.output)} × $${r.outputRate}) / 1M = ${escape(r.before)}. <a href="${escape(r.pricing)}">Source</a></p>
 ${r.legs
   .map(
     (
       g,
     ) => `<p><b>${escape(g.model)}</b> · ${count(g.requests)} × (${count(l.input)} × $${g.input} + ${count(l.output)} × $${g.output}) / 1M = ${escape(g.standard)}.
 Batch ${count(g.batched)} requests to save ${escape(g.batch)}. ${g.hits ? count(g.prefix) + " prefix tokens × (" + count(g.writes) + " cold at $" + g.write + " + " + count(g.hits) + " reads at $" + g.read + ") / 1M saves " + escape(g.cache) + "." : "No cache saving."} Subtotal ${escape(g.total)}. <a href="${escape(g.pricing)}">Rates</a></p>`,
   )
   .join("")}
 ${r.strategy === "route" && r.routingNote ? "<p>" + escape(r.routingNote) + "</p>" : ""}
 ${r.meterline ? "<p>A hypothetical 20% Meterline discount on this line would save another " + escape(r.meterline) + ".</p>" : ""}
 <p><b>Full-volume comparisons</b></p>
 ${r.alternatives.map((a) => `<p>${escape(a.model)} · ${a.tier} · ${escape(a.price)}. ${escape(a.tradeoff)}</p>`).join("")}
 ${r.alternatives.length < 3 ? "<p>Fewer than three models fit the selected task, context and quality.</p>" : ""}
 </details></section>`,
   )
   .join("")}
 <section><h2>Assumptions</h2><p>${escape(report.assumptions)}</p>
 <p>Enabled changes · ${
   report.changes
     .filter((c) => report.options[c.key])
     .map((c) => c.key)
     .join(", ") || "none"
 }. DeepSeek peak share ${report.options.peak}%.</p>
 <p>Hypothetical Meterline discount of 20% on all remaining charges saves another ${escape(report.meterline)}, leaving ${escape(report.withMeterline)} per month.</p>
 <p>Catalogue ${escape(report.catalogue)} · Rates checked ${report.checked}</p></section>
 <footer><button id="copy" type="button">Copy link</button><a class="button" href="/">Try your own stack</a></footer>
 <p id="status" role="status">Anyone with this link can view this receipt.</p></article></main>
 <script>document.getElementById("copy").onclick=async()=>{const status=document.getElementById("status");const link=document.querySelector("link[rel=canonical]").href;try{await navigator.clipboard.writeText(link);status.textContent="Link copied"}catch{status.textContent=link}}</script></body></html>`;
}
export function missing() {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt unavailable</title><style>${css}</style><main><article><h1>Receipt unavailable</h1><p>Check the link or <a href="/">create a new receipt</a>.</p></article></main></html>`,
    {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}
