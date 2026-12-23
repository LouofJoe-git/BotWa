require("./db/config.js");
const { Telegraf, Markup } = require("telegraf");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const crypto = require("crypto");
const moment = require("moment-timezone");
const chalk = require("chalk");
const QRCode = require("qrcode");

// Import Modul Fitur Lokal (Sama Persis dengan WhatsApp)
const {
  stalkml,
  stalkff,
  stalkGenshin,
  stalkRoblox,
  stalkPubg,
  stalkInstagram,
} = require("./lib/stalker.js");

const {
  downloadTikTok,
  downloadInstagram,
  searchPinterest,
  downloadPinterest,
  generateEmojimix,
  generateBrat,
  generateBratVid,
  stalkYouTube,
} = require("./lib/downloader.js");

const { makeSticker, stickerToImage } = require("./lib/sticker.js");

const {
  runtime,
  clockString,
  sleep,
  generateUniqueRefID,
  getBuffer,
} = require("./lib/myfunc.js");

// Inisialisasi Token Telegram
const BOT_TOKEN =
  process.env.TELEGRAM_BOT_TOKEN ||
  global.teleToken ||
  "MASUKKAN_TOKEN_BOTFATHER_DISINI";

if (!BOT_TOKEN || BOT_TOKEN === "MASUKKAN_TOKEN_BOTFATHER_DISINI") {
  console.log(
    chalk.yellow.bold(
      "\n⚠️ [PERINGATAN] Token Telegram belum diisi!\n" +
        "Silakan buka file 'db/config.js' dan masukkan token dari @BotFather di variabel global.teleToken\n" +
        "Atau set environment variable TELEGRAM_BOT_TOKEN.\n"
    )
  );
}

const bot = new Telegraf(BOT_TOKEN);

// Global State
const pendingOrders = new Map(); // Untuk sesi konfirmasi order saldo (Ya / Tidak)
const startTime = Date.now();

// ----------------- HELPER DATABASE PENGGUNA ----------------- //
function getDepoData() {
  try {
    const file = path.join(__dirname, "db", "depo.json");
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (_) {
    return [];
  }
}

function saveDepoData(data) {
  try {
    const file = path.join(__dirname, "db", "depo.json");
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Gagal menyimpan depo.json:", err.message);
  }
}

// Helper: Cari data user berdasarkan ID Telegram atau Nomor HP
function getUser(teleId, phone = "") {
  const users = getDepoData();
  const tId = String(teleId || "");
  const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");

  return (
    users.find(
      (u) =>
        (u.teleId && String(u.teleId) === tId) ||
        (u.id && String(u.id) === tId) ||
        (cleanPhone && (u.nomor === cleanPhone || u.id === cleanPhone))
    ) || null
  );
}

// Helper: Simpan atau update data user
function setUser(teleId, data) {
  const users = getDepoData();
  const tId = String(teleId || "");
  const idx = users.findIndex(
    (u) =>
      (u.teleId && String(u.teleId) === tId) ||
      (u.id && String(u.id) === tId) ||
      (data.nomor && (u.nomor === data.nomor || u.id === data.nomor))
  );

  if (idx !== -1) {
    users[idx] = { ...users[idx], ...data, teleId: tId };
  } else {
    users.push({
      id: tId,
      teleId: tId,
      nomor: data.nomor || tId,
      saldo: 0,
      role: "BRONZE",
      created_at: Date.now(),
      ...data,
    });
  }
  saveDepoData(users);
}

// Helper: Cek apakah user adalah Owner
function checkIsOwner(ctx) {
  const senderId = String(ctx.from?.id || "");
  const ownerList = [
    ...(Array.isArray(global.teleOwnerId)
      ? global.teleOwnerId.map(String)
      : [String(global.teleOwnerId)]),
    ...(Array.isArray(global.owner)
      ? global.owner.map(String)
      : [String(global.owner)]),
    String(global.nomerOwner || "").replace(/[^0-9]/g, ""),
  ].filter(Boolean);

  return ownerList.includes(senderId);
}

// ----------------- PRODUCT ALIAS MAP (SAMA DENGAN NEKO.JS) ----------------- //
const aliasMap = {
  mlid: { category: "Games", brand: "MOBILE LEGENDS", types: ["Umum", "Membership", "Indonesia"] },
  mlbr: { category: "Games", brand: "MOBILE LEGENDS", type: "Brazil" },
  mlph: { category: "Games", brand: "MOBILE LEGENDS", type: "Filipina" },
  mlg: { category: "Games", brand: "MOBILE LEGENDS", type: "Global" },
  mlmy: { category: "Games", brand: "MOBILE LEGENDS", type: "Malaysia" },
  mlsg: { category: "Games", brand: "MOBILE LEGENDS", type: "Singapore" },
  mlrs: { category: "Games", brand: "MOBILE LEGENDS", type: "Russia" },
  mltr: { category: "Games", brand: "MOBILE LEGENDS", type: "Turkey" },
  mc: { category: "Games", brand: "Magic Chess", types: ["Umum", "Membership"] },
  mcmy: { category: "Games", brand: "Magic Chess", type: "Malaysia" },
  mcph: { category: "Games", brand: "Magic Chess", type: "Filipina" },
  mcbr: { category: "Games", brand: "Magic Chess", type: "Brazil" },
  ff: { category: "Games", brand: "FREE FIRE", types: ["Umum", "Membership"] },
  ffm: { category: "Games", brand: "Free Fire Max", types: ["Umum", "Membership"] },
  ffmy: { category: "Games", brand: "FREE FIRE", type: "Malaysia" },
  ffsg: { category: "Games", brand: "FREE FIRE", type: "Singapura" },
  pubg: { category: "Games", brand: "PUBG MOBILE", type: "Umum" },
  aov: { category: "Games", brand: "ARENA OF VALOR", type: "Umum" },
  g: { category: "Games", brand: "GARENA", type: "Umum" },
  ss: { category: "Games", brand: "Super Sus", types: ["Umum", "Membership"] },
  codm: { category: "Games", brand: "Call of Duty MOBILE", type: "Umum" },
  gi: { category: "Games", brand: "Genshin Impact", types: ["Umum", "Membership"] },
  sm: { category: "Games", brand: "Sausage Man", type: "Umum" },
  hsr: { category: "Games", brand: "Honkai Star Rail", types: ["Umum", "Membership"] },
  sg: { category: "Games", brand: "Stumble Guys", type: "Umum" },
  vl: { category: "Games", brand: "Valorant", type: "Umum" },
  zp: { category: "Games", brand: "Zepeto", type: "Umum" },
  ht: { category: "Games", brand: "Heartopia", type: "Umum" },
  hok: { category: "Games", brand: "Honor of Kings", types: ["Umum", "Membership"] },
  bs: { category: "Games", brand: "Blood Strike", types: ["Umum", "Membership"] },
  grow: { category: "Games", brand: "Growtopia", type: "Umum" },
  pb: { category: "Games", brand: "POINT BLANK", type: "Umum" },
  pu: { category: "Games", brand: "Pokemon Unite", type: "Umum" },
  hfh: { category: "Games", brand: "Haikyu Fly High", types: ["Umum", "Membership"] },

  ptl: { category: "Pulsa", brand: "TELKOMSEL", type: "Umum" },
  pis: { category: "Pulsa", brand: "INDOSAT", type: "Umum" },
  pax: { category: "Pulsa", brand: "AXIS", type: "Umum" },
  psm: { category: "Pulsa", brand: "SMARTFREN", type: "Umum" },
  ptr: { category: "Pulsa", brand: "TRI", type: "Umum" },
  pxl: { category: "Pulsa", brand: "XL", type: "Umum" },
  pby: { category: "Pulsa", brand: "by.U", type: "Umum" },

  tld: { category: "Data", brand: "TELKOMSEL", types: ["Umum", "Flash", "Whatsapp", "Youtube", "Instagram", "Ketengan TikTok", "Disney+ Hostar", "Harian"] },
  isd: { category: "Data", brand: "INDOSAT", types: ["Umum", "Yellow", "Freedom Combo", "Freedom Harian", "Freedom Internet"] },
  axd: { category: "Data", brand: "Axis", types: ["Umum", "Bronet", "Sulutra"] },
  sfd: { category: "Data", brand: "SMARTFREN", types: ["Umum", "Unlimited"] },
  trd: { category: "Data", brand: "TRI", types: ["Umum", "Mini", "AlwaysOn", "Happy"] },
  xld: { category: "Data", brand: "XL", types: ["Umum", "Xtra Combo", "Xtra Combo Flex", "Bebas Puas 2rb", "Bebas Puas 3rb", "Bebas Puas 5rb"] },
  byd: { category: "Data", brand: "by.U", type: "Umum" },

  vgp: { category: "Voucher", brand: "GOOGLE PLAY INDONESIA", type: "Umum" },
  vxb: { category: "Voucher", brand: "XBOX", type: "Umum" },
  vrz: { category: "Voucher", brand: "Razer Gold", type: "Umum" },
  vst: { category: "Voucher", brand: "Steam Wallet (IDR)", type: "Umum" },
  vstl: { category: "Voucher", brand: "Steam Wallet", types: ["Malaysia", "Singapura", "Hong Kong", "Philippines"] },

  gpy: { category: "E-Money", brand: "GO PAY", types: ["Umum", "Customer"] },
  ovo: { category: "E-Money", brand: "OVO", type: "Umum" },
  dna: { category: "E-Money", brand: "DANA", type: "Umum" },
  shp: { category: "E-Money", brand: "SHOPEE PAY", type: "Umum" },

  pln: { category: "PLN", brand: "PLN", type: "Umum" },

  mtl: { category: "Masa Aktif", brand: "TELKOMSEL", type: "Umum" },
  mis: { category: "Masa Aktif", brand: "INDOSAT", type: "Umum" },
  max: { category: "Masa Aktif", brand: "AXIS", type: "Umum" },
  mtr: { category: "Masa Aktif", brand: "TRI", type: "Umum" },
  mxl: { category: "Masa Aktif", brand: "XL", type: "Umum" },
};

// ----------------- LOGGER PESAN MASUK ----------------- //
bot.use(async (ctx, next) => {
  const time = moment().tz("Asia/Jakarta").format("HH:mm:ss");
  const user = ctx.from?.first_name || "User";
  const text = ctx.message?.text || ctx.callbackQuery?.data || "";

  if (text) {
    console.log(
      chalk.bold.black(chalk.bgBlue(" ✈️ TELE ")),
      chalk.gray(`[${time}]`),
      chalk.cyan(`dari`),
      chalk.bold.white(user),
      chalk.gray(`(ID: ${ctx.from?.id})`),
      chalk.white(`: ${text.slice(0, 50)}`)
    );
  }
  return next();
});

// ===============================================================
// 1. MENU UTAMA & PERINTAH DASAR
// ===============================================================

// /start
bot.start(async (ctx) => {
  const name = ctx.from?.first_name || "Kak";
  const user = getUser(ctx.from?.id);
  const namaStore = global.namaStore || "Stereo Store";

  const welcomeText =
    `ㅤ. 🍃˚  ❝ SELAMAT DATANG « 🍒\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ𖹠‌ Halo *${name}*! Selamat datang di *${namaStore}* (Telegram Version).\n\n` +
    `ㅤ📊 *Status Akun Kamu:*\n` +
    `ㅤ• *ID Telegram* : \`${ctx.from.id}\`\n` +
    `ㅤ• *Role*        : ${user?.role || "Belum Terdaftar"}\n` +
    `ㅤ• *Saldo*       : Rp ${(user?.saldo || 0).toLocaleString("id-ID")}\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤKetik */menu* atau gunakan tombol di bawah untuk menjelajah! 𖹭`;

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback("📜 Menu Utama", "menu_all")],
    [
      Markup.button.callback("🛍️ Cek Produk", "menu_produk"),
      Markup.button.callback("💳 Cek Saldo", "menu_saldo"),
    ],
    [
      Markup.button.callback("🔍 Stalker Game", "menu_stalk"),
      Markup.button.callback("📥 Downloader", "menu_down"),
    ],
    [Markup.button.url("👑 Hubungi Owner", `https://t.me/${global.ownerName || "admin"}`)],
  ]);

  return ctx.reply(welcomeText, { parse_mode: "Markdown", ...keyboard });
});

