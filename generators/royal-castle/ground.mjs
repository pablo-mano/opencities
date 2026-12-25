import {readFileSync} from 'fs';
const R=process.env.REPO.replace(/\/$/,'')+'/';
const {groundOf}=await import(R+'packages/opencities/src/engine/hills.ts');const {flatten}=await import(R+'packages/opencities/src/engine/data.ts');
const sc=JSON.parse(readFileSync(R+'places/pl/warsaw/scene.json')),pl=JSON.parse(readFileSync(R+'places/pl/warsaw/place.json'));
const g=groundOf(sc.hills),to=flatten(pl.center);const at=p=>{const [x,y]=to(p);return g(x/2,-y/2)};
const S=JSON.parse(readFileSync(process.argv[2]));const z=S.filter(s=>!s.base).flatMap(s=>s.outline.map(at));
const mean=z.reduce((a,b)=>a+b,0)/z.length;
console.log(Object.keys(sc.hills),'low',sc.hills.low,'corners',z.length,'min',Math.min(...z),'mean',mean);
for(const [n,p] of Object.entries({plaza:[52.24775,21.01385],yard:[52.24775,21.0147],garden:[52.2479,21.0156],south:[52.2472,21.0145],pod_blacha:[52.2471,21.0153]}))console.log(n,at(p));
