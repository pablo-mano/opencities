// Odbudowuje siedem modeli 3D Warszawy z ich skryptów. Uruchom w katalogu głównym klona, na gałęzi warsaw-landmarks-and-heights:
//   node <ścieżka>/generators/rebuild-landmarks.mjs            wszystkie
//   node <ścieżka>/generators/rebuild-landmarks.mjs zlota-44   jeden
// Opisy, autor i licencja pochodzą z istniejących plików models/*.json. Na końcu place.json wraca do stanu sprzed uruchomienia,
// bo ma ręcznie poprawione źródła, a polecenie landmark dopisałoby je drugi raz.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const W = "places/pl/warsaw/", ART = "site/scripts/art/", N = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", OUT = mkdtempSync(join(tmpdir(), "glb-"));
const run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
const ALL = { "copernicus-science-centre": ["kopernik"], "polin-museum": ["polin"], "national-stadium": ["narodowy"], "zlota-44": ["zlota44"], "palace-of-culture-and-science": ["palace-of-culture"], "royal-castle": ["sections", "royal-castle"], "st-john-s-archcathedral": ["sections", "st-john-s-archcathedral"] };
const place = readFileSync(W + "place.json");
try {
  for (const f of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(ALL)) {
    const [script, ...name] = ALL[f], file = `${W}models/${f}.json`, m = JSON.parse(readFileSync(file, "utf8")), glb = join(OUT, `${f}.glb`), js = `${ART}${script}.mjs`;
    run("node", [js, ...name, glb]);
    const at = script === "palace-of-culture" ? "52.231763625, 21.006188325" : run("node", [js, ...name, "--at"]);
    // Polecenie tworzy nazwy plików tylko z prostych liter, więc "ł" wraca dopiero po nim.
    const plain = m.name.replaceAll("ł", "l").replaceAll("Ł", "L");
    console.log(run("npm", ["run", "-s", "landmark", "--", W.slice(0, -1), glb, "--building", m.building, "--name", plain, "--by", m.by, "--at", at, "--license", m.license, "--source", m.source ?? N, "--notes", m.notes, ...(m.replaces?.length ? ["--replaces", m.replaces.join(",")] : [])]));
    if (plain !== m.name) for (const p of [file, W + "facts.json"]) writeFileSync(p, readFileSync(p, "utf8").replaceAll(`"${plain}"`, `"${m.name}"`));
  }
} finally { writeFileSync(W + "place.json", place); }
