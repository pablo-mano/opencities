// Draws Kraków's 3D models and puts them on the map again: all of them, or the ones you name.
//   node site/scripts/art/krakow-models.mjs [st-mary ...]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const W = "places/pl/krakow/", LASER = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", COMMONS = "https://commons.wikimedia.org/wiki/Category:", OUT = mkdtempSync(join(tmpdir(), "glb-"));
const MODELS = {
  "st-mary": { building: "w26195267", name: "St. Mary's Basilica", source: LASER, notes: `Drawn by site/scripts/art/st-mary.mjs. Walls and roofs follow GUGiK's LoD2 model and laser grid. The floors, windows and helmets of the towers were measured in photos from ${COMMONS}Towers_of_the_St._Mary's_Basilica_in_Kraków, whose viewpoints were worked out from known corners. The laser and the photos put the taller tower's flag at about 80.5 m, and its mast is drawn to the 81 m the city gives. The chapels along the choir, the porch and the colors are drawn by eye.` },
};
const place = readFileSync(`${W}place.json`, "utf8"), run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
try {
  for (const f of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(MODELS)) {
    const m = MODELS[f], glb = join(OUT, `${f}.glb`), js = m.script ?? [`site/scripts/art/${f}.mjs`];
    console.log(run("node", [...js, glb]));
    console.log(run("npm", ["run", "-s", "landmark", "--", W.slice(0, -1), glb, "--building", m.building, "--name", m.name, "--by", "pablo-mano", "--at", run("node", [...js, "--at"]), "--license", "ODbL-1.0", "--source", m.source, "--notes", m.notes, ...(m.replaces ? ["--replaces", m.replaces] : [])]));
  }
  // The command writes place.json again in another layout and adds each source once more, so the file goes back to how it was.
} finally { writeFileSync(`${W}place.json`, place); }
