const axios = require('axios');
const FormData = require('form-data');
const { makeSticker, uploadToCloud } = require('./sticker.js');

/**
 * TikTok Downloader (TikWM API)
 * Mendukung video tanpa watermark, audio MP3, dan slide foto
 */
async function downloadTikTok(url) {
  if (!url) return { status: 400, msg: "Masukkan URL TikTok!" };
  const cleanUrl = url.trim();

  try {
    const res = await axios.get('https://tikwm.com/api/?url=' + encodeURIComponent(cleanUrl), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      },
      timeout: 15000
    });

    const dt = res.data;
    if (dt && dt.code === 0 && dt.data) {
      const data = dt.data;
      return {
        status: 200,
        title: data.title || "TikTok Media",
        author: data.author?.nickname || data.author?.unique_id || "TikTok User",
        videoUrl: data.play || data.wmplay || null,
        audioUrl: data.music || data.music_info?.play || null,
        images: Array.isArray(data.images) ? data.images : []
      };
    } else {
      return { status: 404, msg: dt?.msg || "Video TikTok tidak ditemukan atau berstatus privat." };
    }
  } catch (err) {
    return { status: 500, msg: 'Gagal mengunduh TikTok: ' + err.message };
  }
}

/**
 * Emojimix Generator (Google Emoji Kitchen)
 * Menggabungkan 2 emoji menjadi satu gambar unik
 */
async function generateEmojimix(emoji1, emoji2) {
  if (!emoji1 || !emoji2) return { status: 400, msg: "Masukkan dua emoji!" };

  try {
    const res = await axios.get(
      'https://emojik.vercel.app/s/' + encodeURIComponent(emoji1) + '_' + encodeURIComponent(emoji2) + '?size=512',
      {
        responseType: 'arraybuffer',
        timeout: 10000
      }
    );

    if (res.data && res.data.length > 0) {
      return {
        status: 200,
        buffer: Buffer.from(res.data)
      };
    }
  } catch (err) {
    try {
      const resRev = await axios.get(
        'https://emojik.vercel.app/s/' + encodeURIComponent(emoji2) + '_' + encodeURIComponent(emoji1) + '?size=512',
        {
          responseType: 'arraybuffer',
          timeout: 10000
        }
      );
      if (resRev.data && resRev.data.length > 0) {
        return {
          status: 200,
          buffer: Buffer.from(resRev.data)
        };
      }
    } catch (_) {}
  }

  return { status: 404, msg: 'Kombinasi emoji \"' + emoji1 + '\" dan \"' + emoji2 + '\" tidak didukung oleh Emoji Kitchen.' };
}

/**
 * Brat Text Sticker Generator
 */
async function generateBrat(text) {
  if (!text) return { status: 400, msg: "Masukkan teks untuk stiker Brat!" };

  try {
    const res = await axios.get(
      'https://api.siputzx.my.id/api/m/brat?text=' + encodeURIComponent(text.trim()),
      {
        responseType: 'arraybuffer',
        timeout: 12000
      }
    );

    if (res.data && res.data.length > 0) {
      return {
        status: 200,
        buffer: Buffer.from(res.data)
      };
    }
  } catch (err) {
    return { status: 500, msg: 'Gagal membuat stiker Brat: ' + err.message };
  }

  return { status: 500, msg: "Gagal membuat stiker Brat." };
}

/**
 * Brat Video / Animated Sticker Generator
 */
async function generateBratVid(text) {
  if (!text) return { status: 400, msg: "Masukkan teks untuk stiker animasi Brat!" };

  try {
    const res = await axios.get(
      'https://aqul-brat.hf.space/api/brat/animated?text=' + encodeURIComponent(text.trim()),
      {
        responseType: 'arraybuffer',
        timeout: 20000
      }
    );

    if (res.data && res.data.length > 0) {
      return {
        status: 200,
        buffer: Buffer.from(res.data)
      };
    }
  } catch (err) {
    return await generateBrat(text);
  }

  return { status: 500, msg: "Gagal membuat stiker animasi Brat." };
}

