const $ = i => document.getElementById(i);
const map = L.map("map").setView([34.24, -83.455], 12);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom: 19, attribution: "&copy; OpenStreetMap contributors"}).addTo(map);
let hills = [], me = null, dot = null;
const color = s => s < 7 ? "#0b8f4d" : s < 11 ? "#1261d6" : "#10131a";
const links = h => {
  const [a, b] = [h.path[0], h.path[1]];
  const head = Math.round((Math.atan2((b[1] - a[1]) * 0.83, b[0] - a[0]) * 180 / Math.PI + 360) % 360);
  const g = "https://www.google.com/maps/";
  return `<a target="_blank" rel="noopener" href="${g}@?api=1&map_action=pano&viewpoint=${a}&heading=${head}">Street View</a><a target="_blank" rel="noopener" href="${g}dir/?api=1&destination=${a}">Directions</a>`;
};
const info = h => `${h.drop} ft drop, ${h.len} ft long, ${h.avg}% average, ${h.steep}% at its steepest`;
function show() {
  const k = $("sort").value;
  if (k == "mi" && !me) { $("msg").textContent = "Tap Near me first"; return; }
  hills.sort((a, b) => k == "mi" ? a.mi - b.mi : b[k] - a[k]);
  $("msg").textContent = hills.length + " hills";
  $("rows").replaceChildren(...hills.map(h => {
    const r = document.createElement("button");
    r.className = "row";
    r.innerHTML = `<b>${h.name}</b> <small>score ${h.score}${me ? ", " + h.mi.toFixed(1) + " mi away" : ""}</small><br>${info(h)}`;
    r.onclick = () => { map.fitBounds(h.line.getBounds(), {maxZoom: 16}); h.line.openPopup(); };
    return r;
  }));
}
fetch("hills.txt").then(r => r.text()).then(t => {
  hills = t.trim().split("\n").map(l => {
    const [name, drop, len, avg, steep, score, p] = l.split("|");
    let y = 341000, x = -835000;
    const n = p.split(" ").map(Number), path = [];
    for (let i = 0; i < n.length; i += 2) { y += n[i]; x += n[i + 1]; path.push([y / 1e4, x / 1e4]); }
    const h = {name, drop: +drop, len: +len, avg: +avg, steep: +steep, score: +score, path};
    h.line = L.polyline(path, {color: color(h.steep), weight: 7}).addTo(map).bindPopup(`<b>${name}</b><br>${info(h)}<br>${links(h)}`);
    return h;
  });
  show();
}).catch(() => { $("msg").textContent = "The hills didn't load. Refresh to try again."; });
$("sort").onchange = show;
$("gps").onclick = () => {
  $("msg").textContent = "Finding you...";
  navigator.geolocation.getCurrentPosition(p => {
    me = [p.coords.latitude, p.coords.longitude];
    dot?.remove();
    dot = L.circleMarker(me, {radius: 9, color: "#fff", fillColor: "#1a7bff", fillOpacity: 1}).addTo(map);
    hills.forEach(h => { h.mi = Math.min(...h.path.map(q => map.distance(q, me))) / 1609; });
    map.setView(me, 14);
    $("sort").value = "mi";
    show();
  }, () => { $("msg").textContent = "Turn on location for this page, then try again."; });
};
