// Draws Kraków's 3D models and puts them on the map again: all of them, or the ones you name.
//   node site/scripts/art/krakow-models.mjs [st-mary ...]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const W = "places/pl/krakow/", LASER = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", LOD2 = "https://opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD2/1261_gml.zip", COMMONS = "https://commons.wikimedia.org/wiki/Category:", OUT = mkdtempSync(join(tmpdir(), "glb-"));
const MODELS = {
  "st-mary": { building: "w26195267", name: "St. Mary's Basilica", source: LASER, notes: `Drawn by site/scripts/art/st-mary.mjs. Walls and roofs follow GUGiK's LoD2 model and laser grid. The floors, windows and helmets of the towers were measured in photos from ${COMMONS}Towers_of_the_St._Mary's_Basilica_in_Kraków, whose viewpoints were worked out from known corners. The laser and the photos put the taller tower's flag at about 80.5 m, and its mast is drawn to the 81 m the city gives. The chapels along the choir, the porch and the colors are drawn by eye.` },
  "wawel-castle": { building: "r2270819", name: "Wawel Castle", source: LASER, replaces: "w201556905,w295393288,w398922823", notes: `Drawn by site/scripts/art/wawel-castle.mjs. Walls and roofs follow GUGiK's LoD2 model, and the galleries, eaves and tower tops its laser grid. The arches, piers and windows were counted in photos from ${COMMONS}Wawel_Castle_Courtyard and ${COMMONS}Exterior_of_the_Wawel_Castle. The heights of the gallery floors are estimated from the photos, and small details and colors are drawn by eye.` },
  "senators-tower": { script: ["site/scripts/art/wawel-castle.mjs", "--senators"], building: "w85151348", name: "Senators' Tower", source: LASER, notes: "Drawn by site/scripts/art/wawel-castle.mjs. The width follows OpenStreetMap, and the roof GUGiK's laser grid. Windows, brackets and colors are drawn by eye from photos." },
  "wawel-cathedral": { building: "w85151350", name: "Wawel Cathedral", source: LASER, replaces: "w396000370", notes: `Drawn by site/scripts/art/wawel-cathedral.mjs. Walls, roofs, domes and tower stages follow GUGiK's LoD2 model, and the tops of the towers its laser grid. The helmets, windows, gables and carving are drawn from photos in ${COMMONS}Exterior_of_the_Wawel_Cathedral, with heights estimated between the measured ones and colors by eye.` },
  "sigismund-tower": { script: ["site/scripts/art/wawel-cathedral.mjs", "--sigismund"], building: "w396000369", name: "Sigismund Tower", source: LASER, replaces: "w396000368", notes: `Drawn by site/scripts/art/wawel-cathedral.mjs, with the treasury beside it. Widths and roofs follow GUGiK's LoD2 model, and the top its laser grid. The helmet and windows are estimated from photos in ${COMMONS}Exterior_of_the_Wawel_Cathedral.` },
  "cloth-hall": { building: "w23256528", name: "Cloth Hall", source: LOD2, notes: `Drawn by site/scripts/art/cloth-hall.mjs. The plan and roof heights follow GUGiK's LoD2 model. Arches, windows and attic bays were counted in photos from ${COMMONS}Sukiennice and ${COMMONS}Town_Hall_Tower_in_Krak%C3%B3w, and their heights are estimated from them. Carving and colors are drawn by eye.` },
  "town-hall-tower": { building: "w25122842", name: "Town Hall Tower", source: LOD2, notes: `Drawn by site/scripts/art/town-hall-tower.mjs. The plan, eaves and stages of the helmet follow GUGiK's LoD2 model. Windows, bands and the tip are estimated from photos in ${COMMONS}Town_Hall_Tower_in_Krak%C3%B3w, and colors are drawn by eye.` },
  "barbican": { building: "r13562708", name: "Barbican", source: LASER, notes: `Drawn by site/scripts/art/barbican.mjs. The plan, roofs and turrets are measured in GUGiK's laser grid. Loopholes, corbels, gates and spires are measured against it in photos from ${COMMONS}Barbakan_in_Krak%C3%B3w, and colors are drawn by eye. The map has no moat here, so the model stands half a meter lower than in the laser data.` },
  "schindler-factory": { script: ["site/scripts/art/schindler.mjs"], building: "w136648568", name: "Schindler's Factory", source: LOD2, notes: `Drawn by site/scripts/art/schindler.mjs. The plan, eaves and roof boxes follow GUGiK's LoD2 model. The windows on the street were measured in a photo from ${COMMONS}Oskar_Schindler's_Emalia_factory_in_Kraków, whose camera was fitted to the plan. The windows on the yard and the colors are drawn by eye.` },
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
