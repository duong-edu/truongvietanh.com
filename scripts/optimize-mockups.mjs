#!/usr/bin/env node
/**
 * Sinh bản `.webp` tối ưu cho:
 *  1. Ảnh nền Hero bản desktop & bản mobile (760px, ~14–18 KB) trong `public/`
 *  2. Các ảnh mockup PNG nặng (>300KB) -> bản `.webp` rộng tối đa 640px (~55–85 KB, sắc nét 2x Retina trên mobile)
 *
 * KHÔNG xoá file `.png` gốc để giữ nguyên 100% tương thích ngược (OG image, link ngoài, smoke-test).
 * Truyền `--force` để nén lại toàn bộ `.webp` đã tồn tại.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const FORCE = process.argv.includes('--force');

// 1. Ảnh nền Hero trang chủ bản mobile (từ public/hero-bg-home.webp 1920px -> 760px)
const homeHeroDesktop = path.join(PUBLIC_DIR, 'hero-bg-home.webp');
const homeHeroMobile = path.join(PUBLIC_DIR, 'hero-bg-home-mobile.webp');
if (fs.existsSync(homeHeroDesktop) && (FORCE || !fs.existsSync(homeHeroMobile))) {
  await sharp(homeHeroDesktop)
    .resize({ width: 760, withoutEnlargement: true })
    .webp({ quality: 74, effort: 6 })
    .toFile(homeHeroMobile);
  console.log(`✓ public/hero-bg-home-mobile.webp (${(fs.statSync(homeHeroMobile).size / 1024).toFixed(1)} KB)`);
}

// 2. Ảnh nền Hero cột trụ: banner-chinh.jpg (610KB) -> desktop 1440px & mobile 760px
const heroWebpPath = path.join(PUBLIC_DIR, 'hero-banner-chinh.webp');
const heroMobilePath = path.join(PUBLIC_DIR, 'hero-banner-chinh-mobile.webp');
if (!fs.existsSync(heroWebpPath)) {
  const res = await fetch('https://media.truongvietanh.com/images/Block%20Hero%20_%20BG%20-%20website/banner-chinh.jpg');
  if (res.ok) {
    const buf = Buffer.from(await res.arrayBuffer());
    await sharp(buf)
      .resize({ width: 1440, withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(heroWebpPath);
    console.log(`✓ public/hero-banner-chinh.webp (${(fs.statSync(heroWebpPath).size / 1024).toFixed(1)} KB)`);
  }
}
if (fs.existsSync(heroWebpPath) && (FORCE || !fs.existsSync(heroMobilePath))) {
  await sharp(heroWebpPath)
    .resize({ width: 760, withoutEnlargement: true })
    .webp({ quality: 74, effort: 6 })
    .toFile(heroMobilePath);
  console.log(`✓ public/hero-banner-chinh-mobile.webp (${(fs.statSync(heroMobilePath).size / 1024).toFixed(1)} KB)`);
}

// 3. Sinh .webp cỡ 640px (vừa khít 2x Retina khung mockup trên mobile & desktop) cho mọi mockup-*.png > 300KB
const files = fs.readdirSync(PUBLIC_DIR).filter((f) => /^(mockup-|cover-photo-).*\.png$/i.test(f));
let converted = 0;
let savedBytes = 0;

for (const file of files) {
  const pngPath = path.join(PUBLIC_DIR, file);
  const stat = fs.statSync(pngPath);
  if (stat.size < 300 * 1024) continue;

  const webpFile = file.replace(/\.png$/i, '.webp');
  const webpPath = path.join(PUBLIC_DIR, webpFile);
  if (!FORCE && fs.existsSync(webpPath)) continue;

  const maxWidth = file.startsWith('cover-photo-') ? 900 : 640;
  await sharp(pngPath)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 76, effort: 5 })
    .toFile(webpPath);

  const webpStat = fs.statSync(webpPath);
  converted++;
  savedBytes += stat.size - webpStat.size;
  console.log(
    `✓ ${file} (${(stat.size / 1024).toFixed(0)} KB) -> ${webpFile} (${(webpStat.size / 1024).toFixed(1)} KB)`
  );
}

console.log(`Done: ${converted} WebP mockups optimized, saving ${(savedBytes / 1024 / 1024).toFixed(1)} MB vs PNG.`);
