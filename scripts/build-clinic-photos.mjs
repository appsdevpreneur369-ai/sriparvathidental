// The clinic's OWN photos: images/<original> -> public/images/photos/clinic-*.jpg (supplied by the clinic, 1 Dec 2026).
// Originals are never modified. Only honest corrections: size, brightness, sharpness, plus two privacy/brand fixes:
//   - `blur`:  the UPI payment QR code on the reception desk must not be published (anyone could scan or copy it).
//   - `patch`: a pharmaceutical company's logo printed on a framed artwork is painted over (no implied endorsement).
// Not used on purpose: the pharma advertisement poster, and darker / near-duplicate shots.
// Run: npm run photos   (then npm run images, which also runs before every build)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const srcDir = path.join(root, 'images');
const outDir = path.join(root, 'public', 'images', 'photos');

/**
 * out file → { src, description, brightness?, blur?: [x,y,w,h][], patch?: { from: [x,y,w,h], to: [x,y] }[] }
 * Coordinates are pixels in the original.
 */
export const CLINIC_PHOTOS = {
  'clinic-chair.jpg': { src: 'treatment-room-2.jpeg', description: 'Dental chair with monitor and operating light in a treatment room', brightness: 1.03 },
  'clinic-chair-tall.jpg': { src: 'treatment-room-3.jpeg', description: 'Dental chair, dentist stool, operating light and X-ray arm', brightness: 1.04 },
  'clinic-chair-wide.jpg': { src: 'treatment-room-1.jpeg', description: 'Treatment room with dental chair, chairside monitor and stool' },
  'clinic-chair-side.jpg': { src: 'equipment-1.jpeg', description: 'Side view of a dental chair and its instrument arm' },
  'clinic-xray.jpg': { src: 'diagnosis-room-1.jpeg', description: 'Wall-mounted dental X-ray unit beside the work counter' },
  'clinic-second-room.jpg': { src: 'diagnosis-room-4.jpeg', description: 'Second treatment area with dental chair and instrument cabinets', brightness: 1.14 },
  'clinic-sterilisation.jpg': { src: 'WhatsApp Image 2026-12-01 at 10.06.34 PM.jpeg', description: 'Sterilisation corner with an autoclave and a UV chamber' },
  'clinic-reception.jpg': { src: 'reception-1.jpeg', description: 'Reception desk', blur: [[672, 518, 74, 112]] },
  'clinic-reception-tall.jpg': { src: 'reception-2.jpeg', description: 'Reception desk, upright view', blur: [[182, 930, 70, 108]] },
  'clinic-waiting.jpg': { src: 'consultation-room-4.jpeg', description: 'Waiting area with seating and the entrance', brightness: 1.32 },
  'clinic-lounge.jpg': { src: 'consultation-room-right-1.jpeg', description: 'Waiting area beside the reception desk', brightness: 1.24 },
  'clinic-seating.jpg': { src: 'consultation-room-right-2.jpeg', description: 'Waiting chairs beneath a framed picture of Lord Venkateswara', brightness: 1.08 },
  'clinic-art.jpg': {
    src: 'WhatsApp Image 2026-12-01 at 10.06.29 PM.jpeg',
    description: 'Framed tooth artwork: Doctor, Engineer, Artist',
    patch: [{ from: [724, 322, 128, 50], to: [852, 322] }],
  },
};

/** Feathers a layer's edges so an edited region blends into its surroundings. */
async function feather(region, width, height, inset = 6) {
  const mask = Buffer.from(
    `<svg width="${width}" height="${height}"><defs><filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${inset / 2}"/></filter></defs><rect x="${inset}" y="${inset}" width="${width - inset * 2}" height="${height - inset * 2}" rx="${inset}" fill="#fff" filter="url(#f)"/></svg>`,
  );
  return sharp(region).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

/** Softens a region heavily (the listed boxes are comfortably larger than what they hide). */
async function blurredLayer(input, [left, top, width, height]) {
  const region = await sharp(input).extract({ left, top, width, height }).blur(14).toBuffer();
  return { input: await feather(region, width, height), left, top };
}

/** Paints one area over with a clean area from the same photo. */
async function patchLayer(input, { from: [left, top, width, height], to }) {
  const region = await sharp(input).extract({ left, top, width, height }).toBuffer();
  return { input: await feather(region, width, height), left: to[0], top: to[1] };
}

export async function buildClinicPhotos() {
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = {};
  for (const [file, p] of Object.entries(CLINIC_PHOTOS)) {
    const original = path.join(srcDir, p.src);
    // Originals are kept off git (the repository is public), so a fresh clone keeps the committed output.
    if (!fs.existsSync(original)) {
      console.log(`${file}  skipped: images/${p.src} is not on this machine`);
      manifest[file] = { source: `images/${p.src}`, description: p.description };
      continue;
    }
    const input = await sharp(original).rotate().toBuffer();
    const layers = [];
    for (const r of p.blur ?? []) layers.push(await blurredLayer(input, r));
    for (const r of p.patch ?? []) layers.push(await patchLayer(input, r));
    const edited = layers.length ? await sharp(input).composite(layers).toBuffer() : input;
    const info = await sharp(edited)
      .modulate({ brightness: p.brightness ?? 1, saturation: 1.06 })
      .sharpen({ sigma: 0.6 })
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(path.join(outDir, file));
    manifest[file] = { source: `images/${p.src}`, description: p.description, width: info.width, height: info.height };
    console.log(`${file}  ${info.width}x${info.height}`);
  }
  const creditsPath = path.join(root, 'content', 'photo-credits.json');
  const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf8'));
  credits.own = Object.fromEntries(Object.entries(manifest).map(([f, m]) => [f, { source: m.source, description: m.description }]));
  fs.writeFileSync(creditsPath, `${JSON.stringify(credits, null, 2)}\n`);
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(root, 'scripts', 'build-clinic-photos.mjs')) await buildClinicPhotos();
