export const SHEET =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261120_071134_02d2d6ba-ed91-4c3f-87c4-1354b61b5882.png&w=1744&q=85";
export const prints = [
  [
    "Lemons on Gingham",
    "Tova Lindqvist",
    2024,
    60,
    "A sunny tabletop of lemons, a striped jug and blue gingham",
  ],
  [
    "Oranges & Stripe",
    "Elise Marten",
    2024,
    60,
    "A striped bowl heaped with oranges on a candy-stripe cloth",
  ],
  [
    "Pink Blooms",
    "Soren Vale",
    2023,
    55,
    "Pink garden flowers in a cobalt striped jug against warm yellow",
  ],
  [
    "Citrus Jug",
    "Nora Feldt",
    2024,
    60,
    "Leafy lemon branches in a striped jug on a sunlit table",
  ],
  [
    "Teacup & Lemon",
    "Ada Kerrow",
    2023,
    50,
    "A blue-patterned teacup with a slice of lemon, all morning light",
  ],
  [
    "Blood Orange Bowl",
    "Pim Halden",
    2024,
    60,
    "Halved blood oranges glowing in a white bowl on deep blue",
  ],
  [
    "Lemon Tree, Window",
    "Ines Morrow",
    2022,
    65,
    "A potted lemon tree by an open window on a gingham table",
  ],
  [
    "Grapefruit Halves",
    "Juno Basset",
    2024,
    55,
    "Pink grapefruit halves on a hand-painted checked plate",
  ],
  [
    "Daisies in Stripes",
    "Wren Calloway",
    2023,
    55,
    "White daisies in a tall striped pitcher against blush pink",
  ],
].map(([title, artist, year, price, description], id) => ({
  id,
  title,
  artist,
  year,
  price,
  description:
    description +
    ", painted in flat gouache tones. Printed on archival paper with a soft matte finish.",
}));
export function crop(i) {
  const cols = [
      [0, 575],
      [585, 1158],
      [1168, 1743],
    ],
    rows = [
      [0, 769],
      [779, 1545],
      [1555, 2335],
    ];
  const [x, endX] = cols[i % 3],
    [y, endY] = rows[Math.floor(i / 3)];
  return { x: x + 6, y: y + 6, w: endX - x - 12, h: endY - y - 12 };
}
export const money = (n) => "$ " + n.toFixed(2);
export function addLine(bag, line) {
  const existing = bag.find(
    (x) =>
      x.id === line.id &&
      JSON.stringify(x.options) === JSON.stringify(line.options),
  );
  if (existing) existing.qty += line.qty;
  else bag.push({ ...line, key: crypto.randomUUID() });
  return bag;
}
