const fs = require('fs');
const path = require('path');

// Canvas module - opsional
let CanvasModule = null;
try {
  CanvasModule = require('canvas');
  const fontPath = path.join(__dirname, '..', 'assets', 'font', 'Vividly-Regular.ttf');
  if (fs.existsSync(fontPath)) {
    CanvasModule.registerFont(fontPath, { family: 'Vividly' });
  }
} catch (e) {}

function wrapText(text, maxLineLength) {
  const lines = [];
  while (text.length > maxLineLength) {
    let spaceIndex = text.lastIndexOf(' ', maxLineLength);
    if (spaceIndex === -1) spaceIndex = maxLineLength;
    lines.push(text.substring(0, spaceIndex));
    text = text.substring(spaceIndex).trim();
  }
  lines.push(text);
  return lines;
}

/**
 * Generate invoice image dengan background
 * @param {Object} data - { invoice, product, tujuan, nickname, waktu, sn }
 * @param {string} backgroundPath - path ke file gambar background (BG.png)
 * @returns {string|null} path ke file invoice yang dibuat, atau null jika gagal
 */
async function generateInvoice(data, backgroundPath) {
  if (!CanvasModule) return null;
  try {
    const { createCanvas, loadImage } = CanvasModule;
    const canvas = createCanvas(600, 400);
    const ctx = canvas.getContext('2d');

    if (backgroundPath && fs.existsSync(backgroundPath)) {
      const bg = await loadImage(backgroundPath);
      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.fillStyle = '#371009';
    ctx.font = '15px Vividly';

    ctx.fillText(String(data.invoice || ''), 270, 134);
    ctx.fillText(String(data.product || ''), 177, 188);
    ctx.fillText(String(data.tujuan || ''), 177, 228);
    ctx.fillText(String(data.nickname || 'Valid'), 177, 270);
    ctx.fillText(String(data.waktu || ''), 105, 134);

    const snLines = wrapText(data.sn || '-', 50);
    let startY = 313;
    const lineSpacing = 20;
    snLines.forEach((line, index) => {
      ctx.fillText(line, 177, startY + index * lineSpacing);
    });

    const outDir = path.join(__dirname, '..', 'db', 'invoice');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    const outputPath = path.join(outDir, String(data.invoice) + '.png');
    fs.writeFileSync(outputPath, canvas.toBuffer('image/png'));
    return outputPath;
  } catch (e) {
    console.error('[INVOICE GEN ERROR]', e.message);
    return null;
  }
}

module.exports = { generateInvoice };
