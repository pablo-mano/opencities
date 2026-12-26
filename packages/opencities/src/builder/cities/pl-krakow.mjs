import { doubtful, POLAND_GROUND, polandBlocks, polandGround } from "../poland.mjs";

// Kraków. The city has a county of its own, 1261, and the map's north and west edges reach into the county around it, 1206. The world's heights put the Old Town up to 11 m too high, and taking the towers out sank Wawel Hill by 6 m, so the ground comes from the survey office too.
export default {
  box: [49.96, 19.78, 50.14, 20.23], ground: polandGround, groundSource: POLAND_GROUND, outlines: (box, say) => polandBlocks(["1261", "1206"], box, say), doubt: doubtful, middle: true,
  source: { name: "Główny Urząd Geodezji i Kartografii (GUGiK), 3D building models LoD1 2024, edited by OpenCities", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/", used: "Heights of buildings that the map has no height for, from a 2023 laser scan" },
};
