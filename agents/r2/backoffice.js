/* R2 by Clare · back office (R2BackOffice.html) — six team tools that read only the public unit data in data.js:
   FB post, unit health check, price-drop notice, compare, content ideas, CSV export.
   No customer data here: the tools that need customers and deals wait for the team login.
   Lucky numbers (central rule): ideas come 7 at a time, compare takes up to 3 units, quick picks are 3 or 7. */
(function(){
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const SITE = "https://thbho.com/";
const live = UNITS.filter(u => u.status === "AVAILABLE");
const byCode = Object.fromEntries(live.map(u => [u.unit, u]));
const sell = u => u.promoPrice || u.price;
const cut = u => u.promoPrice ? u.price - u.promoPrice : 0;
const pct = u => u.promoPrice ? Math.round((1 - u.promoPrice / u.price) * 100) : 0;
const baht = n => "฿" + Math.round(n).toLocaleString("en-US");
const sqm = n => (+n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const photos = u => ((UNIT_MEDIA[u.unit] || {}).photos || []);
const story = (u, lg) => { const s = UNIT_STORIES[u.unit]; return s ? (s[lg] || s.en || s.th) : null; };
const L = {
  th: { type: { "Studio":"สตูดิโอ", "1 BED":"1 ห้องนอน", "Commercial":"พื้นที่ร้านค้า" },
        view: { "Sea View":"วิวทะเล", "City View":"วิวเมือง", "Front of Road":"ติดถนนหน้าโครงการ" },
        furn: { "Fully Furnished":"ตกแต่งครบ พร้อมอยู่", "Furniture Pack":"พร้อมแพ็กเฟอร์นิเจอร์", "Include":"รวมเฟอร์นิเจอร์", "Exclude":"ห้องเปล่า" },
        floor: "ชั้น", sqm: "ตร.ม." },
  en: { type: { "Studio":"Studio", "1 BED":"1 Bedroom", "Commercial":"Commercial space" },
        view: { "Sea View":"Sea view", "City View":"City view", "Front of Road":"Road frontage" },
        furn: { "Fully Furnished":"Fully furnished", "Furniture Pack":"Furniture package", "Include":"Furniture included", "Exclude":"Unfurnished" },
        floor: "Floor", sqm: "sqm" }
};
const spec = (u, lg) => `${L[lg].type[u.type]} · ${sqm(u.sqm)} ${L[lg].sqm} · ${L[lg].floor} ${u.floor} · ${L[lg].view[u.view]}`;
let PAGES = new Set();
const unitUrl = u => PAGES.has(u.unit) ? `${SITE}Riviera2Resale-${u.unit}.html` : `${SITE}Riviera2Resale.html#unit-${u.unit}`;
const label = u => `${u.unit} · ${L.th.type[u.type]} ${sqm(u.sqm)} ตร.ม. · ${baht(sell(u))}${u.promoPrice ? " (โปร)" : ""}`;
const sorted = live.slice().sort((a, b) => a.unit.localeCompare(b.unit, "en", { numeric: true }));
const fillUnits = (sel, blank) => { sel.innerHTML = (blank ? `<option value="">${blank}</option>` : "") + sorted.map(u => `<option value="${u.unit}">${label(u)}</option>`).join(""); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));

/* ---- who is posting (shared with the quotation dialog on the R2 site) ---- */
const me = (() => { try { return JSON.parse(localStorage.getItem("r2.quoteBy")) || {}; } catch (e) { return {}; } })();
$("#meName").value = me.name || ""; $("#meTel").value = me.tel || "";
if (!me.name && !me.tel) document.querySelector("details.me").open = true;   // first visit: ask once
const saveMe = () => { me.name = $("#meName").value.trim(); me.tel = $("#meTel").value.trim();
  try { localStorage.setItem("r2.quoteBy", JSON.stringify(me)); } catch (e) {} renderPost(); renderDrop(); renderCmp(); };
$("#meName").addEventListener("input", saveMe); $("#meTel").addEventListener("input", saveMe);
const meLine = lg => (me.name || me.tel) ? `${lg === "th" ? "สอบถามและนัดชมห้อง" : "Enquiries and viewings"}: ${[me.name, me.tel].filter(Boolean).join(" · ")}` : "";

/* ---- toast + copy ---- */
let toastT; const toast = m => { const el = $("#toast"); el.textContent = m; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2200); };
async function copy(text){
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  toast("คัดลอกแล้ว");
}
document.addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (b) copy($("#" + b.dataset.copy).value); });