// /menu atau /help
bot.command(["menu", "help"], async (ctx) => {
  const namaStore = global.namaStore || "Stereo Store";
  const botName = global.botName || "Stereo Bot";
  const user = getUser(ctx.from?.id);

  const menuText =
    `ㅤㅤㅤㅤㅤ 𖹭 \n` +
    `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 \n` +
    `ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽\n` +
    `ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  \n` +
    ` ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗁𝖾𝗅𝗉ㅤ! \n` +
    ` ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}\n` +
    `ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯\n` +
    `ㅤㅤㅤㅤㅤ ㅤ 𖹭\n` +
    `ㅤㅤ ⓘ . ㅤ*bot name :* ${botName.toLowerCase()}\n` +
    `ㅤㅤ ⓘ . ㅤ*user :* ${ctx.from?.first_name || "User"} (\`${ctx.from.id}\`)\n` +
    `ㅤㅤ ⓘ . ㅤ*saldo :* Rp ${(user?.saldo || 0).toLocaleString("id-ID")}\n\n` +
    `ㅤㅤ╭ ╮ㅤ🌻ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗎𝗍𝖺𝗆𝖺* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/produk\` 𓂂 cek kategori & alias produk\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get <kode>\` 𓂂 cek price list produk\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/detail <sku>\` 𓂂 perbandingan harga role\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/daftar [nomor]\` 𓂂 registrasi member baru\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/profil\` / \`/saldo\` 𓂂 cek detail akun & saldo\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/pay\` 𓂂 info pembayaran & qris admin\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/depo <nominal>\` 𓂂 tiket deposit saldo toko\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/bukti <id_tiket>\` 𓂂 kirim bukti transfer\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/tpo <sku> <id> [zone]\` 𓂂 order otomatis QRIS langsung\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/tp <sku> <id> [zone]\` 𓂂 order via saldo\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/cek <invoice>\` 𓂂 cek status transaksi\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/rank\` 𓂂 daftar produk terpopuler\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ🔍ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗌𝗍𝖺𝗅𝗄𝖾𝗋* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkml <id> <zone>\` 𓂂 cek id mobile legends\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkff <id>\` 𓂂 cek id free fire\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkgi <uid>\` 𓂂 stalk genshin impact\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkpubg <id>\` 𓂂 stalk pubg mobile\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkroblox <user>\` 𓂂 stalk profil roblox\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkyt <channel>\` 𓂂 stalk channel youtube\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/stalkig <username>\` 𓂂 stalk profil instagram\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/cekpln <no_meter>\` 𓂂 cek meteran pln\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ📥ㅤ *𝗆𝖾𝗇𝗎ㅤ𝖽𝗈𝗐𝗇𝗅𝗈𝖺𝖽𝖾𝗋* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/tt <link>\` 𓂂 unduh video & audio tiktok\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/ttslide <link>\` 𓂂 unduh foto slide tiktok\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/ig <link>\` 𓂂 unduh reels & feed instagram\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/pin <query/link>\` 𓂂 unduh gambar pinterest\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ🎨ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗄𝗋𝖾𝖺𝗍𝗂𝖿* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/brat <teks>\` 𓂂 buat stiker teks brat\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/bratvid <teks>\` 𓂂 buat video teks animasi brat\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/emojimix <e1> <e2>\` 𓂂 mix 2 emoji jadi stiker\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/toimg\` 𓂂 reply stiker jadi gambar\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ👑ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗈𝗐𝗇𝖾𝗋* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/menuowner\` 𓂂 buka panel owner bot\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •`;

  return ctx.reply(menuText, { parse_mode: "Markdown" });
});

// Action buttons callback listener
bot.action("menu_all", (ctx) => ctx.replyWithMarkdown("Gunakan perintah */menu* untuk melihat seluruh fitur lengkap!"));
bot.action("menu_produk", (ctx) => ctx.replyWithMarkdown("Ketik */produk* untuk melihat daftar alias game & produk!"));
bot.action("menu_saldo", async (ctx) => {
  const user = getUser(ctx.from?.id);
  const saldo = user?.saldo || 0;
  return ctx.replyWithMarkdown(`💵 *Saldo Kamu:* Rp ${saldo.toLocaleString("id-ID")}\nRole: *${user?.role || "BRONZE"}*\n\n_Untuk deposit, ketik:_ \`/depo <nominal>\``);
});
bot.action("menu_stalk", (ctx) => ctx.replyWithMarkdown("📌 *Contoh Stalk:* \n• `/stalkml 12345678 1234`\n• `/stalkff 12345678`\n• `/stalkroblox builderman`"));
bot.action("menu_down", (ctx) => ctx.replyWithMarkdown("📌 *Contoh Downloader:* \n• `/tt https://vt.tiktok.com/xxxx`\n• `/ig https://instagram.com/reel/xxxx`\n• `/pin wallpaper anime`"));

