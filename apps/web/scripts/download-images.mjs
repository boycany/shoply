/**
 * Downloads the photos of the shop from Unsplash into public/images, cropped and compressed. The
 * files are committed, so this only has to run again after a change of the list below:
 *
 *   node apps/web/scripts/download-images.mjs
 *
 * The Unsplash License allows free use without permission or credit: https://unsplash.com/license
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** File, photo on images.unsplash.com, and its page on unsplash.com/photos. */
const PHOTOS = [
  [
    'products/headphones-1',
    '1618366712010-f4ae9c647dcb',
    'black-wireless-headphones-on-white-table-lUMj2Zv5HUE',
  ],
  [
    'products/headphones-2',
    '1546435770-a3e426bf472b',
    'black-wireless-headphones-between-apple-keyboard-and-apple-magic-mouse-on-white-surface-YDZPdqv3FcA',
  ],
  [
    'products/headphones-3',
    '1583394838336-acd977736f90',
    'black-and-silver-headphones-on-white-surface-LSNJ-pltdu8',
  ],
  [
    'products/smartphone-1',
    '1695973056909-67189edc1c9e',
    'smartphone-with-blank-white-screen-fNsML7R50Ec',
  ],
  [
    'products/smartphone-2',
    '1679841106085-b7168f47213d',
    'a-white-cell-phone-sitting-on-top-of-a-pink-wall-nfWPbwWFTTs',
  ],
  [
    'products/smartphone-3',
    '1722834228772-01d16b9bf83b',
    'a-pink-and-white-cell-phone-sitting-on-top-of-a-table-wCD8sW9hFAs',
  ],
  [
    'products/tablet-1',
    '1766241632392-1c84994a5e62',
    'a-tablet-displaying-a-colorful-abstract-wallpaper-zTQW9c0mA7Q',
  ],
  [
    'products/tablet-2',
    '1628591459313-a64214c5bfac',
    'a-close-up-of-a-tablet-on-a-table-A1V4vwaYJoU',
  ],
  [
    'products/tablet-3',
    '1604399852419-f67ee7d5f2ef',
    'black-tablet-computer-on-black-table-aeSSYYWY27w',
  ],
  [
    'products/speaker-1',
    '1582978571763-2d039e56f0c3',
    'white-and-silver-portable-speaker-on-brown-wooden-table-gbG65gRAGx4',
  ],
  [
    'products/speaker-2',
    '1547052178-7f2c5a20c332',
    'oval-grey-portable-speaker-on-white-surface--WB52caEpmI',
  ],
  [
    'products/speaker-3',
    '1621266034770-74d35534f9ae',
    'black-and-white-round-hanging-decor-AuYxxE0UvlM',
  ],
  [
    'products/cleanser-1',
    '1712168044214-f5a272c23a5b',
    'a-tube-of-cream-sitting-on-top-of-a-table-Xp0bTCLD07k',
  ],
  [
    'products/cleanser-2',
    '1714479140002-62d1824fffb5',
    'a-wooden-shelf-with-a-white-tube-on-top-of-it-GxJ2vyVZZGI',
  ],
  [
    'products/cleanser-3',
    '1647492989217-afaf693e19b8',
    'a-pink-object-with-a-white-tube-on-top-of-it-hHD-Km_oODI',
  ],
  [
    'products/serum-1',
    '1608571424237-381e6b43a2a7',
    'clear-glass-bottle-with-orange-liquid-GDSNp1RJyLE',
  ],
  [
    'products/serum-2',
    '1690368892771-566e77c3b352',
    'a-small-bottle-of-liquid-sitting-on-top-of-a-table-5lVlt93fn7w',
  ],
  [
    'products/serum-3',
    '1741896135512-084b251887f7',
    'skincare-serum-bottle-and-dropper-on-a-pink-surface-BlcA2-o-7IM',
  ],
  [
    'products/lipstick-1',
    '1625093742435-6fa192b6fb10',
    'red-lipstick-on-white-surface-NnsqpLjiA94',
  ],
  [
    'products/lipstick-2',
    '1773372238316-5f080152bcf1',
    'a-silver-lipstick-tube-with-coral-lipstick-n6952gZMtdI',
  ],
  [
    'products/lipstick-3',
    '1696255725069-0d7c0ba07f2c',
    'a-red-lipstick-sitting-on-top-of-a-black-block-NtqnxFhytGk',
  ],
  [
    'products/cookware-1',
    '1592156328697-079f6ee0cfa5',
    'black-frying-pan-on-white-surface-Mv3JygH8eXQ',
  ],
  ['products/cookware-2', '1629306394113-87a4547af897', 'black-ceramic-bowl-with-lid-ZaVV6TF7R10'],
  [
    'products/cookware-3',
    '1590794056226-79ef3a8147e1',
    'orange-plastic-container-on-white-table-hRwSIjkn-LE',
  ],
  [
    'products/pillow-1',
    '1691207699465-603a8be4f7e3',
    'a-white-pillow-sitting-on-top-of-a-white-bed-BlPj9WDIVlA',
  ],
  [
    'products/pillow-2',
    '1629949009710-2df14c41a72e',
    'white-throw-pillow-on-white-textile-rf3u4jac6go',
  ],
  [
    'products/pillow-3',
    '1629949008265-af1bcaf59786',
    'white-throw-pillow-on-white-couch-UR_eZMMmVn4',
  ],
  [
    'home/headphones',
    '1792691019344-4804a974bd48',
    'person-wearing-headphones-on-subway-platform-_zbM_JFuwyQ',
  ],
  ['home/phones', '1585060282215-39a72f82385c', 'person-holding-black-iphone-7-GaDzER4qyto'],
  [
    'home/skincare',
    '1739980213756-753aea153bb8',
    'a-bunch-of-bottles-sitting-on-top-of-a-table-V2Ks2FTkdEk',
  ],
  [
    'home/pillows',
    '1688065177980-926d65bd548c',
    'a-bed-with-a-white-bedspread-and-pillows-USOmTAkZTac',
  ],
];

/** Width and height: twice the size of a card, and the sizes in the design for the home page. */
function sizeOf(file) {
  if (file === 'home/pillows') {
    return [1440, 1206];
  }
  return file.startsWith('home/') ? [1040, 1168] : [800, 984];
}

/** Half the size of 70 without a visible difference; below 40, fabric and walls lose their texture. */
const QUALITY = 40;

const FOLDER = join(dirname(fileURLToPath(import.meta.url)), '../public/images');

let total = 0;
for (const [file, photo] of PHOTOS) {
  const [width, height] = sizeOf(file);
  const url = `https://images.unsplash.com/photo-${photo}?w=${width}&h=${height}&fit=crop&fm=webp&q=${QUALITY}`;
  const response = await fetch(url);
  if (!response.ok || response.headers.get('content-type') !== 'image/webp') {
    throw new Error(
      `${file}: ${response.status} ${response.headers.get('content-type')} from ${url}`,
    );
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const path = join(FOLDER, `${file}.webp`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
  total += bytes.length;
  console.log(`${file}.webp  ${Math.round(bytes.length / 1024)} KB`);
}
console.log(`${PHOTOS.length} photos, ${(total / 1024 / 1024).toFixed(1)} MB`);