/**
 * Pinterest Image Search
 */
async function searchPinterest(query) {
  if (!query) return { status: 400, msg: "Masukkan kata kunci pencarian Pinterest!" };

  try {
    const res = await axios.get(
      'https://api.siputzx.my.id/api/s/pinterest?query=' + encodeURIComponent(query.trim()),
      { timeout: 15000 }
    );

    if (res.data && res.data.status && Array.isArray(res.data.data) && res.data.data.length > 0) {
      const images = res.data.data
        .map(item => (typeof item === 'string' ? item : item?.image || item?.pin || item?.images_url || item?.url))
        .filter(url => url && typeof url === 'string');

      return {
        status: 200,
        results: images,
        data: res.data.data
      };
    }
  } catch (err) {
    return { status: 500, msg: `Gagal mencari gambar di Pinterest: ${err.message}` };
  }

  return { status: 404, msg: `Tidak ditemukan gambar di Pinterest untuk: "${query}"` };
}

/**
 * Instagram Downloader (Reels, Posts, Carousels, Stories)
 */
async function downloadInstagram(url) {
  if (!url) return { status: 400, msg: "Masukkan URL Instagram yang valid!" };
  let cleanUrl = url.trim();
  if (cleanUrl.includes('?')) {
    cleanUrl = cleanUrl.split('?')[0];
  }
  if (!cleanUrl.endsWith('/')) {
    cleanUrl += '/';
  }

  // Engine 1: SnapSave Scraper
  try {
    const form = new FormData();
    form.append('url', cleanUrl);
    const res = await axios.post('https://snapsave.app/action.php?lang=id', form, {
      headers: {
        ...form.getHeaders(),
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'referer': 'https://snapsave.app/id'
      },
      timeout: 15000
    });

    const data = res.data;
    if (typeof data === 'string' && data.includes('eval(')) {
      const match = data.match(/eval\(function\(h,u,n,t,e,r\)\{.*?\}\((.*?)\)\)/);
      if (match) {
        function decodeSnapSave(h, u, n, t, e, r) {
          r = '';
          for (var i = 0, len = h.length; i < len; i++) {
            var s = '';
            while (h[i] !== n[e]) {
              s += h[i];
              i++;
            }
            for (var j = 0; j < n.length; j++) {
              s = s.replace(new RegExp(n[j], 'g'), j.toString());
            }
            r += String.fromCharCode(parseInt(s, e) - t);
          }
          return decodeURIComponent(escape(r));
        }

        const params = JSON.parse('[' + match[1] + ']');
        const decoded = decodeSnapSave(...params);
        const links = [];
        const matches = [...decoded.matchAll(/href=\\?"([^"\\]+)\\?"/gi)];
        for (const m of matches) {
          const href = m[1];
          if (href && href.startsWith('http') && !links.includes(href) && !href.includes('snapsave.app') && !href.includes('play.google.com')) {
            links.push(href);
          }
        }
        if (links.length > 0) {
          return {
            status: 200,
            media: links.map(link => ({
              type: link.includes('.mp4') || link.includes('video') ? 'video' : 'image',
              url: link
            }))
          };
        }
      }
    }
  } catch (_) {}

  // Engine 2: InDown Scraper
  try {
    const session = axios.create({
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Referer': 'https://indown.io/'
      }
    });

    const getPage = await session.get('https://indown.io/');
    const tokenMatch = getPage.data.match(/name="_token"\s+value="([^"]+)"/);
    if (tokenMatch) {
      const token = tokenMatch[1];
      const cookies = getPage.headers['set-cookie'] ? getPage.headers['set-cookie'].join('; ') : '';

      const postData = new URLSearchParams({
        referer: 'https://indown.io/',
        locale: 'en',
        _token: token,
        link: cleanUrl
      });

      const res = await session.post('https://indown.io/download', postData.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': cookies
        },
        timeout: 15000
      });

      const html = res.data;
      const urls = [];
      const downloadMatches = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>[\s\S]*?Download[\s\S]*?<\/a>/gi)];
      for (const m of downloadMatches) {
        const href = m[1];
        if (href && (href.startsWith('http') || href.startsWith('//')) && !urls.find(u => u.url === href) && !href.includes('indown.io')) {
          urls.push({
            type: href.includes('.mp4') || href.includes('video') ? 'video' : 'image',
            url: href.startsWith('//') ? 'https:' + href : href
          });
        }
      }
      if (urls.length > 0) {
        return { status: 200, media: urls };
      }
    }
  } catch (_) {}

  return { status: 404, msg: "Gagal mengunduh media Instagram. Pastikan URL benar dan postingan tidak privat." };
}

