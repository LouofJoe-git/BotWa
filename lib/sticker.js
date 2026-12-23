const axios = require('axios');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const FormData = require('form-data');

let sharp = null;
try {
  sharp = require('sharp');
} catch (e) {
  // sharp optional
}

let waSticker = null;
try {
  waSticker = require('wa-sticker-formatter');
} catch (e) {
  // wa-sticker-formatter optional
}

let Canvas = null;
try {
  Canvas = require('canvas');
} catch (e) {
  // canvas optional
}

let webpmux = null;
try {
  webpmux = require('node-webpmux');
} catch (e) {
  // node-webpmux optional
}

/**
 * Injeksi Metadata EXIF WhatsApp Resmi (Pack Name & Author)
 */
async function addExif(webpBuffer, packname = (global.namaStore || 'Stereo Store 𖹭'), author = 'Yua') {
  try {
    if (webpmux) {
      const img = new webpmux.Image();
      await img.load(webpBuffer);

      const json = {
        'sticker-pack-id': 'stereo-store-bot',
        'sticker-pack-name': packname,
        'sticker-pack-publisher': author,
        'emojis': ['🤩', '🎉']
      };

      const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
      const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8');
      const exif = Buffer.concat([exifAttr, jsonBuff]);
      exif.writeUIntLE(jsonBuff.length, 14, 4);

      img.exif = exif;
      return await img.save(null);
    }
  } catch (e) {
    console.log("node-webpmux exif error:", e.message);
  }

  return webpBuffer;
}

/**
 * Konversi Menggunakan FFMPEG Bawaan VPS / Hosting Linux
 */
function ffmpegConvertToWebP(buffer, isVideo = false) {
  return new Promise((resolve, reject) => {
    const ext = isVideo ? 'mp4' : 'jpg';
    const tmpInput = path.join(os.tmpdir(), `stk_in_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`);
    const tmpOutput = path.join(os.tmpdir(), `stk_out_${Date.now()}_${Math.random().toString(36).substring(7)}.webp`);
    
    try {
      fs.writeFileSync(tmpInput, buffer);
    } catch (e) {
      return reject(e);
    }

    const cmd = isVideo
      ? `ffmpeg -y -i "${tmpInput}" -vcodec libwebp -filter:v "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -lossless 0 -compression_level 4 -q:v 60 -loop 0 -preset default -an -vsync 0 -s 512:512 "${tmpOutput}"`
      : `ffmpeg -y -i "${tmpInput}" -vcodec libwebp -filter:v "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -lossless 0 -q:v 75 "${tmpOutput}"`;

    exec(cmd, { timeout: 15000 }, (error) => {
      try { if (fs.existsSync(tmpInput)) fs.unlinkSync(tmpInput); } catch (_) {}
      if (error || !fs.existsSync(tmpOutput)) {
        return reject(error || new Error('FFMPEG output failed'));
      }
      try {
        const outBuf = fs.readFileSync(tmpOutput);
        fs.unlinkSync(tmpOutput);
        resolve(outBuf);
      } catch (err) {
        reject(err);
      }
    });
  });
}

/**
 * Upload gambar ke cloud untuk dikonversi ke WebP
 */
async function uploadToCloud(buffer) {
  let ext = 'jpg';
  let mime = 'image/jpeg';
  try {
    const FileType = require('file-type');
    const ft = await FileType.fromBuffer(buffer);
    if (ft) {
      ext = ft.ext;
      mime = ft.mime;
    }
  } catch (_) {}

  // 1. Catbox.moe
  try {
    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('fileToUpload', buffer, { filename: `upload_${Date.now()}.${ext}`, contentType: mime });
    const res = await axios.post('https://catbox.moe/user/api.php', form, {
      headers: form.getHeaders(),
      timeout: 15000
    });
    if (typeof res.data === 'string' && res.data.startsWith('http')) {
      return res.data.trim();
    }
  } catch (_) {}

  // 2. tmpfiles.org
  try {
    const form = new FormData();
    form.append('file', buffer, { filename: `upload_${Date.now()}.${ext}`, contentType: mime });
    const res = await axios.post('https://tmpfiles.org/api/v1/upload', form, {
      headers: form.getHeaders(),
      timeout: 15000
    });
    const rawUrl = res.data?.data?.url;
    if (rawUrl) {
      return rawUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
    }
  } catch (_) {}

  // 3. ImgBB (fallback)
  try {
    const form = new FormData();
    form.append('image', buffer.toString('base64'));
    const res = await axios.post('https://api.imgbb.com/1/upload?key=6d207e02198a847aa5ad3ac2292fc142', form, {
      headers: form.getHeaders(),
      timeout: 10000
    });
    const url = res.data?.data?.url || res.data?.data?.display_url;
    if (url) return url;
  } catch (_) {}

  return null;
}

