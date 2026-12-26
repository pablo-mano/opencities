import { meetNeighbors } from "../meet.mjs";
import { doubtful, polandBlocks } from "../poland.mjs";
import { scannedGround } from "../portugal.mjs";

// Ursynów, in the south of Warsaw. The world's heights lose its hills, which are 15 to 20 m high and stand between blocks of flats, so the ground comes from the country's laser scan, with a height every 20 m.
// Warsaw and Wilanów still use the world's heights, up to 7 m off, so the ground turns into theirs near the border. When they get the scan too, build this map again.
// County 1418 is Piaseczno, whose towns fill the south of the map.
export default {
  box: [52.12, 21.02, 52.159, 21.05], ground: async (box, say) => meetNeighbors(await scannedGround(box, say, "Poland", 13), "pl/ursynow", ["pl/warsaw", "pl/wilanow"]), whole: true, step: 20,
  groundSource: { name: "Główny Urząd Geodezji i Kartografii (GUGiK), digital terrain model, through Mapterhorn", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-terenu-nmt/", used: "Ground heights on land" },
  outlines: (box, say) => polandBlocks(["1465", "1418"], box, say), doubt: doubtful, middle: true,
  source: { name: "Główny Urząd Geodezji i Kartografii (GUGiK), 3D building models LoD1 2024, edited by OpenCities", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/", used: "Heights of buildings that the map has no height for, from a 2023 laser scan" },
};
