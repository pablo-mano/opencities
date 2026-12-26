# Lessons from Ursynów

- **Small hills need the country's own scan.** The world's heights left Kopa Cwila and Kazurka out, and put slopes where the ground is flat. The scan with a height every 20 m brings both hills back, and Kopa Cwila is only about 2 m lower than in real life.
- **Mapterhorn has Poland's scan too.** `scannedGround` in `builder/portugal.mjs` reads it for any country it covers. Check the license of that country's data first.
- **A racecourse can be mapped without its grass.** The grass at Służewiec is added from the outer fence by `site/scripts/art/ursynow.mjs`, so run that again after the map is rebuilt.
- **A park can be on the other side of a border.** Natolin Palace is known as Ursynów's, but the district border leaves its park, 115 ha, in Wilanów. In `border.json` the park, along its outline in OpenStreetMap, belongs to Ursynów, and Wilanów's `border.json` has the same points, so nothing is drawn twice or left out. `npm run new` and `npm run border` read the district border again, so put `border.json` back from Git after them, and build the map once more if the ground changed.
- **A better ground needs a gentle join.** Warsaw and Wilanów use the world's heights, up to 7 m off here, so roads dropped at the border. `builder/meet.mjs` turns this map's ground into theirs over the last 500 m. Build this map after them, and again when their ground changes.
- **Run the models one after another.** Each writes to `scene.json`, so two at once lose each other's changes.