/* ---- tabs ---- */
function show(tab){
  $$("#tabs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  $$(".tool").forEach(s => s.hidden = s.id !== "t-" + tab);
  try { history.replaceState(null, "", "#" + tab); } catch (e) {}
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab); });

/* ---- 1 · FB post ---- */
const TAGS = { th: "#TheRivieraJomtien #คอนโดพัทยา #จอมเทียน #ClarePattayaProperty", en: "#TheRivieraJomtien #PattayaCondo #Jomtien #ClarePattayaProperty" };
function priceLine(u, lg){
  if (!u.promoPrice) return (lg === "th" ? "ราคา " : "Price ") + baht(u.price);
  return lg === "th" ? `ราคาโปร ${baht(u.promoPrice)} (จาก ${baht(u.price)} · ลด ${baht(cut(u))})`
                     : `Promotion ${baht(u.promoPrice)} (from ${baht(u.price)} · save ${baht(cut(u))})`;
}
function buildPost(u, style, lg, o){
  const st = story(u, lg), th = lg === "th", out = [];
  const ready = th ? "พร้อมโอน พร้อมเข้าอยู่" : "ready to transfer and move in";
  if (style === "short"){
    out.push(`${PROJECT_NAME} · ${u.unit}`, spec(u, lg));
    if (o.price) out.push(priceLine(u, lg));
    out.push(L[lg].furn[u.furniture] + " · " + ready);
  } else if (style === "full"){
    out.push(th ? `${PROJECT_NAME} หาดจอมเทียน · ยูนิต ${u.unit}` : `${PROJECT_NAME}, Jomtien Beach · Unit ${u.unit}`);
    if (st) out.push(`${st.name} — ${st.tagline}`);
    out.push("", spec(u, lg), L[lg].furn[u.furniture] + " · " + ready);
    if (o.price) out.push(priceLine(u, lg));
    const hl = st ? st.highlights : (PROJECT_FACILITIES[lg] || PROJECT_FACILITIES.en).slice(0, 3);
    out.push("", th ? (st ? "จุดเด่นของห้อง" : "สิ่งอำนวยความสะดวกของโครงการ") : (st ? "What stands out" : "Project facilities"), ...hl.map(h => "• " + h));
  } else {
    if (st){
      out.push(`${st.name} · ${u.unit}`, st.tagline, "");
      if (st.concept && st.concept.text) out.push(st.concept.text, "");
    } else {
      out.push(th ? `ยูนิต ${u.unit} ที่ ${PROJECT_NAME}` : `Unit ${u.unit} at ${PROJECT_NAME}`, PROJECT_TAGLINE[lg] || PROJECT_TAGLINE.en, "");
    }
    out.push(spec(u, lg));
    if (o.price) out.push(priceLine(u, lg));
  }
  if (o.link) out.push("", (th ? "ดูรูปและรายละเอียด: " : "Photos and details: ") + unitUrl(u));
  if (o.me && meLine(lg)) out.push(o.link ? null : "", meLine(lg));
  if (o.tags) out.push("", TAGS[lg]);
  return out.filter(l => l !== null).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function renderPost(){
  const u = byCode[$("#pUnit").value]; if (!u) return;
  $("#pOut").value = buildPost(u, $("#pStyle").value, $("#pLang").value,
    { price: $("#pPrice").checked, link: $("#pLink").checked, me: $("#pMe").checked, tags: $("#pTags").checked });
  $("#pOpen").href = unitUrl(u);
  const ph = photos(u), plan = layoutOf(u);
  $("#pPhotos").innerHTML = ph.length
    ? `<p>รูปของห้องนี้ ${ph.length} รูป แตะเพื่อเปิดรูปเต็ม แล้วกดค้างเพื่อบันทึก</p>` + ph.map(p => `<a href="${p}" target="_blank" rel="noopener"><img loading="lazy" src="${p}" alt="รูปห้อง ${u.unit}"></a>`).join("")
    : `<p>ห้องนี้ยังไม่มีรูปห้อง${plan ? " ใช้ผังห้องประกอบโพสต์ได้" : ""}</p>` + (plan ? `<a href="${plan.src}" target="_blank" rel="noopener"><img loading="lazy" src="${plan.src}" alt="ผังห้อง ${u.unit}"></a>` : "");
}
["pUnit", "pStyle", "pLang", "pPrice", "pLink", "pMe", "pTags"].forEach(id => $("#" + id).addEventListener("change", renderPost));

/* ---- 2 · health check ---- */
function issues(u){
  const n = photos(u).length, list = [];
  if (!n) list.push("ยังไม่มีรูปห้อง (บนเว็บมีแค่ผังห้อง)");
  else if (n < 7) list.push(`มีรูป ${n} รูป ควรมีอย่างน้อย 7 รูป`);
  if (!UNIT_STORIES[u.unit]) list.push("ยังไม่มีชื่อห้อง จุดเด่น และเรื่องเล่าของห้อง");
  if (!PAGES.has(u.unit)) list.push("ยังไม่มีหน้าห้องของตัวเองสำหรับแชร์ลิงก์");
  if (!layoutOf(u)) list.push("ยังไม่มีผังห้อง");
  return list;
}
function renderHealth(){
  const all = sorted.map(u => ({ u, is: issues(u) }));
  const ok = all.filter(x => !x.is.length).length, noPh = all.filter(x => !photos(x.u).length).length;
  const promoBad = all.filter(x => x.u.promoPrice && x.is.length).length;
  $("#hSum").innerHTML = `<div><b>${live.length}</b>ยูนิตที่ขายอยู่</div><div><b>${ok}</b>ข้อมูลครบ</div><div><b>${noPh}</b>ยังไม่มีรูปห้อง</div><div><b>${promoBad}</b>ห้องโปรที่ข้อมูลยังไม่ครบ</div>`;
  const f = $("#hFilter").value;
  const rows = all.filter(x => f === "all" ? true : f === "nophoto" ? !photos(x.u).length : f === "promo" ? (x.u.promoPrice && x.is.length) : x.is.length)
    .sort((a, b) => (!!b.u.promoPrice - !!a.u.promoPrice) || b.is.length - a.is.length);
  $("#hList").innerHTML = rows.length ? rows.map(({ u, is }) => `<div class="it"><div class="it-h"><b>${u.unit}</b><span class="meta">${spec(u, "th")}</span>${u.promoPrice ? '<span class="tag">ห้องโปร</span>' : ""}<span class="pr">${baht(sell(u))}</span></div>${is.length ? `<ul>${is.map(i => `<li>${i}</li>`).join("")}</ul>` : '<div class="good">ข้อมูลครบ</div>'}</div>`).join("")
    : '<div class="it"><div class="good">ไม่มียูนิตในกลุ่มนี้</div></div>';
  renderHealth.text = rows.map(({ u, is }) => `${u.unit} (${baht(sell(u))}${u.promoPrice ? " โปร" : ""}): ${is.length ? is.join(" / ") : "ข้อมูลครบ"}`).join("\n");
}
$("#hFilter").addEventListener("change", renderHealth);
$("#hCopy").addEventListener("click", () => copy(renderHealth.text || ""));

/* ---- 3 · price-drop notice ---- */
const promo = live.filter(u => u.promoPrice);
const picked = new Set();
function dropSorted(){
  const k = $("#dSort").value;
  return promo.slice().sort((a, b) => k === "pct" ? pct(b) - pct(a) : k === "amt" ? cut(b) - cut(a) : a.promoPrice - b.promoPrice);
}
function renderDropList(){
  $("#dList").innerHTML = dropSorted().map(u => `<label class="it"><input type="checkbox" value="${u.unit}" ${picked.has(u.unit) ? "checked" : ""}><span><span class="it-h"><b>${u.unit}</b><span class="meta">${spec(u, "th")}</span><span class="pr">${baht(u.promoPrice)}</span></span><span class="cut"><s>${baht(u.price)}</s> · ลด ${baht(cut(u))} (${pct(u)}%)</span></span></label>`).join("");
}
function renderDrop(){
  const lg = $("#dLang").value, th = lg === "th", us = dropSorted().filter(u => picked.has(u.unit));
  if (!us.length){ $("#dOut").value = ""; $("#dOut").placeholder = "เลือกห้องด้านบนอย่างน้อย 1 ห้อง"; return; }
  const head = th ? `${PROJECT_NAME} · ราคาโปรโมชั่น ${us.length} ห้อง พร้อมโอน` : `${PROJECT_NAME} · ${us.length} unit${us.length > 1 ? "s" : ""} on promotion, ready to transfer`;
  const body = us.map((u, i) => [`${i + 1}. ${u.unit} · ${spec(u, lg)}`,
    th ? `   ${baht(u.promoPrice)} จาก ${baht(u.price)} · ลด ${baht(cut(u))} (${pct(u)}%)` : `   ${baht(u.promoPrice)} from ${baht(u.price)} · save ${baht(cut(u))} (${pct(u)}%)`,
    `   ${unitUrl(u)}`].join("\n"));
  const note = th ? `ราคาตามไพรซ์ลิสต์โปรโมชั่น ${PROMO_LIST_DATE} หรือจนกว่าห้องจะขายออก` : `Prices per the promotion list of ${PROMO_LIST_DATE}, or until sold.`;
  $("#dOut").value = [head, "", body.join("\n\n"), "", note, meLine(lg) || null].filter(l => l !== null).join("\n");
}
$("#dList").addEventListener("change", e => { const c = e.target; if (c.value){ c.checked ? picked.add(c.value) : picked.delete(c.value); renderDrop(); } });
$("#dSort").addEventListener("change", () => { renderDropList(); renderDrop(); });
$("#dLang").addEventListener("change", renderDrop);
$("#t-drop").addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (!b) return;
  picked.clear(); dropSorted().slice(0, +b.dataset.pick).forEach(u => picked.add(u.unit)); renderDropList(); renderDrop(); });