// /ping, /speed, /test
bot.command(["ping", "speed", "test"], async (ctx) => {
  const uptime = runtime(process.uptime());
  const now = Date.now();
  const speed = Math.abs(now - (ctx.message.date * 1000 || now));
  const namaStore = global.namaStore || "Stereo Store";

  const msg =
    `ㅤ. 🍃˚  ❝ STATUS SISTEM TELEGRAM « 🍒\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ𖹠‌ *Store*      : ${namaStore}\n` +
    `ㅤ𖹠‌ *Status*     : 🟢 Online & Siap Pakai\n` +
    `ㅤ𖹠‌ *Kecepatan*  : ${speed} ms\n` +
    `ㅤ𖹠‌ *Uptime*     : ${uptime}\n` +
    `ㅤ𖹠‌ *Waktu Server*: ${moment().tz("Asia/Jakarta").format("HH:mm:ss")} WIB\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ⸙꯭. *Bot Telegram siap melayani 24 jam!* 🚀`;

  return ctx.reply(msg, { parse_mode: "Markdown" });
});

// /owner
bot.command("owner", (ctx) => {
  return ctx.replyWithMarkdown(
    `👑 *Owner Store :* ${global.ownerName || "Lou"}\n` +
      `📞 *WhatsApp :* https://wa.me/${global.nomerOwner || "6287883250738"}\n` +
      `💬 Silakan hubungi jika ada kendala transaksi!`
  );
});

// ===============================================================
// 2. STALKER GAME & AKUN
// ===============================================================

// /stalkml & /cekml
bot.command(["stalkml", "cekml"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) {
    return ctx.replyWithMarkdown(
      `⚠️ *Format Salah!*\n\nContoh penggunaan:\n\`/stalkml 12345678 1234\``
    );
  }

  const msgWait = await ctx.reply("🔍 _Mengecek ID Mobile Legends..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkml(args[0], args[1]);
    if (res && res.status === 200 && res.nickname) {
      const text =
        `ㅤ. 🍃˚  ❝ HASIL STALK MLBB « 🍒\n` +
        `ㅤㅤ────────────────────\n` +
        `ㅤ𖹠‌ *Nickname*  : \`${res.nickname}\`\n` +
        `ㅤ𖹠‌ *User ID*   : \`${res.id}\`\n` +
        `ㅤ𖹠‌ *Zone ID*   : \`${res.zoneId}\`\n` +
        `ㅤㅤ────────────────────\n` +
        `ㅤ✅ _Data akun valid dan terverifikasi!_ 𖹭`;
      return ctx.reply(text, { parse_mode: "Markdown" });
    } else {
      return ctx.reply(`❌ User ID atau Server ID tidak ditemukan.`);
    }
  } catch (err) {
    return ctx.reply(`❌ Gagal mengambil data: ${err.message}`);
  }
});

// /stalkff & /cekff
bot.command(["stalkff", "cekff"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) {
    return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\n\nContoh: \`/stalkff 12345678\``);
  }

  await ctx.reply("🔍 _Mengecek ID Free Fire..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkff(args[0]);
    if (res && res.status === 200 && res.nickname) {
      const text =
        `ㅤ. 🍃˚  ❝ HASIL STALK FREE FIRE « 🍒\n` +
        `ㅤㅤ────────────────────\n` +
        `ㅤ𖹠‌ *Nickname* : \`${res.nickname}\`\n` +
        `ㅤ𖹠‌ *User ID*  : \`${res.id}\`\n` +
        `ㅤㅤ────────────────────\n` +
        `ㅤ✅ _Data akun valid dan terverifikasi!_ 𖹭`;
      return ctx.reply(text, { parse_mode: "Markdown" });
    } else {
      return ctx.reply(`❌ User ID Free Fire tidak ditemukan.`);
    }
  } catch (err) {
    return ctx.reply(`❌ Gagal mengambil data: ${err.message}`);
  }
});