/**
 * Stalk YouTube Channel
 */
async function stalkYouTube(query) {
  if (!query) return { status: 400, msg: "Masukkan nama channel / handle YouTube!" };
  const clean = query.trim().replace(/^@/, '');

  try {
    const res = await axios.get(`https://www.youtube.com/@${encodeURIComponent(clean)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const html = res.data;
    const titleMatch = html.match(/<meta property="og:title" content="(.*?)"/);
    const imgMatch = html.match(/<meta property="og:image" content="(.*?)"/);
    const subsMatch = html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"(.*?)"/);

    const channelName = titleMatch ? titleMatch[1] : clean;
    const subscribers = subsMatch ? subsMatch[1] : "Tidak dipublikasikan";
    const avatarUrl = imgMatch ? imgMatch[1] : null;

    return {
      status: 200,
      name: channelName,
      handle: `@${clean}`,
      subscribers: subscribers,
      avatarUrl: avatarUrl,
      channelUrl: `https://www.youtube.com/@${clean}`
    };
  } catch (err) {
    return { status: 500, msg: `Gagal mencari channel YouTube: ${err.message}` };
  }
}

/**
 * Pinterest Link Downloader (Images & Videos)
 */
async function downloadPinterest(url) {
  if (!url) return { status: 400, msg: "Masukkan link Pinterest!" };
  const cleanUrl = url.trim();

  try {
    const response = await axios.get(cleanUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
      },
      maxRedirects: 10,
      timeout: 15000
    });

    const html = response.data;
    
    // Video Pin
    const videoMatch = html.match(/<video[^>]*src="([^"]+)"/i) || html.match(/"contentUrl":\s*"([^"]+\.mp4[^"]*)"/i) || html.match(/<meta property="og:video" content="([^"]+)"/i) || html.match(/https:\/\/v\.pinimg\.com\/videos\/[^\s"']+\.mp4/i);
    if (videoMatch) {
      const vidUrl = videoMatch[1] || videoMatch[0];
      return {
        status: 200,
        type: 'video',
        url: vidUrl
      };
    }

    // Image Pin (High Resolution Original)
    const imgMatch = html.match(/<meta property="og:image" content="([^"]+)"/i) || html.match(/https:\/\/i\.pinimg\.com\/(?:originals|736x)\/[^\s"']+\.(?:jpg|png|jpeg|webp)/i);
    if (imgMatch) {
      let imgUrl = imgMatch[1] || imgMatch[0];
      if (imgUrl.includes('/736x/') || imgUrl.includes('/564x/') || imgUrl.includes('/474x/')) {
        imgUrl = imgUrl.replace(/\/(?:736x|564x|474x|236x)\//, '/originals/');
      }
      return {
        status: 200,
        type: 'image',
        url: imgUrl
      };
    }

    return { status: 404, msg: "Media tidak ditemukan pada link Pinterest tersebut." };
  } catch (e) {
    return { status: 500, msg: `Gagal mengunduh Pinterest: ${e.message}` };
  }
}

module.exports = {
  downloadTikTok,
  downloadInstagram,
  searchPinterest,
  downloadPinterest,
  generateEmojimix,
  generateBrat,
  generateBratVid,
  stalkYouTube
};