/* ---- 4 · compare ---- */
function renderCmp(){
  const us = [...new Set(["c1", "c2", "c3"].map(id => $("#" + id).value).filter(Boolean))].map(c => byCode[c]);
  if (us.length < 2){ $("#cTbl").innerHTML = '<tbody><tr><td>เลือกอย่างน้อย 2 ห้องที่ไม่ซ้ำกัน</td></tr></tbody>'; $("#cOut").value = ""; return; }
  const min = f => Math.min(...us.map(f)), max = f => Math.max(...us.map(f));
  const perSqm = u => sell(u) / u.sqm;
  const rows = [
    ["แบบห้อง", u => L.th.type[u.type]],
    ["ชั้น", u => u.floor],
    ["วิว", u => L.th.view[u.view]],
    ["พื้นที่", u => sqm(u.sqm) + " ตร.ม.", u => u.sqm === max(x => x.sqm)],
    ["ราคาขาย", u => baht(sell(u)) + (u.promoPrice ? " (โปร)" : ""), u => sell(u) === min(sell)],
    ["ราคาปกติ", u => u.promoPrice ? baht(u.price) : "–"],
    ["ส่วนลด", u => u.promoPrice ? `${baht(cut(u))} (${pct(u)}%)` : "–", u => cut(u) > 0 && cut(u) === max(cut)],
    ["ราคาต่อ ตร.ม.", u => baht(perSqm(u)), u => perSqm(u) === min(perSqm)],
    ["เฟอร์นิเจอร์", u => L.th.furn[u.furniture]],
    ["เงินจอง", u => baht(u.booking)],
    ["รูปห้อง", u => photos(u).length ? photos(u).length + " รูป" : "ยังไม่มี"]
  ];
  $("#cTbl").innerHTML = `<thead><tr><th></th>${us.map(u => `<th>${u.unit}</th>`).join("")}</tr></thead><tbody>` +
    rows.map(([h, f, best]) => `<tr><th>${h}</th>${us.map(u => `<td class="${best && best(u) ? "best" : ""}">${esc(f(u))}</td>`).join("")}</tr>`).join("") + "</tbody>";
  const cheapest = us.find(u => sell(u) === min(sell)), biggest = us.find(u => u.sqm === max(x => x.sqm)), value = us.find(u => perSqm(u) === min(perSqm));
  $("#cOut").value = [`เทียบ ${us.length} ห้องที่ ${PROJECT_NAME}`, "",
    us.map((u, i) => `${i + 1}. ${u.unit} · ${spec(u, "th")}\n   ${priceLine(u, "th")} · ${baht(perSqm(u))}/ตร.ม. · ${L.th.furn[u.furniture]}\n   ${unitUrl(u)}`).join("\n\n"), "",
    `ราคาต่ำสุด: ${cheapest.unit} · พื้นที่มากสุด: ${biggest.unit} · คุ้มต่อ ตร.ม. ที่สุด: ${value.unit}`, meLine("th") || null].filter(l => l !== null).join("\n");
}
["c1", "c2", "c3"].forEach(id => $("#" + id).addEventListener("change", renderCmp));