// /stalkgi & /cekgi
bot.command(["stalkgi", "cekgi"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/stalkgi 800123456\``);

  await ctx.reply("🔍 _Mengecek UID Genshin Impact..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkGenshin(args[0]);
    if (res && res.status === 200 && res.nickname) {
      return ctx.replyWithMarkdown(
        `🎮 *Genshin Impact Account*\n• Nickname: \`${res.nickname}\`\n• UID: \`${res.id}\``
      );
    }
    return ctx.reply(`❌ UID tidak ditemukan.`);
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /stalkpubg & /cekpubg
bot.command(["stalkpubg", "cekpubg"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/stalkpubg 512345678\``);

  await ctx.reply("🔍 _Mengecek ID PUBG Mobile..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkPubg(args[0]);
    if (res && res.status === 200 && res.nickname) {
      return ctx.replyWithMarkdown(
        `🎮 *PUBG Mobile Account*\n• Nickname: \`${res.nickname}\`\n• ID: \`${res.id}\``
      );
    }
    return ctx.reply(`❌ ID PUBG tidak ditemukan.`);
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /stalkroblox
bot.command(["stalkroblox", "cekroblox"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/stalkroblox builderman\``);

  await ctx.reply("🔍 _Mengecek akun Roblox..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkRoblox(args[0]);
    if (res && res.status === 200) {
      const text =
        `🟥 *ROBLOX PROFILE*\n\n` +
        `• Username: \`${res.username}\`\n` +
        `• Display Name: \`${res.displayName}\`\n` +
        `• User ID: \`${res.id}\`\n` +
        `• Bio: ${res.description || "-"}\n` +
        `• Created: ${res.created ? new Date(res.created).toLocaleDateString("id-ID") : "-"}\n` +
        `• Banned: ${res.isBanned ? "Ya ❌" : "Tidak ✅"}`;

      if (res.avatarUrl) {
        return ctx.replyWithPhoto({ url: res.avatarUrl }, { caption: text, parse_mode: "Markdown" });
      }
      return ctx.reply(text, { parse_mode: "Markdown" });
    }
    return ctx.reply(`❌ Akun Roblox "${args[0]}" tidak ditemukan.`);
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /stalkyt & /ytstalk
bot.command(["stalkyt", "ytstalk", "stalkyoutube"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/stalkyt MrBeast\``);

  await ctx.reply("🔍 _Mengecek channel YouTube..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkYouTube(args.join(" "));
    if (res && res.status === 200) {
      const text =
        `📺 *YOUTUBE CHANNEL DATA*\n\n` +
        `• Channel: *${res.channelTitle}*\n` +
        `• Subscribers: *${res.subscribers}*\n` +
        `• Total Videos: *${res.videoCount}*\n` +
        `• Views: *${res.viewCount}*\n` +
        `• Link: ${res.channelUrl}`;

      if (res.avatarUrl) {
        return ctx.replyWithPhoto({ url: res.avatarUrl }, { caption: text, parse_mode: "Markdown" });
      }
      return ctx.reply(text, { parse_mode: "Markdown" });
    }
    return ctx.reply(`❌ Channel tidak ditemukan.`);
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /stalkig & /igstalk
bot.command(["stalkig", "igstalk"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/stalkig instagram\``);

  await ctx.reply("🔍 _Mengecek profil Instagram..._", { parse_mode: "Markdown" });
  try {
    const res = await stalkInstagram(args[0].replace("@", ""));
    if (res && res.status === 200) {
      const text =
        `📸 *INSTAGRAM PROFILE*\n\n` +
        `• Username: *${res.username}*\n` +
        `• Full Name: *${res.fullName}*\n` +
        `• Followers: *${res.followers}*\n` +
        `• Following: *${res.following}*\n` +
        `• Posts: *${res.posts}*\n` +
        `• Verified: *${res.isVerified}*\n` +
        `• Bio: ${res.bio}`;

      if (res.avatarUrl) {
        return ctx.replyWithPhoto({ url: res.avatarUrl }, { caption: text, parse_mode: "Markdown" });
      }
      return ctx.reply(text, { parse_mode: "Markdown" });
    }
    return ctx.reply(`❌ Akun tidak ditemukan.`);
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// ===============================================================
// 3. MEDIA DOWNLOADER
// ===============================================================

// /tt & /tiktok
bot.command(["tt", "tiktok"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) {
    return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/tt https://vt.tiktok.com/xxxx\``);
  }

  await ctx.reply("⏳ _Mengunduh video TikTok tanpa watermark..._", { parse_mode: "Markdown" });
  try {
    const res = await downloadTikTok(args[0]);
    if (res && res.status === 200 && res.videoUrl) {
      return ctx.replyWithVideo(
        { url: res.videoUrl },
        { caption: `🎵 *${res.title}*\n👤 Oleh: *${res.author}*\n\n_Downloaded via Stereo Bot_` }
      );
    } else if (res && res.images && res.images.length > 0) {
      // Jika berupa slide foto
      const media = res.images.slice(0, 10).map((img) => ({ type: "photo", media: img }));
      return ctx.replyWithMediaGroup(media);
    }
    return ctx.reply(res?.msg || "❌ Gagal mengunduh video TikTok.");
  } catch (e) {
    return ctx.reply(`❌ Gagal: ${e.message}`);
  }
});

// /ttslide
bot.command(["ttslide", "ttfoto"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/ttslide https://vt.tiktok.com/xxxx\``);

  await ctx.reply("⏳ _Mengambil slide foto TikTok..._", { parse_mode: "Markdown" });
  try {
    const res = await downloadTikTok(args[0]);
    if (res && res.images && res.images.length > 0) {
      const media = res.images.slice(0, 10).map((img) => ({ type: "photo", media: img }));
      return ctx.replyWithMediaGroup(media);
    }
    return ctx.reply("❌ Tidak ada foto slide pada tautan tersebut.");
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /ig & /instagram
bot.command(["ig", "instagram"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/ig https://www.instagram.com/reel/xxxx\``);

  await ctx.reply("⏳ _Mengunduh media Instagram..._", { parse_mode: "Markdown" });
  try {
    const res = await downloadInstagram(args[0]);
    if (res && res.status === 200 && res.media && res.media.length > 0) {
      const item = res.media[0];
      if (item.type === "video") {
        return ctx.replyWithVideo({ url: item.url }, { caption: "Nih video Instagramnya kak! ✨" });
      } else {
        return ctx.replyWithPhoto({ url: item.url }, { caption: "Nih foto Instagramnya kak! ✨" });
      }
    }
    return ctx.reply("❌ Gagal mengunduh dari Instagram. Pastikan akun tidak privat.");
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /pin & /pinterest
bot.command(["pin", "pinterest"], async (ctx) => {
  const query = ctx.message.text.split(" ").slice(1).join(" ");
  if (!query) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh:\n• \`/pin wallpaper aesthetic\`\n• \`/pin https://pin.it/xxxx\``);

  if (query.startsWith("http")) {
    await ctx.reply("⏳ _Mengunduh media Pinterest..._", { parse_mode: "Markdown" });
    try {
      const res = await downloadPinterest(query);
      if (res && res.status === 200) {
        if (res.type === "video") return ctx.replyWithVideo({ url: res.url });
        return ctx.replyWithPhoto({ url: res.url });
      }
      return ctx.reply("❌ Media tidak ditemukan.");
    } catch (e) {
      return ctx.reply(`❌ Error: ${e.message}`);
    }
  } else {
    await ctx.reply(`🔍 _Mencari gambar Pinterest: "${query}"..._`, { parse_mode: "Markdown" });
    try {
      const res = await searchPinterest(query);
      if (res && res.status === 200 && res.images && res.images.length > 0) {
        const randomImg = res.images[Math.floor(Math.random() * res.images.length)];
        return ctx.replyWithPhoto({ url: randomImg }, { caption: `📌 *Hasil Pinterest:* ${query}`, parse_mode: "Markdown" });
      }
      return ctx.reply("❌ Tidak ditemukan gambar untuk pencarian tersebut.");
    } catch (e) {
      return ctx.reply(`❌ Error: ${e.message}`);
    }
  }
});

// ===============================================================
// 4. KREATIF & TOOLS
// ===============================================================

// /brat
bot.command("brat", async (ctx) => {
  const text = ctx.message.text.split(" ").slice(1).join(" ");
  if (!text) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/brat halo kamu\``);

  await ctx.reply("⏳ _Membuat stiker brat..._", { parse_mode: "Markdown" });
  try {
    const res = await generateBrat(text);
    if (res && res.status === 200 && res.buffer) {
      return ctx.replyWithPhoto({ source: res.buffer });
    }
    return ctx.reply("❌ Gagal membuat brat.");
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /bratvid
bot.command("bratvid", async (ctx) => {
  const text = ctx.message.text.split(" ").slice(1).join(" ");
  if (!text) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/bratvid halo kamu\``);

  await ctx.reply("⏳ _Membuat animasi brat..._", { parse_mode: "Markdown" });
  try {
    const res = await generateBratVid(text);
    if (res && res.status === 200 && res.buffer) {
      return ctx.replyWithVideo({ source: res.buffer });
    }
    return ctx.reply("❌ Gagal membuat brat video.");
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /emojimix
bot.command("emojimix", async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/emojimix 😎 😭\``);

  try {
    const res = await generateEmojimix(args[0], args[1]);
    if (res && res.status === 200 && res.buffer) {
      return ctx.replyWithPhoto({ source: res.buffer });
    }
    return ctx.reply("❌ Kombinasi emoji tidak didukung oleh Emoji Kitchen.");
  } catch (e) {
    return ctx.reply(`❌ Error: ${e.message}`);
  }
});

// /toimg (Reply stiker)
bot.command("toimg", async (ctx) => {
  const replyMsg = ctx.message?.reply_to_message;
  if (!replyMsg || !replyMsg.sticker) {
    return ctx.reply("⚠️ Balas sebuah stiker dengan perintah `/toimg` untuk mengubahnya jadi gambar!");
  }

  try {
    const fileId = replyMsg.sticker.file_id;
    const fileLink = await ctx.telegram.getFileLink(fileId);
    const buf = await getBuffer(fileLink.href);
    const converted = await stickerToImage(buf);
    return ctx.replyWithPhoto({ source: converted }, { caption: "Nih gambarnya kak!" });
  } catch (e) {
    return ctx.reply(`❌ Gagal mengubah stiker: ${e.message}`);
  }
});

// ===============================================================
// 5. PRODUK, TOPUP & TRANSAKSI STORE
// ===============================================================

// /produk & /lpo
bot.command(["produk", "lpo"], (ctx) => {
  const namaStore = global.namaStore || "Stereo Store";
  const text =
    `ㅤㅤㅤㅤㅤ 𖹭 \n` +
    `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 \n` +
    `ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽\n` +
    `ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  \n` +
    ` ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗉𝗋𝗈𝖽𝗎𝗄ㅤ! \n` +
    ` ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}\n` +
    `ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯\n` +
    `ㅤㅤㅤㅤㅤ ㅤ 𖹭\n` +
    `ㅤㅤ𓂂 𝗌𝗂𝗅𝖺𝗁𝗄𝖺𝗇 𝗄𝖾𝗍𝗂𝗄 𝗄𝗈𝖽𝖾 𝖽𝗂 𝖻𝖺𝗐𝖺𝗁 𝗎𝗇𝗍𝗎𝗄 𝗆𝖾𝗇𝖺𝗆𝗉𝗂𝗅𝗄𝖺𝗇 𝗁𝖺𝗋𝗀𝖺\n` +
    `ㅤㅤ📌 𝖼𝗈𝗇𝗍𝗈𝗁 ⦂ \`/get mlid\`\n\n` +
    `ㅤㅤ╭ ╮ㅤ🔥ㅤ *𝗉𝗋𝗈𝗆𝗈ㅤ𝖽𝗂𝗌𝗄𝗈𝗇ㅤ𝖿𝗅𝖺𝗌𝗁ㅤ𝗌𝖺𝗅𝖾* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get mlidp\` 𓂂 mlbb indonesia promo 🏷️\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ffp\` 𓂂 free fire promo 🏷️\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ffmp\` 𓂂 free fire max promo 🏷️\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ🎮ㅤ *𝗆𝗈𝖻𝗂𝗅𝖾ㅤ𝗅𝖾𝗀𝖾𝗇𝖽𝗌* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get mlid\` 𓂂 mlbb indonesia\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get mlbr\` 𓂂 mlbb brazil\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get mlg\` 𓂂 mlbb global\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get mlmy\` 𓂂 mlbb malaysia\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get mlph\` 𓂂 mlbb filipina\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ🎯ㅤ *𝖿𝗋𝖾𝖾ㅤ𝖿𝗂𝗋𝖾* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ff\` 𓂂 free fire\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ffm\` 𓂂 free fire max\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ffmy\` 𓂂 free fire malaysia\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ🕹️ㅤ *𝗀𝖺𝗆𝖾ㅤ𝗅𝖺𝗂𝗇* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get pubg\` 𓂂 pubg mobile\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get gi\` 𓂂 genshin impact\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get hsr\` 𓂂 honkai star rail\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get vl\` 𓂂 valorant\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get aov\` 𓂂 arena of valor\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ss\` 𓂂 super sus\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get codm\` 𓂂 call of duty\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n` +
    `ㅤㅤ╭ ╮ㅤ⚡ㅤ *𝗉𝗎𝗅𝗌𝖺，𝖽𝖺𝗍𝖺ㅤ&ㅤ𝖾-𝗆𝗈𝗇𝖾𝗒* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get pln\` 𓂂 token pln\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ptl\` 𓂂 pulsa tsel\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get pis\` 𓂂 pulsa indosat\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get pax\` 𓂂 pulsa axis\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get dna\` 𓂂 dana\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get gpy\` 𓂂 gopay\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/get ovo\` 𓂂 ovo\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •`;

  return ctx.reply(text, { parse_mode: "Markdown" });
});

// /get & /show (Cek Price List)
bot.command(["get", "show"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) {
    return ctx.replyWithMarkdown(`⚠️ *Format Salah!*\nContoh: \`/get mlid\` atau \`/get ff\``);
  }

  let productData = [];
  try {
    productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
  } catch (_) {
    return ctx.reply("❌ Gagal membaca database produk.");
  }

  let aliasKey = args[0].toLowerCase();
  let aliasConfig = aliasMap[aliasKey];

  if (!aliasConfig && aliasKey.endsWith("p")) {
    const baseKey = aliasKey.slice(0, -1);
    if (aliasMap[baseKey]) {
      aliasConfig = { ...aliasMap[baseKey], isPromo: true, appendSuffix: "p" };
    }
  }

  if (!aliasConfig) {
    return ctx.reply(`❌ Kode produk "${aliasKey}" tidak ditemukan. Ketik /produk untuk melihat daftar alias.`);
  }

  const { category, brand, type, types, isPromo, appendSuffix } = aliasConfig;
  const requestedCategory = category.toUpperCase();
  const requestedBrand = brand.toUpperCase();

  let matchingProducts = productData.filter(
    (item) =>
      item.brand &&
      item.brand.toUpperCase() === requestedBrand &&
      item.category &&
      item.category.toUpperCase() === requestedCategory &&
      (types ? types.includes(item.type) : item.type && item.type.toUpperCase() === type.toUpperCase())
  );

  if (matchingProducts.length === 0) {
    return ctx.reply(`⚠️ Tidak ada produk untuk kode "${aliasKey}".`);
  }

  matchingProducts.sort((a, b) => (a.price || 0) - (b.price || 0));

  const user = getUser(ctx.from?.id);
  const isOwner = checkIsOwner(ctx);
  const userRole = isOwner ? "OWNER" : (user?.role || "BRONZE");

  let formatted =
    `ㅤㅤ╭ ╮ㅤ🛍️ㅤ *𝖽𝖾𝗍𝖺𝗂𝗅ㅤ𝗉𝗋𝗈𝖽𝗎𝗄* ㅤ︲\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗉𝗋𝗈𝖽𝗎𝗄 :* ${requestedBrand.toLowerCase()} ${isPromo ? "🔥 (PROMO)" : ""}\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗍𝗂𝗉𝖾 :* ${isPromo ? "🏷️ DISKON FLASH SALE" : userRole}\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/tpo\` 𓂂 order otomatis QRIS langsung\n` +
    `ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`/tp\` 𓂂 order pakai saldo\n` +
    `ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n`;

  matchingProducts.forEach((product) => {
    const originalPrice = parseFloat(product.price);
    let markup = global.marginBronze || 0.017;

    if (isPromo) {
      markup = global.marginPromo || 0.005;
    } else {
      if (userRole === "GOLD") markup = global.marginGold || 0.01;
      else if (userRole === "SILVER") markup = global.marginSilver || 0.013;
      else if (userRole === "OWNER") markup = global.marginOwner || 0.0175;
    }

    const price = Math.ceil(originalPrice * (1 + markup));
    const status = product.seller_product_status && product.buyer_product_status ? "✅ ready" : "❌ gangguan";
    const sku = appendSuffix ? `${product.buyer_sku_code.toLowerCase()}${appendSuffix}` : product.buyer_sku_code;

    formatted +=
      `ㅤㅤ╭ ╮ㅤ📦ㅤ \`${sku}\`\n` +
      `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *${product.product_name}*\n` +
      `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *Harga :* Rp ${price.toLocaleString("id-ID")}${isPromo ? " 🏷️" : ""}\n` +
      `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *Status :* ${status}\n` +
      `ㅤㅤ╰ ╯\n\n`;
  });

  return ctx.reply(formatted, { parse_mode: "Markdown" });
});

// /daftar (Registrasi / Link Nomor WhatsApp)
bot.command("daftar", (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  const teleId = String(ctx.from?.id);
  const existing = getUser(teleId);

  const inputPhone = args[0] ? args[0].replace(/[^0-9]/g, "") : "";

  if (existing) {
    if (inputPhone) {
      setUser(teleId, { nomor: inputPhone });
      return ctx.replyWithMarkdown(`✅ Akun Telegram kamu berhasil ditautkan ke nomor WhatsApp: *${inputPhone}*! Saldo kamu kini sinkron.`);
    }
    return ctx.replyWithMarkdown(`ℹ️ Kamu sudah terdaftar!\n• ID: \`${teleId}\`\n• Saldo: Rp ${(existing.saldo || 0).toLocaleString("id-ID")}\n• Role: *${existing.role || "BRONZE"}*`);
  }

  setUser(teleId, {
    nomor: inputPhone || teleId,
    saldo: 0,
    role: "BRONZE",
  });

  const msg =
    `🎉 *Pendaftaran Berhasil!*\n\n` +
    `• ID Telegram: \`${teleId}\`\n` +
    `• Nomor HP: *${inputPhone || "Belum ditautkan"}*\n` +
    `• Role: *BRONZE*\n` +
    `• Saldo Awal: *Rp 0*\n\n` +
    `_Tips: Ketik \`/daftar <nomor_wa>\` jika ingin menautkan akun WhatsApp kamu agar saldo tersinkronisasi!_`;

  return ctx.replyWithMarkdown(msg);
});

// /profil, /saldo, /me
bot.command(["profil", "saldo", "me"], (ctx) => {
  const teleId = String(ctx.from?.id);
  const user = getUser(teleId);
  const isOwner = checkIsOwner(ctx);

  const saldo = user?.saldo || 0;
  const role = isOwner ? "OWNER 👑" : (user?.role || "BRONZE");

  const text =
    `ㅤ. 🍃˚  ❝ PROFIL AKUN « 🍒\n` +
    `ㅤㅤ───────────────\n` +
    `ㅤ𖹠‌ *Nama*     : ${ctx.from?.first_name || "User"}\n` +
    `ㅤ𖹠‌ *ID Tele*  : \`${teleId}\`\n` +
    `ㅤ𖹠‌ *Nomor HP* : ${user?.nomor || "-"}\n` +
    `ㅤ𖹠‌ *Saldo*    : Rp ${saldo.toLocaleString("id-ID")}\n` +
    `ㅤ𖹠‌ *Role*     : ${role}\n` +
    `ㅤㅤ───────────────\n` +
    `_Untuk isi saldo toko, ketik:_ \`/depo <nominal>\` 𖹭`;

  return ctx.reply(text, { parse_mode: "Markdown" });
});

// /pay & /payment
bot.command(["pay", "payment"], (ctx) => {
  const namaStore = global.namaStore || "Stereo Store";
  const linkQRIS = global.linkQRIS || "https://i.ibb.co/d0xfG6WK/undefined.jpg";

  const text =
    `ㅤ. 🍃˚  ❝ METODE PEMBAYARAN « 🍒\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ𖹠‌ *QRIS All Payment* (Scan QRIS di bawah - No Fee)\n` +
    `ㅤ𖹠‌ *DANA / GoPay / ShopeePay :* 0812 1646 3462 (zahra z s)\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ📌 _Setelah transfer, ketik \`/bukti <id_tiket>\` sambil melampirkan foto struk!_ 𖹭`;

  return ctx.replyWithPhoto({ url: linkQRIS }, { caption: text, parse_mode: "Markdown" });
});

// /depo & /deposit
bot.command(["depo", "deposit"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  const nominal = parseInt(args[0]);

  if (!nominal || isNaN(nominal) || nominal < 1000) {
    return ctx.replyWithMarkdown(
      `⚠️ *Format Salah!*\n\nContoh: \`/depo 20000\`\n_Minimal deposit Rp 1.000 (hanya angka)._`
    );
  }

  const teleId = String(ctx.from?.id);
  const user = getUser(teleId);
  if (!user && !checkIsOwner(ctx)) {
    return ctx.replyWithMarkdown("⚠️ Kamu belum terdaftar! Ketik */daftar* terlebih dahulu.");
  }

  const randomId = Math.floor(10000 + Math.random() * 90000);
  const ticketId = `DEP-${randomId}`;

  const depoData = {
    id: ticketId,
    member: user?.nomor || teleId,
    teleId: teleId,
    nominal: nominal,
    status: "pending",
    tanggal: new Date().toISOString(),
  };

  const filePath = path.join(__dirname, "db", "riwayatdepo.json");
  let riwayatDepo = [];
  try {
    if (fs.existsSync(filePath)) riwayatDepo = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (_) {}
  riwayatDepo.push(depoData);
  fs.writeFileSync(filePath, JSON.stringify(riwayatDepo, null, 2));

  const linkQRIS = global.linkQRIS || "https://i.ibb.co/d0xfG6WK/undefined.jpg";
  const msg =
    `ㅤ. 🍃˚  ❝ TIKET DEPOSIT SALDO « 🍒\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ𖹠‌ *ID Tiket* : \`${ticketId}\`\n` +
    `ㅤ𖹠‌ *Nominal*  : Rp ${nominal.toLocaleString("id-ID")}\n` +
    `ㅤ𖹠‌ *Status*   : Menunggu Pembayaran ⏳\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ✎ *Instruksi:*\n` +
    `ㅤ1. Transfer tepat *Rp ${nominal.toLocaleString("id-ID")}* ke QRIS di bawah atau E-Wallet Admin.\n` +
    `ㅤ2. Kirim bukti struk dengan caption: \`/bukti ${ticketId}\`\n` +
    `ㅤ3. Saldo akan otomatis masuk setelah diverifikasi! 𖹭`;

  return ctx.replyWithPhoto({ url: linkQRIS }, { caption: msg, parse_mode: "Markdown" });
});

// /bukti (Konfirmasi deposit)
bot.command("bukti", async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  const idDeposit = args[0] ? args[0].trim().toUpperCase() : null;

  if (!idDeposit) {
    return ctx.replyWithMarkdown("⚠️ *Format Salah!*\nKirim foto bukti struk dengan caption: `/bukti DEP-12345`");
  }

  const filePath = path.join(__dirname, "db", "riwayatdepo.json");
  let riwayatDepo = [];
  try {
    if (fs.existsSync(filePath)) riwayatDepo = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (_) {}

  const deposit = riwayatDepo.find((item) => String(item.id).toUpperCase() === idDeposit);
  if (!deposit) {
    return ctx.reply(`❌ ID Tiket "${idDeposit}" tidak ditemukan.`);
  }

  return ctx.replyWithMarkdown(
    `✅ Bukti transfer untuk tiket *\`${idDeposit}\`* telah diterima dan diteruskan ke Owner. Mohon tunggu konfirmasi admin! ✨`
  );
});

// /tpo (Topup Otomatis Direct QRIS)
bot.command("tpo", async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) {
    return ctx.replyWithMarkdown(
      `ㅤ. 🍃˚  ❝ FORMAT ORDER DIRECT QRIS « 🍒\n` +
      `ㅤㅤ────────────────────\n` +
      `ㅤ✎ *Free Fire :* \`/tpo FF50 12345678\`\n` +
      `ㅤ✎ *Mobile Legends :* \`/tpo 86DM 12345678 1234\`\n` +
      `ㅤ✎ *Lainnya :* \`/tpo TSEL5 085237859745\` 𖹭`
    );
  }

  const sku = args[0].trim();
  let customer_no = args[1];
  let nickname = null;

  const isML = /^ml/i.test(sku) || /dm$/i.test(sku) || sku.toLowerCase().includes("wdp");
  const isFF = /^ff/i.test(sku);

  if (isML) {
    if (args.length < 3) return ctx.replyWithMarkdown("⚠️ *Untuk MLBB, masukkan Zone ID!*\nContoh: `/tpo 86DM 12345678 1234`");
    customer_no = `${args[1]}${args[2]}`;
    const stalk = await stalkml(args[1], args[2]);
    if (stalk && stalk.nickname) nickname = stalk.nickname;
  } else if (isFF) {
    const stalk = await stalkff(args[1]);
    if (stalk && stalk.nickname) nickname = stalk.nickname;
  }

  let productData = [];
  try {
    productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
  } catch (_) {
    return ctx.reply("❌ Gagal membaca database produk.");
  }

  let product = productData.find((p) => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === sku.toLowerCase());
  let isPromo = false;

  if (!product && sku.toLowerCase().endsWith("p")) {
    const real = sku.slice(0, -1);
    product = productData.find((p) => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === real.toLowerCase());
    if (product) isPromo = true;
  }

  if (!product) return ctx.reply(`❌ Produk SKU "${sku}" tidak ditemukan di database.`);

  const originalPrice = parseFloat(product.price);
  const user = getUser(ctx.from?.id);
  const isOwner = checkIsOwner(ctx);
  const role = isOwner ? "OWNER" : (user?.role || "BRONZE");

  let markup = global.marginBronze || 0.017;
  if (isPromo) markup = global.marginPromo || 0.005;
  else if (role === "GOLD") markup = global.marginGold || 0.01;
  else if (role === "SILVER") markup = global.marginSilver || 0.013;

  const finalAmount = Math.ceil(originalPrice * (1 + markup));
  const ref_id = generateUniqueRefID("SST");

  await ctx.reply("⏳ _Membuat QRIS pembayaran otomatis..._", { parse_mode: "Markdown" });

  let qrBuffer = null;
  const gateway = (global.paymentGateway || "pakasir").toLowerCase();

  if (gateway === "pakasir" && global.pakasirSlug && global.pakasirApiKey) {
    try {
      const { PakasirQRIS } = require("./lib/pakasir.js");
      const pak = new PakasirQRIS({ slug: global.pakasirSlug, apikey: global.pakasirApiKey });
      const res = await pak.createAPIQRIS(ref_id, finalAmount);
      if (res && res.payment_number) {
        qrBuffer = await QRCode.toBuffer(res.payment_number, { scale: 8 });
      }
    } catch (e) {
      console.error("Pakasir error:", e.message);
    }
  }

  if (!qrBuffer) {
    // Fallback QRIS dinamis via linkQRIS
    const staticQR = global.linkQRIS || "https://i.ibb.co/d0xfG6WK/undefined.jpg";
    const capt =
      `ㅤ. 🍃˚  ❝ TIKET PEMBAYARAN QRIS « 🍒\n` +
      `ㅤㅤ────────────────────\n` +
      `ㅤ𖹠‌ *Invoice*    : \`${ref_id}\`\n` +
      `ㅤ𖹠‌ *Produk*     : ${product.product_name}\n` +
      `ㅤ𖹠‌ *Tujuan*     : \`${customer_no}\`\n` +
      `ㅤ𖹠‌ *Nickname*   : ${nickname || "Valid"}\n` +
      `ㅤ𖹠‌ *Total Bayar*: Rp ${finalAmount.toLocaleString("id-ID")}\n` +
      `ㅤㅤ────────────────────\n` +
      `ㅤSilakan scan QRIS di atas untuk menyelesaikan pesanan! 𖹭`;

    return ctx.replyWithPhoto({ url: staticQR }, { caption: capt, parse_mode: "Markdown" });
  }

  const qrisCapt =
    `ㅤ. 🍃˚  ❝ PEMBAYARAN QRIS OTOMATIS « 🍒\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ𖹠‌ *Invoice*    : \`${ref_id}\`\n` +
    `ㅤ𖹠‌ *Produk*     : ${product.product_name}\n` +
    `ㅤ𖹠‌ *Tujuan*     : \`${customer_no}\`\n` +
    `ㅤ𖹠‌ *Nickname*   : ${nickname || "Valid"}\n` +
    `ㅤ𖹠‌ *Total Bayar*: Rp ${finalAmount.toLocaleString("id-ID")}\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤScan QRIS di atas dengan aplikasi E-Wallet atau M-Banking apapun! 𖹭`;

  return ctx.replyWithPhoto({ source: qrBuffer }, { caption: qrisCapt, parse_mode: "Markdown" });
});

// /tp & /order (Order via Saldo Akun dengan Tombol Konfirmasi)
bot.command(["tp", "order"], async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) {
    return ctx.replyWithMarkdown(
      `ㅤ. 🍃˚  ❝ FORMAT ORDER VIA SALDO « 🍒\n` +
      `ㅤㅤ────────────────────\n` +
      `ㅤ✎ *Free Fire :* \`/tp FF50 12345678\`\n` +
      `ㅤ✎ *Mobile Legends :* \`/tp 86DM 12345678 1234\`\n` +
      `ㅤ✎ *Lainnya :* \`/tp TSEL5 085237859745\` 𖹭`
    );
  }

  const teleId = String(ctx.from?.id);
  const user = getUser(teleId);
  const isOwner = checkIsOwner(ctx);

  if (!user && !isOwner) {
    return ctx.replyWithMarkdown("⚠️ Kamu belum terdaftar! Ketik */daftar* untuk mendaftar akun gratis.");
  }

  const sku = args[0].trim();
  let customer_no = args[1];
  let nickname = null;

  const isML = /^ml/i.test(sku) || /dm$/i.test(sku) || sku.toLowerCase().includes("wdp");
  const isFF = /^ff/i.test(sku);

  if (isML) {
    if (args.length < 3) return ctx.replyWithMarkdown("⚠️ *Untuk MLBB, masukkan Zone ID!*\nContoh: `/tp 86DM 12345678 1234`");
    customer_no = `${args[1]}${args[2]}`;
    const stalk = await stalkml(args[1], args[2]);
    if (stalk && stalk.nickname) nickname = stalk.nickname;
  } else if (isFF) {
    const stalk = await stalkff(args[1]);
    if (stalk && stalk.nickname) nickname = stalk.nickname;
  }

  let productData = [];
  try {
    productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
  } catch (_) {
    return ctx.reply("❌ Gagal membaca database produk.");
  }

  let product = productData.find((p) => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === sku.toLowerCase());
  let isPromo = false;

  if (!product && sku.toLowerCase().endsWith("p")) {
    const real = sku.slice(0, -1);
    product = productData.find((p) => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === real.toLowerCase());
    if (product) isPromo = true;
  }

  if (!product) return ctx.reply(`❌ Produk SKU "${sku}" tidak ditemukan di database.`);

  const originalPrice = parseFloat(product.price);
  const role = isOwner ? "OWNER" : (user?.role || "BRONZE");

  let markup = global.marginBronze || 0.017;
  if (isPromo) markup = global.marginPromo || 0.005;
  else if (role === "GOLD") markup = global.marginGold || 0.01;
  else if (role === "SILVER") markup = global.marginSilver || 0.013;

  const finalAmount = Math.ceil(originalPrice * (1 + markup));
  const saldoUser = user?.saldo || 0;

  if (saldoUser < finalAmount && !isOwner) {
    return ctx.replyWithMarkdown(
      `❌ *Saldo Tidak Mencukupi!*\n\n` +
      `💵 *Saldo Kamu:* Rp ${saldoUser.toLocaleString("id-ID")}\n` +
      `🏷️ *Total Harga:* Rp ${finalAmount.toLocaleString("id-ID")}\n\n` +
      `_Ketik \`/depo ${finalAmount - saldoUser}\` untuk mengisi saldo._`
    );
  }

  // Simpan Sesi Order
  const sessionId = `${teleId}_order`;
  pendingOrders.set(sessionId, {
    teleId,
    sku: product.buyer_sku_code,
    customer_no,
    nickname,
    product,
    originalPrice,
    finalAmount,
    createdAt: Date.now(),
  });

  const confirmMsg =
    `ㅤ. 🍃˚  ❝ KONFIRMASI PESANAN « 🍒\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤ𖹠‌ *Produk*    : ${product.product_name}\n` +
    `ㅤ𖹠‌ *Kode SKU*  : \`${product.buyer_sku_code}\`\n` +
    `ㅤ𖹠‌ *Tujuan*    : \`${customer_no}\`\n` +
    `ㅤ𖹠‌ *Nickname*  : ${nickname || "Valid"}\n` +
    `ㅤ𖹠‌ *Total Bayar*: Rp ${finalAmount.toLocaleString("id-ID")}\n` +
    `ㅤ𖹠‌ *Saldo Kamu* : Rp ${saldoUser.toLocaleString("id-ID")}\n` +
    `ㅤㅤ────────────────────\n` +
    `ㅤPilih konfirmasi di bawah ini: 𖹭`;

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback("✅ Ya, Proses Sekarang", `order_confirm_${teleId}`),
      Markup.button.callback("❌ Batalkan", `order_cancel_${teleId}`),
    ],
  ]);

  return ctx.reply(confirmMsg, { parse_mode: "Markdown", ...keyboard });
});

// Listener Callback Button Konfirmasi Order
bot.action(/order_confirm_(.+)/, async (ctx) => {
  const teleId = ctx.match[1];
  if (String(ctx.from?.id) !== teleId) return ctx.answerCbQuery("Bukan sesi order kamu!");

  const sessionId = `${teleId}_order`;
  const session = pendingOrders.get(sessionId);
  if (!session) return ctx.reply("⏱️ Sesi order telah kadaluarsa. Silakan ketik order ulang.");

  pendingOrders.delete(sessionId);
  await ctx.answerCbQuery("Memproses pesanan...");

  const user = getUser(teleId);
  const isOwner = checkIsOwner(ctx);

  // Potong Saldo
  if (!isOwner && user) {
    setUser(teleId, { saldo: (user.saldo || 0) - session.finalAmount });
  }

  const ref_id = generateUniqueRefID("SST");
  const signature = crypto
    .createHash("md5")
    .update(global.username + global.apiKey + ref_id)
    .digest("hex");

  const config = {
    username: global.username,
    buyer_sku_code: session.sku,
    customer_no: session.customer_no,
    ref_id: ref_id,
    sign: signature,
  };

  try {
    const res = await axios.post("https://api.digiflazz.com/v1/transaction", config, { timeout: 35000 });
    const data = res.data?.data;
    const status = data?.status || "Proses";

    // Catat ke db/trx.json
    let trx = [];
    try {
      if (fs.existsSync("./db/trx.json")) trx = JSON.parse(fs.readFileSync("./db/trx.json", "utf8"));
    } catch (_) {}

    trx.unshift({
      nomor: user?.nomor || teleId,
      teleId: teleId,
      status: status,
      invoice: ref_id,
      item: session.product.product_name,
      rc: data?.rc || "00",
      tujuan: session.customer_no,
      harga: session.finalAmount,
      sn: data?.sn || "Sedang diproses provider",
      waktu: `${moment().tz("Asia/Jakarta").format("HH:mm:ss")} WIB`,
    });
    fs.writeFileSync("./db/trx.json", JSON.stringify(trx, null, 2));

    const successMsg =
      `🎉 *TRANSAKSI BERHASIL DIPROSES*\n\n` +
      `🧾 *Invoice* : \`${ref_id}\`\n` +
      `📦 *Produk*  : ${session.product.product_name}\n` +
      `🎯 *Tujuan*  : \`${session.customer_no}\`\n` +
      `👤 *Nickname*: ${session.nickname || "Valid"}\n` +
      `💵 *Harga*   : Rp ${session.finalAmount.toLocaleString("id-ID")}\n` +
      `🔑 *SN*      : \`${data?.sn || "Sedang diproses provider"}\`\n` +
      `📊 *Status*  : ${status}\n\n` +
      `*Terima kasih telah berbelanja di ${global.namaStore || "Stereo Store"}!* ✨`;

    return ctx.replyWithMarkdown(successMsg);
  } catch (err) {
    // Kembalikan Saldo jika error pusat
    if (!isOwner && user) {
      setUser(teleId, { saldo: (user.saldo || 0) });
    }
    return ctx.reply(`❌ Transaksi gagal dikirim ke server pusat: ${err.message}. Saldo kamu aman.`);
  }
});

// Listener Callback Button Batal Order
bot.action(/order_cancel_(.+)/, async (ctx) => {
  const teleId = ctx.match[1];
  if (String(ctx.from?.id) !== teleId) return ctx.answerCbQuery("Bukan sesi order kamu!");

  pendingOrders.delete(`${teleId}_order`);
  await ctx.answerCbQuery("Pesanan dibatalkan.");
  return ctx.reply("🚫 _Pesanan berhasil dibatalkan._", { parse_mode: "Markdown" });
});

// /cek (Cek Status Invoice)
bot.command("cek", (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (!args[0]) return ctx.replyWithMarkdown("⚠️ *Format Salah!*\nContoh: `/cek SST-12345`");

  let trx = [];
  try {
    if (fs.existsSync("./db/trx.json")) trx = JSON.parse(fs.readFileSync("./db/trx.json", "utf8"));
  } catch (_) {}

  const item = trx.find((t) => String(t.invoice).toLowerCase() === args[0].toLowerCase());
  if (!item) return ctx.reply(`❌ Invoice "${args[0]}" tidak ditemukan di database.`);

  const text =
    `🧾 *DETAIL INVOICE TRANSAKSI*\n\n` +
    `• Invoice: \`${item.invoice}\`\n` +
    `• Produk: *${item.item}*\n` +
    `• Tujuan: \`${item.tujuan}\`\n` +
    `• Harga: Rp ${(item.harga || 0).toLocaleString("id-ID")}\n` +
    `• SN / Token: \`${item.sn || "-"}\`\n` +
    `• Status: *${item.status}*\n` +
    `• Waktu: ${item.waktu || "-"}`;

  return ctx.replyWithMarkdown(text);
});

// ===============================================================
// 6. OWNER COMMANDS
// ===============================================================

// /menuowner
bot.command("menuowner", (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Perintah ini khusus untuk Owner Bot!");

  const text =
    `👑 *MENU KHUSUS OWNER BOT*\n\n` +
    `• \`/daftarmember\` - Cek seluruh member terdaftar\n` +
    `• \`/addsaldo <id_user> <nominal>\` - Tambah saldo member\n` +
    `• \`/kurangsaldo <id_user> <nominal>\` - Kurangi saldo member\n` +
    `• \`/ubahrole <id_user> <role>\` - Ganti role member (BRONZE/SILVER/GOLD)\n` +
    `• \`/accdepo <id_tiket> <ya/tidak>\` - Setujui deposit user\n` +
    `• \`/riwayat\` - Rekap omset dan profit toko\n` +
    `• \`/dashboard\` - Cek saldo Digiflazz pusat\n` +
    `• \`/getip\` - Tampilkan IP server bot`;

  return ctx.replyWithMarkdown(text);
});

// /daftarmember
bot.command("daftarmember", (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Khusus Owner Bot!");
  const users = getDepoData();

  if (users.length === 0) return ctx.reply("Belum ada member terdaftar.");

  let text = `👥 *TOTAL MEMBER:* ${users.length}\n\n`;
  users.slice(0, 30).forEach((u, i) => {
    text += `${i + 1}. \`${u.teleId || u.id}\` | Role: *${u.role || "BRONZE"}* | Saldo: Rp ${(u.saldo || 0).toLocaleString("id-ID")}\n`;
  });

  return ctx.replyWithMarkdown(text);
});

// /addsaldo
bot.command("addsaldo", (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Khusus Owner Bot!");
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) return ctx.replyWithMarkdown("⚠️ Contoh: `/addsaldo 12345678 50000`");

  const target = args[0];
  const nominal = parseInt(args[1]);
  if (!nominal || isNaN(nominal)) return ctx.reply("Nominal harus berupa angka!");

  const u = getUser(target);
  if (!u) return ctx.reply(`❌ Member "${target}" tidak ditemukan.`);

  const newSaldo = (u.saldo || 0) + nominal;
  setUser(u.teleId || u.id, { saldo: newSaldo });

  return ctx.replyWithMarkdown(`✅ Berhasil menambahkan saldo Rp ${nominal.toLocaleString("id-ID")} ke \`${target}\`.\nTotal saldo sekarang: *Rp ${newSaldo.toLocaleString("id-ID")}*`);
});

// /kurangsaldo
bot.command("kurangsaldo", (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Khusus Owner Bot!");
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) return ctx.replyWithMarkdown("⚠️ Contoh: `/kurangsaldo 12345678 10000`");

  const target = args[0];
  const nominal = parseInt(args[1]);
  if (!nominal || isNaN(nominal)) return ctx.reply("Nominal harus berupa angka!");

  const u = getUser(target);
  if (!u) return ctx.reply(`❌ Member "${target}" tidak ditemukan.`);

  const newSaldo = Math.max(0, (u.saldo || 0) - nominal);
  setUser(u.teleId || u.id, { saldo: newSaldo });

  return ctx.replyWithMarkdown(`✅ Berhasil mengurangi saldo Rp ${nominal.toLocaleString("id-ID")} dari \`${target}\`.\nTotal saldo sekarang: *Rp ${newSaldo.toLocaleString("id-ID")}*`);
});

// /accdepo
bot.command("accdepo", (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Khusus Owner Bot!");
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2) return ctx.replyWithMarkdown("⚠️ Contoh: `/accdepo DEP-12345 ya` atau `/accdepo DEP-12345 tidak`");

  const ticketId = args[0].toUpperCase();
  const decision = args[1].toLowerCase();

  const filePath = path.join(__dirname, "db", "riwayatdepo.json");
  let riwayat = [];
  try {
    if (fs.existsSync(filePath)) riwayat = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (_) {}

  const idx = riwayat.findIndex((item) => String(item.id).toUpperCase() === ticketId);
  if (idx === -1) return ctx.reply(`❌ Tiket "${ticketId}" tidak ditemukan.`);

  const dep = riwayat[idx];
  if (["ya", "y"].includes(decision)) {
    const u = getUser(dep.teleId || dep.member);
    const newSaldo = (u?.saldo || 0) + parseInt(dep.nominal);
    setUser(dep.teleId || dep.member, { saldo: newSaldo });

    riwayat.splice(idx, 1);
    fs.writeFileSync(filePath, JSON.stringify(riwayat, null, 2));

    // Kirim notifikasi ke user via Telegram jika ada teleId
    if (dep.teleId) {
      try {
        bot.telegram.sendMessage(
          dep.teleId,
          `🎉 *DEPOSIT BERHASIL!*\n\n` +
            `ID Tiket: \`${dep.id}\`\n` +
            `Saldo Masuk: *Rp ${parseInt(dep.nominal).toLocaleString("id-ID")}*\n` +
            `Saldo Sekarang: *Rp ${newSaldo.toLocaleString("id-ID")}*\n\n` +
            `Selamat berbelanja di ${global.namaStore || "Stereo Store"}! ✨`,
          { parse_mode: "Markdown" }
        );
      } catch (_) {}
    }

    return ctx.replyWithMarkdown(`✅ Tiket *\`${ticketId}\`* disetujui! Saldo member telah ditambahkan.`);
  } else {
    riwayat.splice(idx, 1);
    fs.writeFileSync(filePath, JSON.stringify(riwayat, null, 2));
    return ctx.replyWithMarkdown(`🚫 Tiket *\`${ticketId}\`* telah ditolak.`);
  }
});

// /dashboard (Cek Saldo Digiflazz Pusat)
bot.command("dashboard", async (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Khusus Owner Bot!");

  try {
    const signature = crypto
      .createHash("md5")
      .update(global.username + global.apiKey + "depo")
      .digest("hex");

    const res = await axios.post("https://api.digiflazz.com/v1/cek-saldo", {
      cmd: "deposit",
      username: global.username,
      sign: signature,
    });

    const saldo = res.data?.data?.deposit || 0;
    return ctx.replyWithMarkdown(
      `📊 *DASHBOARD DIGIFLAZZ PUSAT*\n\n` +
        `• Username: \`${global.username}\`\n` +
        `• Saldo Pusat: *Rp ${saldo.toLocaleString("id-ID")}*`
    );
  } catch (err) {
    return ctx.reply(`❌ Gagal mengecek saldo pusat: ${err.message}`);
  }
});

// /getip
bot.command("getip", async (ctx) => {
  if (!checkIsOwner(ctx)) return ctx.reply("👑 Khusus Owner Bot!");
  try {
    const res = await axios.get("https://api.ipify.org?format=json");
    return ctx.replyWithMarkdown(`🌐 *IP Address VPS/Server:* \`${res.data.ip}\``);
  } catch (e) {
    return ctx.reply(`❌ Gagal mengambil IP: ${e.message}`);
  }
});

// ===============================================================
// 7. PELUNCUR BOT & RUNNER
// ===============================================================
async function startBot() {
  try {
    await bot.launch();
    console.log(chalk.bold.green("\n========================================================"));
    console.log(chalk.bold.cyan("🤖 BOT TELEGRAM AKTIF & BERJALAN SECARA NORMAL!"));
    console.log(chalk.yellow(`• Nama Store : ${global.namaStore || "Stereo Store"}`));
    console.log(chalk.gray("• Tekan Ctrl + C di terminal untuk berhenti kapan saja."));
    console.log(chalk.bold.green("========================================================\n"));
  } catch (err) {
    console.error(chalk.red.bold("❌ Gagal menjalankan Bot Telegram:"), err.message);
    if (err.message.includes("401: Unauthorized")) {
      console.log(
        chalk.yellow(
          "👉 Pastikan token dari @BotFather sudah benar dan dimasukkan di file 'db/config.js' (global.teleToken)."
        )
      );
    }
  }
}

startBot();

// Graceful Stop
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
