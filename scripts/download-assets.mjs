import { writeFile, mkdir, access } from 'node:fs/promises';
const assets = [
  [
    'hero',
    'https://images.pexels.com/photos/5529588/pexels-photo-5529588.jpeg?auto=compress&cs=tinysrgb&w=1920',
    'Zen Chung',
    'https://www.pexels.com/photo/crop-harvester-with-fresh-eggplants-in-box-5529588/',
    'Pexels',
  ],
  [
    'vegetables',
    'https://images.pexels.com/photos/40728713/pexels-photo-40728713.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Veronika Benz',
    'https://www.pexels.com/photo/colorful-harvest-basket-with-fresh-vegetables-40728713/',
    'Pexels',
  ],
  [
    'avocado',
    'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=1200&q=85',
    'Thought Catalog',
    'https://unsplash.com/photos/9aOswReDKPo',
    'Unsplash',
  ],
  [
    'banana',
    'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=1200&q=85',
    'Giorgio Trovato',
    'https://unsplash.com/photos/fczCr7MdE7U',
    'Unsplash',
  ],
  [
    'coffee',
    'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1200&q=85',
    'Mike Kenneally',
    'https://unsplash.com/photos/TD4DBagg2wE',
    'Unsplash',
  ],
  [
    'durian',
    'https://images.pexels.com/photos/1069980/pexels-photo-1069980.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Kate',
    'https://www.pexels.com/photo/bangkok-durian-eat-fruit-1069980/',
    'Pexels',
  ],
  [
    'tomato',
    'https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Pixabay',
    'https://www.pexels.com/photo/red-tomato-533280/',
    'Pexels',
  ],
  [
    'pepper',
    'https://images.pexels.com/photos/4871142/pexels-photo-4871142.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'www.kaboompics.com (Karolina Grabowska)',
    'https://www.pexels.com/photo/peppercorns-on-wooden-surface-4871142/',
    'Pexels',
  ],
  [
    'avocado-booth',
    'https://images.pexels.com/photos/19808832/pexels-photo-19808832.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Ivan Vi',
    'https://www.pexels.com/photo/close-up-of-avocados-19808832/',
    'Pexels',
  ],
  [
    'durian-dona',
    'https://images.pexels.com/photos/35535820/pexels-photo-35535820.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Ck Visuals',
    'https://www.pexels.com/photo/fresh-durian-fruits-on-outdoor-market-display-35535820/',
    'Pexels',
  ],
  [
    'coffee-arabica',
    'https://images.pexels.com/photos/13429428/pexels-photo-13429428.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Mo Hassanein',
    'https://www.pexels.com/photo/close-up-shot-of-coffee-beans-13429428/',
    'Pexels',
  ],
  [
    'banana-su',
    'https://images.pexels.com/photos/26447849/pexels-photo-26447849.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'Threze Gue',
    'https://www.pexels.com/photo/bunch-of-bananas-26447849/',
    'Pexels',
  ],
  [
    'pepper-white',
    'https://images.pexels.com/photos/10902536/pexels-photo-10902536.jpeg?auto=compress&cs=tinysrgb&w=1200',
    'indra gunadi',
    'https://www.pexels.com/photo/a-close-up-shot-of-a-bowl-of-white-pepper-10902536/',
    'Pexels',
  ],
];
await mkdir('public/images', { recursive: true });
for (const [name, url] of assets) {
  try {
    await access(`public/images/${name}.jpg`);
    continue;
  } catch {}
  const r = await fetch(url);
  if (!r.ok) throw Error(`${name}: ${r.status}`);
  await writeFile(`public/images/${name}.jpg`, Buffer.from(await r.arrayBuffer()));
  console.log(`Downloaded ${name}`);
}
await writeFile(
  'docs/ASSETS.json',
  JSON.stringify(
    assets.map(([name, url, creator, source, license]) => ({
      file: `public/images/${name}.jpg`,
      download: url,
      creator,
      source,
      license,
      licenseUrl:
        license === 'Pexels' ? 'https://www.pexels.com/license/' : 'https://unsplash.com/license',
      use: 'Illustrative stock photograph; not the actual farm, variety, or harvest. Resized/cropped for display.',
    })),
    null,
    2,
  ),
);