/**
 * Konversi Buffer Gambar ke WebP via Cloud Converter
 */
async function cloudConvertToWebP(buffer) {
  try {
    const fileUrl = await uploadToCloud(buffer);
    if (fileUrl) {
      const webpRes = await axios.get(`https://wsrv.nl/?url=${encodeURIComponent(fileUrl)}&output=webp&w=512&h=512&fit=contain&bg=transparent`, {
        responseType: 'arraybuffer',
        timeout: 15000
      });
      if (webpRes.data && Buffer.isBuffer(Buffer.from(webpRes.data))) {
        return Buffer.from(webpRes.data);
      }
    }
  } catch (_) {}

  return null;
}

/**
 * Mengubah Buffer/Base64 Gambar atau Video menjadi Stiker WhatsApp (.webp)
 */
async function makeSticker(mediaBufferOrBase64, mimeType = 'image/jpeg', packname = 'Stereo Store 𖹭', author = 'Lou') {
  let inputBuffer = mediaBufferOrBase64;
  if (typeof mediaBufferOrBase64 === 'string') {
    inputBuffer = Buffer.from(mediaBufferOrBase64, 'base64');
  }

  const isVideo = /video/.test(mimeType);

  // 1. Prioritas Utama: Sharp (Paling Cepat untuk Gambar)
  if (sharp && !isVideo) {
    try {
      const webpBuffer = await sharp(inputBuffer)
        .resize(512, 512, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .webp({ quality: 75 })
        .toBuffer();

      return addExif(webpBuffer, packname, author);
    } catch (e) {
      console.log("Sharp fallback:", e.message);
    }
  }

  // 2. Prioritas Kedua: FFMPEG (Standar di Semua Container Linux / Pterodactyl)
  try {
    const ffWebp = await ffmpegConvertToWebP(inputBuffer, isVideo);
    if (ffWebp && ffWebp.length > 0) {
      return addExif(ffWebp, packname, author);
    }
  } catch (_) {}

  // 3. Jika wa-sticker-formatter tersedia
  if (waSticker) {
    try {
      const { Sticker, StickerTypes } = waSticker;
      const sticker = new Sticker(inputBuffer, {
        pack: packname,
        author: author,
        type: StickerTypes.FULL,
        categories: ['🤩', '🎉'],
        id: 'stereo-store-sticker',
        quality: 70
      });
      return await sticker.toBuffer();
    } catch (_) {}
  }

  // 4. Jika Canvas tersedia
  if (Canvas && !isVideo) {
    try {
      const img = await Canvas.loadImage(inputBuffer);
      const canvas = Canvas.createCanvas(512, 512);
      const ctx = canvas.getContext('2d');

      const maxDim = Math.max(img.width, img.height);
      const scale = 512 / maxDim;
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (512 - w) / 2;
      const y = (512 - h) / 2;

      ctx.drawImage(img, x, y, w, h);
      try {
        const webpBuf = canvas.toBuffer('image/webp');
        if (webpBuf && webpBuf.slice(0, 4).toString() === 'RIFF') {
          return addExif(webpBuf, packname, author);
        }
      } catch (_) {}
    } catch (_) {}
  }

  // 5. Fallback Cloud Converter
  if (!isVideo) {
    const cloudWebp = await cloudConvertToWebP(inputBuffer);
    if (cloudWebp) {
      return addExif(cloudWebp, packname, author);
    }
  }

  throw new Error("Gagal mengonversi gambar ke stiker.");
}

/**
 * Mengubah Stiker Webp kembali menjadi Foto (Sticker to Image)
 */
async function stickerToImage(mediaBufferOrBase64) {
  let inputBuffer = mediaBufferOrBase64;
  if (typeof mediaBufferOrBase64 === 'string') {
    inputBuffer = Buffer.from(mediaBufferOrBase64, 'base64');
  }

  if (sharp) {
    try {
      return await sharp(inputBuffer).jpeg().toBuffer();
    } catch (_) {}
  }

  try {
    const fileUrl = await uploadToCloud(inputBuffer);
    if (fileUrl) {
      const pngRes = await axios.get(`https://wsrv.nl/?url=${encodeURIComponent(fileUrl)}&output=png`, {
        responseType: 'arraybuffer',
        timeout: 15000
      });
      if (pngRes.data) {
        return Buffer.from(pngRes.data);
      }
    }
  } catch (_) {}

  return inputBuffer;
}

module.exports = { makeSticker, stickerToImage, addExif, uploadToCloud };