/* ---- 5 · content ideas (7 at a time) ---- */
let ideaSeed = (() => { const d = new Date(), a = new Date(d.getFullYear(), 0, 1); return d.getFullYear() * 100 + Math.floor((d - a) / 6048e5); })();
function rng(seed){ let s = seed % 2147483647 || 7; return () => (s = s * 48271 % 2147483647) / 2147483647; }
function ideaPool(){
  const withPh = live.filter(u => photos(u).length), ph = withPh.length ? withPh : live, P = [];
  const by = (arr, f) => arr.slice().sort(f)[0], add = (hook, why, u) => u && P.push({ hook, why, u });
  add("ห้องราคาเริ่มต้นของโครงการ", "คนที่งบจำกัดมักถามราคาต่ำสุดก่อน เปิดด้วยตัวเลขนี้แล้วชวนดูห้องอื่นต่อ", by(live, (a, b) => sell(a) - sell(b)));
  add("ห้องที่ลดราคามากที่สุดตอนนี้", "ตัวเลขส่วนลดที่ชัดช่วยให้คนหยุดอ่าน ใส่ราคาเดิมกับราคาโปรคู่กัน", by(promo, (a, b) => cut(b) - cut(a)));
  add("วิวทะเลจากชั้นสูงสุดที่ยังว่าง", "รูปวิวจากระเบียงเป็นภาพที่คนแชร์ต่อมากที่สุด", by(live.filter(u => u.view === "Sea View" && +u.floor), (a, b) => +b.floor - +a.floor));
  add("1 ห้องนอนที่คุ้มต่อตารางเมตรที่สุด", "เหมาะกับคนที่เทียบราคากับโครงการอื่น ใส่ราคาต่อ ตร.ม. ให้เห็น", by(live.filter(u => u.type === "1 BED"), (a, b) => sell(a) / a.sqm - sell(b) / b.sqm));
  add("สตูดิโอสำหรับคนซื้อไว้ปล่อยเช่า", "เล่าเรื่องทำเลหาดจอมเทียนและสิ่งอำนวยความสะดวกที่ผู้เช่าได้ใช้", by(live.filter(u => u.type === "Studio"), (a, b) => sell(a) - sell(b)));
  add("ห้องใหญ่ที่สุดในกลุ่มราคาโปร", "คนที่อยากได้พื้นที่มักมองข้ามห้องโปร ชี้ให้เห็นว่ามีห้องใหญ่ด้วย", by(promo, (a, b) => b.sqm - a.sqm));
  add("ห้องตกแต่งครบ หิ้วกระเป๋าเข้าอยู่", "ถ่ายคลิปสั้นเดินจากประตูถึงระเบียง ไม่ต้องตัดต่อมาก", by(ph.filter(u => u.furniture === "Fully Furnished"), (a, b) => photos(b).length - photos(a).length));
  ph.filter(u => UNIT_STORIES[u.unit]).forEach(u => { const s = story(u, "th");
    add(`พาชมห้อง "${s.name}"`, s.tagline, u);
    if (s.fengshui && s.fengshui[0]) add(`ฮวงจุ้ยของห้อง ${u.unit}`, s.fengshui[0], u); });
  (PROJECT_FACILITIES.th || []).slice(0, 4).forEach((f, i) => add(`ของดีในโครงการ: ${f}`, "โพสต์สิ่งอำนวยความสะดวกสลับกับโพสต์ขายห้อง แล้วปิดท้ายด้วยห้องที่ยังว่าง", ph[(i * 7) % ph.length]));
  return P;
}
function renderIdeas(){
  const pool = ideaPool(), r = rng(ideaSeed), fixed = pool.slice(0, 7), rest = pool.slice(7);
  for (let i = rest.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const start = Math.floor(r() * fixed.length), mix = [...fixed.slice(start), ...fixed.slice(0, start)].slice(0, 4).concat(rest.slice(0, 3)).slice(0, 7);
  $("#iList").innerHTML = mix.map((x, i) => `<div class="it"><div class="hook">${i + 1}. ${esc(x.hook)}</div><div class="why">${esc(x.why)}</div><div class="it-h"><b>${x.u.unit}</b><span class="meta">${spec(x.u, "th")}</span><span class="pr">${baht(sell(x.u))}</span></div><a href="#post" class="go" data-idea="${x.u.unit}">สร้างโพสต์ห้องนี้ →</a></div>`).join("");
}
$("#iMore").addEventListener("click", () => { ideaSeed += 7; renderIdeas(); });
$("#iList").addEventListener("click", e => { const a = e.target.closest("[data-idea]"); if (!a) return; e.preventDefault();
  $("#pUnit").value = a.dataset.idea; $("#pStyle").value = "story"; renderPost(); show("post"); window.scrollTo({ top: 0, behavior: "smooth" }); });

/* ---- 6 · CSV ---- */
const csvRows = () => { const f = $("#xFilter").value; return sorted.filter(u => f === "promo" ? u.promoPrice : f === "sea" ? u.view === "Sea View" : true); };
function renderCsv(){ $("#xInfo").textContent = `${csvRows().length} ยูนิต · ราคาตามไพรซ์ลิสต์ ${PRICE_LIST_DATE} และโปรโมชั่น ${PROMO_LIST_DATE}`; }
$("#xFilter").addEventListener("change", renderCsv);
$("#xGo").addEventListener("click", () => {
  const head = ["Unit", "Type", "Floor", "View", "Sqm", "Price", "Promo price", "Selling price", "Discount", "Discount %", "Price per sqm", "Furniture", "Booking", "Quota", "Photos", "Link"];
  const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v;
  const lines = [head, ...csvRows().map(u => [u.unit, u.type, u.floor, u.view, u.sqm, u.price, u.promoPrice || "", sell(u), cut(u) || "", pct(u) || "", Math.round(sell(u) / u.sqm), u.furniture, u.booking, u.quota, photos(u).length, unitUrl(u)])].map(r => r.map(q).join(","));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `R2-units-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000); toast("ดาวน์โหลดแล้ว");
});

/* ---- start ---- */
function start(){
  $("#asof").textContent = `${live.length} ยูนิตที่ขายอยู่ · ห้องโปร ${promo.length} ห้อง · ราคาตามไพรซ์ลิสต์ ${PRICE_LIST_DATE} และโปรโมชั่น ${PROMO_LIST_DATE}`;
  fillUnits($("#pUnit")); fillUnits($("#c1")); fillUnits($("#c2")); fillUnits($("#c3"), "ไม่เลือก");
  const first = sorted.find(u => photos(u).length && u.promoPrice) || sorted[0];
  $("#pUnit").value = first.unit;
  const pr = dropSorted(); $("#c1").value = (pr[0] || sorted[0]).unit; $("#c2").value = (pr[1] || sorted[1]).unit;
  dropSorted().slice(0, 3).forEach(u => picked.add(u.unit));
  renderPost(); renderHealth(); renderDropList(); renderDrop(); renderCmp(); renderIdeas(); renderCsv();
  const h = location.hash.slice(1); if (document.getElementById("t-" + h)) show(h);
}
fetch("agents/r2/pages.json", { cache: "no-cache" }).then(r => r.json())
  .then(c => { c.pages.forEach(p => { const m = /^Riviera2Resale-(.+)\.html$/.exec(p.file); if (m && !p.frozen) PAGES.add(m[1]); }); })
  .catch(() => {}).then(start);
})();
