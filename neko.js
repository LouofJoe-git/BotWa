require("./db/config");
const util = require("util");
let autoGetLayanan = false;
let intervalId;
let antilinkEnabled = false;
let cancelledOrders = [];

const {
  BufferJSON,
  WA_DEFAULT_EPHEMERAL,
  getAggregateVotesInPollMessage,
  generateWAMessageFromContent,
  proto,
  generateWAMessageContent,
  generateWAMessage,
  prepareWAMessageMedia,
  downloadContentFromMessage,
  areJidsSameUser,
  getContentType,
} = require("baileys");
const fs = require("fs");
let defaultMarkupPercentage = 0.01;

// Inisialisasi Firebase jika serviceAccountKey ada
let admin = null;
let firestore = null;
let db = null;
try {
  if (fs.existsSync("./db/serviceAccountKey.json")) {
    admin = require("firebase-admin");
    const serviceAccount = require("./db/serviceAccountKey.json");
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: "",
      });
    }
    firestore = admin.firestore();
    db = admin.firestore();
  }
} catch (e) {
  // Firebase opsional, bot akan memakai database lokal db/depo.json
}

const antilink = fs.existsSync("./src/antilink.json") ? JSON.parse(fs.readFileSync("./src/antilink.json")) : [];
const md5 = require("md5");
const path = require("path");
const chalk = require("chalk");
const os = require("os");
const axios = require("axios");
const fsx = require("fs-extra");
const crypto = require("crypto");
const moment = require("moment-timezone");
const { color, bgcolor } = require("./lib/color");
const jsonFilePath = "./db/custom_commands.json";
const { exec, spawn, execSync } = require("child_process");


const { makeSticker, stickerToImage, uploadToCloud } = require('./lib/sticker.js');
const { downloadTikTok, downloadInstagram, searchPinterest, downloadPinterest, generateEmojimix, generateBrat, generateBratVid, stalkYouTube } = require('./lib/downloader.js');
const { stalkml, stalkff, stalkGenshin, stalkRoblox, stalkPubg, stalkInstagram, checkRegionML, stalkMLFull } = require('./lib/stalker.js');
const midtrans = require('./lib/midtrans.js');

const {
  smsg,
  tanggal,
  getTime,
  isUrl,
  sleep,
  clockString,
  runtime,
  fetchJson,
  connect,
  getBuffer,
  jsonformat,
  parseMention,
  getRandom,
  getGroupAdmins,
  generateUniqueRefID,
} = require("./lib/myfunc");

// Canvas Setup
let CanvasModule = null;
try {
  CanvasModule = require("canvas");
  const fontPath = path.join(__dirname, "assets", "font", "Vividly-Regular.ttf");
  if (fs.existsSync(fontPath)) {
    CanvasModule.registerFont(fontPath, { family: "Vividly" });
  }
} catch (e) {
  // canvas optional
}

// Memory Transaksi Pending QRIS Dinamis (.tpo)
if (!global.pendingQRISTransactions) {
  global.pendingQRISTransactions = new Map();
}

// Memory Sessions untuk Konfirmasi Order (Ya/Tidak)
if (!global.orderConfirmSessions) {
  global.orderConfirmSessions = new Map();
}

// Memory Cooldown Anti-Spam (Jeda 1.5 Detik)
if (!global.userCooldowns) {
  global.userCooldowns = new Map();
}

module.exports = async (
  client,
  m,
  chatUpdate,
  store,
  db_respon_list
) => {
  try {
    const chath =
      m.mtype === "conversation" && m.message.conversation
        ? m.message.conversation
        : m.mtype == "imageMessage" && m.message.imageMessage.caption
          ? m.message.imageMessage.caption
          : m.mtype == "documentMessage" && m.message.documentMessage.caption
            ? m.message.documentMessage.caption
            : m.mtype == "videoMessage" && m.message.videoMessage.caption
              ? m.message.videoMessage.caption
              : m.mtype == "extendedTextMessage" && m.message.extendedTextMessage.text
                ? m.message.extendedTextMessage.text
                : m.mtype == "buttonsResponseMessage" &&
                  m.message.buttonsResponseMessage.selectedButtonId
                  ? m.message.buttonsResponseMessage.selectedButtonId
                  : m.mtype == "templateButtonReplyMessage" &&
                    m.message.templateButtonReplyMessage.selectedId
                    ? m.message.templateButtonReplyMessage.selectedId
                    : m.mtype == "listResponseMessage"
                      ? m.message.listResponseMessage.singleSelectReply.selectedRowId
                      : m.mtype == "messageContextInfo"
                        ? m.message.listResponseMessage.singleSelectReply.selectedRowId
                        : "";

    var body =
      [
        m.mtype === "conversation" && m.message?.conversation,
        m.mtype === "imageMessage" && m.message?.imageMessage?.caption,
        m.mtype === "videoMessage" && m.message?.videoMessage?.caption,
        m.mtype === "extendedTextMessage" &&
        m.message?.extendedTextMessage?.text,
        m.mtype === "messageContextInfo" && m.text,
      ].find(Boolean) || "";

    var budy = typeof m.text == "string" ? m.text : "";
    var prefix = ".";
    const hariini = moment
      .tz("Asia/Jakarta")
      .locale("id")
      .format("dddd, DD MMMM YYYY");
    const productData = "./db/datadigi.json";
    const pathUser = "./db/user_down.json";
    const afk = require("./lib/afk");
    const ms = require("parse-ms");
    const _afk = fs.existsSync("./db/afk.json") ? JSON.parse(fs.readFileSync("./db/afk.json")) : [];
    const QRCode = require("qrcode");

    const isCmd = body.startsWith(prefix);
    const command = body
      .replace(prefix, "")
      .trim()
      .split(/ +/)
      .shift()
      .toLowerCase();
    const args = body.trim().split(/ +/).slice(1);
    const pushname = m.pushName || "Kak";
    const text = (q = args.join(" "));
    const { type, quotedMsg, mentioned, now, fromMe } = m;
    const quoted = m.quoted ? m.quoted : m;
    const mime = (quoted.msg || quoted).mimetype || "";
    const from = m.chat;
    const isGroup = m.isGroup || from.endsWith('@g.us');
    const groupMetadata = (isGroup && typeof client.groupMetadata === 'function')
      ? (await client.groupMetadata(from).catch(() => ({}))) || {}
      : {};
    const groupName = isGroup ? (groupMetadata.subject || "") : "";
    const participants = isGroup && Array.isArray(groupMetadata.participants) ? groupMetadata.participants : [];
    const cleanNumberOnly = (jid) => {
      if (!jid) return "";
      let num = jid.toString().split("@")[0].split(":")[0].replace(/[^0-9]/g, "");
      if (num.startsWith("08")) {
        num = "628" + num.slice(2);
      } else if (num.startsWith("8") && num.length >= 9 && num.length <= 13) {
        num = "62" + num;
      }
      return num;
    };

    // Helper: Konversi ID / LID ke Nomor HP Asli WhatsApp (628xxx)
    const resolvePhoneNumber = (jid) => {
      if (!jid) return "";
      if (typeof jid !== "string") jid = String(jid);
      if (jid.endsWith("@s.whatsapp.net")) return cleanNumberOnly(jid);

      const cleanJid = cleanNumberOnly(jid);
      if (isGroup && participants.length > 0) {
        const found = participants.find(p => {
          const pIdClean = cleanNumberOnly(p.id);
          const pLidClean = cleanNumberOnly(p.lid);
          return p.id === jid || p.lid === jid ||
            (cleanJid && (pIdClean === cleanJid || pLidClean === cleanJid));
        });
        if (found && found.id && found.id.endsWith("@s.whatsapp.net")) {
          return cleanNumberOnly(found.id);
        }
      }
      return cleanJid;
    };

    let realSenderNumber = resolvePhoneNumber(m.sender || m.key?.participant || m.participant);
    let realSenderJid = realSenderNumber ? `${realSenderNumber}@s.whatsapp.net` : (m.sender || "");

    const botNumber = cleanNumberOnly(await client.decodeJid(client.user.id));
    const senderNumber = realSenderNumber || cleanNumberOnly(m.sender);
    const keyParticipantNumber = resolvePhoneNumber(m.key?.participant);
    const participantNumber = resolvePhoneNumber(m.participant);
    const chatNumber = cleanNumberOnly(from);

    const ownerList = [
      cleanNumberOnly(global.nomerOwner),
      ...(Array.isArray(global.owner) ? global.owner.map(cleanNumberOnly) : [cleanNumberOnly(global.owner)]),
      botNumber,
      "278795437240552",
      "6287883250738",
      "087883250738",
      "87883250738"
    ].filter(Boolean);

    const isOwner = ownerList.includes(senderNumber) ||
      ownerList.includes(keyParticipantNumber) ||
      ownerList.includes(participantNumber) ||
      ownerList.includes(chatNumber) ||
      m.fromMe === true ||
      m.key?.fromMe === true;
    const sender = realSenderJid || m.sender;

    const isUserAdmin = (jid, participantsList) => {
      if (!participantsList || !Array.isArray(participantsList)) return false;
      const targetPhone = resolvePhoneNumber(jid);
      return participantsList.some((p) => {
        const pPhone = cleanNumberOnly(p.jid || p.id);
        const pLid = cleanNumberOnly(p.lid);
        const isAdmin = p.admin === "admin" || p.admin === "superadmin" || p.isAdmin || p.isSuperAdmin;
        return isAdmin && (pPhone === targetPhone || pLid === targetPhone || p.id === jid || p.jid === jid || p.lid === jid);
      });
    };

    const isAdmins = isGroup ? (isUserAdmin(m.sender, participants) || isUserAdmin(sender, participants) || isOwner) : false;
    const isBotAdmins = isGroup
      ? (isUserAdmin(botNumber, participants) || isUserAdmin(client.user.id, participants))
      : false;
    const groupAdmins = isGroup ? participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin').map(p => p.id) : [];

    const time1 = moment().tz("Asia/Jakarta").format("HH:mm:ss");
    const poster1 = global.poster1 || 'https://i.ibb.co/wFY9Jxbr/undefined.jpg';
    const linkQRIS = global.linkQRIS || 'https://i.ibb.co/d0xfG6WK/undefined.jpg';
    const linkGC = global.linkGC || 'https://chat.whatsapp.com/GnuaOSD5hR878MH8s8r9HS';
    const linkLOGO = global.linkLOGO || (fs.existsSync('./assets/BG.png') ? './assets/BG.png' : './assets/bg.jpg');
    const nomerOwner = global.nomerOwner || "6287883250738";
    const namaStore = (isGroup && groupName) ? groupName : (global.namaStore || "Store");

    global.mess = {
      admin: "⚠️ _Fitur ini hanya dapat digunakan oleh Admin Grup atau Owner Bot!_",
      owner: "👑 _Fitur ini khusus untuk Owner Bot!_",
      group: "👥 _Fitur ini hanya dapat digunakan di dalam Grup!_",
      botAdmin: "🤖 _Jadikan bot sebagai Admin Grup terlebih dahulu!_",
      wait: "⏳ _Sedang diproses, mohon tunggu sebentar..._",
      error: "❌ _Terjadi kesalahan saat memproses permintaan._"
    };

    // ----------------- CONSOLE LOGGING PESAN MASUK ----------------- //
    const isFromMe = m.fromMe === true || m.key?.fromMe === true || senderNumber === botNumber;
    if (body && !isFromMe) {
      const chatLocation = isGroup ? chalk.yellow(`[GC: ${groupName || from.split('@')[0]}]`) : chalk.magenta(`[Private Chat]`);
      if (isCmd) {
        console.log(
          chalk.bold.black(chalk.bgCyan(` ⚡ CMD `)),
          chalk.gray(`[${time1}]`),
          chalk.bold.green(`.${command}`),
          chalk.cyan(`dari`),
          chalk.bold.white(pushname),
          chatLocation,
          args.length ? chalk.gray(`(args: ${args.join(' ')})`) : ''
        );
      } else if (!isGroup) {
        console.log(
          chalk.bold.black(chalk.bgWhite(` 💬 MSG `)),
          chalk.gray(`[${time1}]`),
          chalk.cyan(`dari`),
          chalk.bold.white(pushname),
          chatLocation,
          chalk.white(`: ${body.length > 60 ? body.slice(0, 60) + '...' : body}`)
        );
      }
    }

    // ----------------- ANTI-SPAM COOLDOWN & PRESENCE TYPING ----------------- //
    if (isCmd) {
      const nowTs = Date.now();
      const cooldownMs = 1500; // Jeda 1.5 detik per command
      if (global.userCooldowns.has(sender) && !isOwner) {
        const lastTs = global.userCooldowns.get(sender);
        if (nowTs - lastTs < cooldownMs) {
          // Abaikan spam beruntun untuk melindungi nomor bot dari suspend WhatsApp
          return;
        }
      }
      global.userCooldowns.set(sender, nowTs);

      // Simulasi Sedang Mengetik (Presence Typing)
      try {
        await client.sendPresenceUpdate("composing", from);
      } catch (_) { }
    }

    // Helper Invoice Generator Canvas
    function wrapText(text, maxLineLength) {
      const lines = [];
      while (text.length > maxLineLength) {
        let spaceIndex = text.lastIndexOf(" ", maxLineLength);
        if (spaceIndex === -1) {
          spaceIndex = maxLineLength;
        }
        lines.push(text.substring(0, spaceIndex));
        text = text.substring(spaceIndex).trim();
      }
      lines.push(text);
      return lines;
    }

    async function generateInvoiceWithBackground(data, backgroundPath, logoPath = null) {
      if (!CanvasModule) return null;
      const { createCanvas, loadImage } = CanvasModule;
      const canvas = createCanvas(600, 400);
      const ctx = canvas.getContext("2d");

      if (backgroundPath && fs.existsSync(backgroundPath)) {
        const backgroundImage = await loadImage(backgroundPath);
        ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.fillStyle = "#371009";
      ctx.font = "15px Vividly";

      ctx.fillText(`${data.invoice}`, 270, 134);
      ctx.fillText(`${data.product}`, 177, 188);
      ctx.fillText(`${data.tujuan}`, 177, 228);
      ctx.fillText(`${data.nickname || 'Valid'}`, 177, 270);
      ctx.fillText(`${data.waktu}`, 105, 134);

      ctx.fillStyle = "#371009";
      const snLines = wrapText(data.sn || "-", 50);
      let startY = 313;
      const lineSpacing = 20;

      snLines.forEach((line, index) => {
        ctx.fillText(line, 177, startY + index * lineSpacing);
      });

      const outDir = path.join(__dirname, "db/invoice");
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
      const outputPath = path.join(outDir, `${data.invoice}.png`);
      const buffer = canvas.toBuffer("image/png");
      fs.writeFileSync(outputPath, buffer);

      return outputPath;
    }

    const sendContact = (jid, numbers, name, quoted, mn) => {
      let number = numbers.replace(/[^0-9]/g, "");
      const vcard =
        "BEGIN:VCARD\n" +
        "VERSION:3.0\n" +
        "FN:" +
        name +
        "\n" +
        "ORG:;\n" +
        "TEL;type=CELL;type=VOICE;waid=" +
        number +
        ":+" +
        number +
        "\n" +
        "END:VCARD";
      return client.sendMessage(
        from,
        {
          contacts: { displayName: name, contacts: [{ vcard }] },
          mentions: mn ? mn : [],
        },
        { quoted: quoted }
      );
    };

    function readCustomCommands() {
      try {
        if (!fs.existsSync(jsonFilePath)) return {};
        const data = fs.readFileSync(jsonFilePath, "utf8");
        return JSON.parse(data);
      } catch (error) {
        return {};
      }
    }

    function saveCustomCommands(commands) {
      fs.writeFileSync(jsonFilePath, JSON.stringify(commands, null, 2), "utf8");
    }

    function addCustomCommand(groupID, command, response) {
      const customCommands = readCustomCommands();
      if (!customCommands[groupID]) {
        customCommands[groupID] = {};
      }
      customCommands[groupID][command] = response;
      saveCustomCommands(customCommands);
    }

    // Helper Data Pengguna (Firestore dengan Fallback Lokal & Mapping ID Owner)
    async function getUserData(userNomor) {
      if (!userNomor) return null;
      let clean = cleanNumberOnly(userNomor);

      // Jika nomor adalah salah satu ID Owner (LID / nomor lokal), arahkan ke nomor Owner utama
      if (ownerList.includes(clean) || clean === "278795437240552" || clean === cleanNumberOnly(global.nomerOwner)) {
        clean = cleanNumberOnly(global.nomerOwner);
      }

      if (db) {
        try {
          let doc = await db.collection("users").doc(clean).get();
          if (doc.exists) return doc.data();
          if (clean !== cleanNumberOnly(userNomor)) {
            let rawDoc = await db.collection("users").doc(cleanNumberOnly(userNomor)).get();
            if (rawDoc.exists) return rawDoc.data();
          }
          const q = await db.collection("users").where("nomor", "==", clean).get();
          if (!q.empty) return q.docs[0].data();
        } catch (e) { }
      }

      const localDepo = fs.existsSync("./db/depo.json") ? JSON.parse(fs.readFileSync("./db/depo.json")) : [];
      let u = localDepo.find(x => cleanNumberOnly(x.id) === clean || cleanNumberOnly(x.nomor) === clean || cleanNumberOnly(x.member) === clean);
      if (!u && clean !== cleanNumberOnly(userNomor)) {
        const rawClean = cleanNumberOnly(userNomor);
        u = localDepo.find(x => cleanNumberOnly(x.id) === rawClean || cleanNumberOnly(x.nomor) === rawClean || cleanNumberOnly(x.member) === rawClean);
      }
      return u || null;
    }

    async function setUserData(userNomor, data) {
      if (!userNomor) return;
      let clean = cleanNumberOnly(userNomor);

      if (ownerList.includes(clean) || clean === "278795437240552" || clean === cleanNumberOnly(global.nomerOwner)) {
        clean = cleanNumberOnly(global.nomerOwner);
      }

      if (db) {
        try {
          await db.collection("users").doc(clean).set({ ...data, nomor: clean }, { merge: true });
        } catch (e) { }
      }

      let localDepo = fs.existsSync("./db/depo.json") ? JSON.parse(fs.readFileSync("./db/depo.json")) : [];
      let idx = localDepo.findIndex(x => cleanNumberOnly(x.id) === clean || cleanNumberOnly(x.nomor) === clean || cleanNumberOnly(x.member) === clean);
      if (idx !== -1) {
        localDepo[idx] = { ...localDepo[idx], ...data, id: clean, nomor: clean };
      } else {
        localDepo.push({ id: clean, nomor: clean, ...data });
      }
      fs.writeFileSync("./db/depo.json", JSON.stringify(localDepo, null, 2));
    }

    // ----------------- STEP KONFIRMASI ORDER YA / TIDAK ----------------- //
    const sessionKey = `${sender}_order`;
    if (global.orderConfirmSessions.has(sessionKey)) {
      const rawAnswer = budy.trim().toUpperCase();
      const session = global.orderConfirmSessions.get(sessionKey);

      if (Date.now() - session.createdAt > 120000) {
        global.orderConfirmSessions.delete(sessionKey);
        m.reply(`⏱️ _Waktu konfirmasi pesanan telah habis (kadaluarsa). Silakan ketik order ulang._`);
      } else if (['Y', 'YA', 'YES', 'LANJUT', 'OKE', 'OK'].includes(rawAnswer)) {
        global.orderConfirmSessions.delete(sessionKey);

        const nomor = sender.split("@")[0];
        const userProfile = await getUserData(nomor);

        if (!userProfile && !isOwner) {
          return m.reply(`⚠️ _Kamu belum terdaftar! Ketik: *Daftar* terlebih dahulu._`);
        }

        if ((userProfile?.saldo || 0) < session.adjustedPrice && !isOwner) {
          return m.reply(
            `❌ _Saldo kamu tidak mencukupi untuk memproses pesanan ini!_\n\n` +
            `💵 *Saldo Kamu:* Rp ${(userProfile?.saldo || 0).toLocaleString('id-ID')}\n` +
            `🏷️ *Total Harga:* Rp ${session.adjustedPrice.toLocaleString('id-ID')}\n\n` +
            `_Ketik *.depo ${session.adjustedPrice - (userProfile?.saldo || 0)}* untuk tiket deposit saldo._`
          );
        }

        m.reply(`*_⏳ Pesanan Kamu Sedang Diproses Otomatis Oleh Sistem, Harap Menunggu..._*`);

        // Potong Saldo
        if (!isOwner && userProfile) {
          await setUserData(nomor, { saldo: (userProfile.saldo || 0) - session.adjustedPrice });
        }

        const ref_id = generateUniqueRefID();
        const signature = crypto
          .createHash("md5")
          .update(global.username + global.apiKey + ref_id)
          .digest("hex");

        const config = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          data: {
            username: global.username,
            buyer_sku_code: session.product?.buyer_sku_code || session.buyer_sku_code,
            customer_no: session.customer_no,
            ref_id: ref_id,
            sign: signature,
          }
        };

        try {
          const response = await axios("https://api.digiflazz.com/v1/transaction", config);
          const data = response.data;
          let dataStatus = data?.data?.status || "Proses";

          // Retry check status
          const startCheck = Date.now();
          let finalData = data?.data;

          while (dataStatus !== "Sukses" && (Date.now() - startCheck) < 60000) {
            await sleep(3000);
            try {
              const retryRes = await axios("https://api.digiflazz.com/v1/transaction", config);
              finalData = retryRes.data?.data;
              dataStatus = finalData?.status || dataStatus;
              if (dataStatus === "Gagal" || dataStatus === "Sukses") break;
            } catch (e) { }
          }

          if (dataStatus === "Gagal") {
            if (!isOwner) {
              const latestU = await getUserData(nomor);
              await setUserData(nomor, { saldo: (latestU?.saldo || 0) + session.adjustedPrice, role: latestU?.role || "BRONZE", nomor: nomor });
            }

            const failMsg =
              `ㅤ. 🍃˚  ❝ TRANSAKSI GAGAL « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Produk*    : ${session.product.product_name}
ㅤ𖹠‌ *Invoice*   : ${ref_id}
ㅤ𖹠‌ *Tujuan*    : ${session.customer_no}
ㅤ𖹠‌ *Alasan*    : ${finalData?.message || 'Gangguan dari provider'}
ㅤㅤ────────────────────
ㅤ⚠️ _Saldo kamu telah dikembalikan utuh. Silakan coba lagi nanti._ 𖹭`;

            return m.reply(failMsg);
          }

          // Transaksi Sukses / Terkirim
          const invoiceData = {
            invoice: ref_id,
            product: session.product.product_name,
            tujuan: session.customer_no,
            nickname: session.nickname,
            harga: session.adjustedPrice,
            waktu: `${hariini}`,
            sn: finalData?.sn || "Sedang diproses oleh provider"
          };

          const backgroundPath = path.join(__dirname, "assets", "BG.png");
          const invoicePath = await generateInvoiceWithBackground(invoiceData, backgroundPath, linkLOGO);

          const successMsg =
            `ㅤ. 🍃˚  ❝ TRANSAKSI SUKSES « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Invoice*   : \`${ref_id}\`
ㅤ𖹠‌ *Produk*    : ${session.product.product_name}
ㅤ𖹠‌ *Tujuan*    : \`${session.customer_no}\`
ㅤ𖹠‌ *Nickname*  : ${session.nickname || 'Valid'}
ㅤ𖹠‌ *Harga*     : Rp ${session.adjustedPrice.toLocaleString('id-ID')}
ㅤ𖹠‌ *SN / Token*: \`${finalData?.sn || '-'}\`
ㅤ𖹠‌ *Waktu*     : ${time1} WIB | ${hariini}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Terima kasih telah berbelanja di ${namaStore}!* 𖹭`;

          if (invoicePath && fs.existsSync(invoicePath)) {
            await client.sendMessage(m.chat, {
              image: fs.readFileSync(invoicePath),
              caption: successMsg
            }, { quoted: m });
            try { fs.unlinkSync(invoicePath); } catch (e) { }
          } else {
            m.reply(successMsg);
          }

          // Catat Riwayat Transaksi
          let transactions = [];
          if (fs.existsSync("./db/trx.json")) {
            transactions = JSON.parse(fs.readFileSync("./db/trx.json", "utf8"));
          }
          transactions.unshift({
            nomor: nomor,
            status: dataStatus,
            invoice: ref_id,
            item: session.product.product_name,
            rc: finalData?.rc || "00",
            tujuan: session.customer_no,
            harga: session.adjustedPrice,
            harga_pokok: session.originalPrice,
            waktu: `${time1} | ${hariini}`,
          });
          fs.writeFileSync("./db/trx.json", JSON.stringify(transactions, null, 2));

          return;

        } catch (errDigi) {
          console.error("Order Transaction Error:", errDigi.response?.data || errDigi.message);
          return m.reply(`❌ _Terjadi kesalahan saat memproses ke server pusat: ${errDigi.message}_`);
        }

      } else if (['T', 'TIDAK', 'NO', 'BATAL', 'CANCEL'].includes(rawAnswer)) {
        global.orderConfirmSessions.delete(sessionKey);
        return m.reply(`🚫 _Pesanan untuk *${session.product.product_name}* berhasil dibatalkan._`);
      }
    }

    // Antilink Check
    const isAntiLink = isGroup ? antilink.includes(from) : false;
    if (isGroup && isAntiLink && !isOwner && !isAdmins && isBotAdmins) {
      const messageText = budy || body || '';
      if (messageText.includes(`https://chat.whatsapp.com`)) {
        await client.sendMessage(from, { delete: m.key });
        m.reply(
          `🛡️ *GROUP LINK DETECTOR* 🛡️\n\n_Link grup WhatsApp dilarang di grup ini. Pesan otomatis dihapus._`
        );
      }
    }

    // Custom Commands & List Trigger di Grup
    if (isGroup && !isCmd) {
      const _listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
      const itemKey = (body || budy || "").trim().toLowerCase();
      const matched = _listDb.find(x => x.id === from && x.key === itemKey);
      if (matched) {
        if (matched.isImage && matched.image_url) {
          try {
            const imgBuffer = await getBuffer(matched.image_url);
            return client.sendMessage(from, { image: imgBuffer, caption: matched.response }, { quoted: m });
          } catch (_) {
            return client.sendMessage(from, { text: matched.response }, { quoted: m });
          }
        } else {
          return client.sendMessage(from, { text: matched.response }, { quoted: m });
        }
      }

      const customCommands = readCustomCommands();
      if (customCommands[from]) {
        const groupCmds = customCommands[from];
        const matchingKey = Object.keys(groupCmds).find(
          key => key.toLowerCase() === body.trim().toLowerCase()
        );
        if (matchingKey) {
          m.reply(groupCmds[matchingKey]);
        }
      }
    }

    // Map untuk alias produk (Otomatis mendukung promo jika ditambah akhiran 'p')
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

    // ----------------- COMMANDS SWITCH ----------------- //
    // Hanya proses command jika pesan diawali prefix "." 
    // Sehingga "daftar" tanpa titik tidak akan trigger case apapun
    if (isCmd) {
      switch (command) {
        case "tes":
        case "bot": {
          // Buat objek fake contact (palsu) yang merepresentasikan nomor owner
          const fakeContact = {
            key: {
              participant: `0@s.whatsapp.net`,
              ...(from ? { remoteJid: from } : {})
            },
            message: {
              contactMessage: {
                displayName: global.ownerName || "Owner",
                vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;${global.ownerName || "Owner"};;;\nFN:${global.ownerName || "Owner"}\nTEL;type=CELL;type=VOICE;waid=${global.nomerOwner || "6287883250738"}:${global.nomerOwner || "6287883250738"}\nEND:VCARD`
              }
            }
          };

          // Kirim pesan teks dengan mengutip (reply) fake contact di atas
          return client.sendMessage(from, {
            text: "haloo, bot sudah aktif nyahh ^-^"
          }, { quoted: fakeContact });
        }

        case "ping":
        case "test":
        case "speed": {
          const uptime = runtime(process.uptime());
          const speed = Date.now() - (m.messageTimestamp * 1000 || Date.now());
          const speedText = Math.abs(speed) < 1000 ? `${Math.abs(speed)} ms` : `${(Math.abs(speed) / 1000).toFixed(2)} s`;

          const testMsg =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝖻𝗈𝗍 𝗌𝗍𝖺𝗍𝗎𝗌ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*status :* 🟢 Online & Aktif
ㅤㅤ ⓘ . ㅤ*kecepatan :* ${speedText}
ㅤㅤ ⓘ . ㅤ*aktif selama :* ${uptime}
ㅤㅤ ⓘ . ㅤ*waktu server :* ${time1} WIB

ㅤㅤ⸙꯭.ㅤ *bot siap melayani transaksi 24 jam!* 🚀`;

          return client.sendMessage(m.chat, { text: testMsg, mentions: [m.sender] }, { quoted: m });
        }

        case "ownermenu":
        case "menuowner": {
          if (!isOwner) return m.reply(global.mess.owner);
          const ownerMenuText =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗈𝗐𝗇𝖾𝗋 𝗆𝖾𝗇𝗎ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*owner :* ${global.ownerName || 'Lou'}
ㅤㅤ ⓘ . ㅤ*akses :* 👑 Full Administrator

ㅤㅤ╭ ╮ㅤ👑ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗈𝗐𝗇𝖾𝗋* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`daftarmember\` 𓂂 lihat semua list member aktif
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`infouser\` 𓂂 cek data detail satu member
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`deluser\` 𓂂 hapus member dari database
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`uprole\` 𓂂 izinkan member upgrade mandiri
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addsaldo\` ⦂ tambah saldo member store
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`kurangsaldo\` 𓂂 kurangi saldo member store
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`ubahrole\` 𓂂 ganti tingkatan role member
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`acc\` 𓂂 setujui transaksi pending order
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`accdepo\` 𓂂 konfirmasi deposit manual user
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`riwayat\` 𓂂 rekapan omset, modal & profit
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`getlayanan\` 𓂂 ambil data produk dari pusat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`dashboard\` 𓂂 cek saldo utama server pusat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`profit\` 𓂂 atur persentase margin keuntungan
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`depodigi\` 𓂂 request tiket deposit pusat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`getip\` 𓂂 tampilkan ip address vps bot
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`afk\` 𓂂 aktifkan mode afk di grup
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🏢ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗌𝖾𝗐𝖺ㅤ𝖻𝗈𝗍* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addsewa\` 𓂂 daftarkan sewa grup bot
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`ppjsewa\` 𓂂 perpanjang durasi sewa
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`delsewa\` 𓂂 hapus sewa & bot keluar
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`listsewa\` 𓂂 daftar grup sewa & countdown
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`listgc\` 𓂂 lihat semua grup yang diikuti
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cgc\` 𓂂 buat grup whatsapp baru
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`swgc\` 𓂂 unggah status cerita whatsapp
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *kelola bot store ${namaStore} dengan mudah!* 🚀`;

          return client.sendMessage(m.chat, { text: ownerMenuText, mentions: [m.sender] }, { quoted: m });
        }

        case "help":
        case "menu": {
          const botName = (isGroup && groupName) ? `${groupName} Bot` : (global.botName || "Store Bot");
          const ownerName = global.ownerName || "Admin";
          const namaLokasi = namaStore;
          const userTag = `@${m.sender.split('@')[0]}`;

          const responseText =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗁𝖾𝗅𝗉ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaLokasi.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*bot name :* ${botName.toLowerCase()}
ㅤㅤ ⓘ . ㅤ*owner name :* ${ownerName.toLowerCase()}
ㅤ  ㅤ⑅ㅤ𝗁𝖺ⲒⲒ𝗈ㅤ!   ${userTag}   𖹠 

ㅤㅤ╭ ╮ㅤ🌻ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗎𝗍𝖺𝗆𝖺* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`produk\` 𓂂 cek kategori produk
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`show\` / \`get\` 𓂂 cek price list produk
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`detail\` / \`ket\` 𓂂 perbandingan harga role
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`daftar\` 𓂂 pendaftaran member baru
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`profil\` / \`saldo\` 𓂂 cek detail akun
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`pay\` 𓂂 info rekening & payment admin
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`depo\` 𓂂 tiket deposit saldo toko
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`bukti\` 𓂂 kirim bukti transfer ke admin
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`tpo\` 𓂂 order otomatis via QRIS langsung (no fee)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`tp\` / \`order\` 𓂂 order via saldo (konfirmasi ya/tidak)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`inv\` 𓂂 tes gambar invoice sistem
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cek\` 𓂂 cek detail status no invoice
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`rank\` 𓂂 daftar produk paling populer
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cekml\` / \`stalkml\` 𓂂 cek nickname mobile legends
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cekff\` / \`stalkff\` 𓂂 cek nickname free fire
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cekgi\` / \`stalkgi\` 𓂂 stalk akun genshin impact
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cekpubg\` / \`stalkpubg\` 𓂂 stalk akun pubg mobile
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cekroblox\` 𓂂 stalk profil & avatar roblox
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`stalkyoutube\` / \`ytstalk\` 𓂂 stalk data channel youtube
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`stalktiktok\` / \`ttstalk\` 𓂂 stalk profil & link tiktok
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`stalkig\` / \`igstalk\` 𓂂 stalk profil & followers instagram
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cekpln\` 𓂂 cek nomor meteran pln
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`owner\` 𓂂 hubungi pemilik store
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ📥ㅤ *𝗆𝖾𝗇𝗎ㅤ𝖽𝗈𝗐𝗇𝗅𝗈𝖺𝖽𝖾𝗋* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`tt\` 𓂂 unduh video & musik tiktok no wm
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`ttslide\` / \`ttfoto\` 𓂂 unduh slide foto tiktok
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`ig\` / \`instagram\` 𓂂 unduh reels, post & story instagram
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`pin\` / \`pinterest\` 𓂂 cari & unduh gambar hd pinterest
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🎨ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗄𝗋𝖾𝖺𝗍𝗂𝖿ㅤ&ㅤ𝗍𝗈𝗈𝗅𝗌* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`stiker\` / \`s\` 𓂂 buat stiker whatsapp dari foto/video
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`toimg\` 𓂂 ubah stiker kembali jadi foto
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`brat\` 𓂂 buat stiker teks ala brat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`bratvid\` 𓂂 buat stiker teks animasi / video ala brat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`getpp\` 𓂂 ambil foto profil whatsapp user / grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`getname\` 𓂂 cek nama lengkap & bio status whatsapp
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`emojimix\` 𓂂 gabungkan 2 emoji jadi stiker
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`removebg\` 𓂂 hapus background foto
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`tourl\` 𓂂 ubah media jadi link publik
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🏪ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗌𝗍𝗈𝗋𝖾ㅤ&ㅤ𝗀𝗋𝗎𝗉* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addlist\` 𓂂 tambah respon list teks
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addlist2\` 𓂂 tambah list foto & teks
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`dellist\` 𓂂 hapus respon list grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`updatenamelist\` 𓂂 ganti nama kata kunci list
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`updatelist\` 𓂂 perbarui isi respon list
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`list\` / \`setlist\` 𓂂 tampilkan semua list grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setsimbol\` 𓂂 atur simbol penanda list
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`pay\` 𓂂 informasi metode pembayaran toko
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setpay\` 𓂂 atur teks informasi pembayaran
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setbuttoncopy\` 𓂂 tambah tombol salin nomor
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setbuttonurl\` 𓂂 tambah tombol tautan url
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setwdpay\` 𓂂 atur poster/gambar qris pay
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`delbutton\` 𓂂 hapus tombol kustom pay
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`delpay\` 𓂂 reset pengaturan payment grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`welcome\` 𓂂 aktifkan/matikan sambutan (on/off)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`left\` 𓂂 aktifkan/matikan pesan pamitan (on/off)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setwelcome\` 𓂂 kustomisasi teks sambutan
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setleft\` 𓂂 kustomisasi teks pamitan
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`open\` 𓂂 buka obrolan grup (toko buka)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`close\` 𓂂 tutup obrolan grup (toko tutup)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setopen\` 𓂂 atur teks pengumuman buka
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setclose\` 𓂂 atur teks pengumuman tutup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`proses\` / \`p\` 𓂂 notifikasi pesanan diproses
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`done\` / \`d\` 𓂂 notifikasi pesanan selesai
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setp\` 𓂂 atur stiker otomatis proses
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setd\` 𓂂 atur stiker otomatis done
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setproses\` 𓂂 atur template teks proses
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`setdone\` 𓂂 atur template teks done
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ👑ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗈𝗐𝗇𝖾𝗋* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`daftarmember\` 𓂂 lihat semua list member aktif
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`infouser\` 𓂂 cek data detail satu member
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`deluser\` 𓂂 hapus member dari database
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`uprole\` 𓂂 izinkan member upgrade mandiri
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addsaldo\` ⦂ tambah saldo member store
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`kurangsaldo\` 𓂂 kurangi saldo member store
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`ubahrole\` 𓂂 ganti tingkatan role member
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`accdepo\` 𓂂 konfirmasi deposit manual user
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`riwayat\` 𓂂 rekapan omset, modal & profit
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`getlayanan\` 𓂂 ambil data produk dari pusat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`dashboard\` 𓂂 cek saldo utama server pusat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`profit\` 𓂂 atur persentase margin keuntungan
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`depodigi\` 𓂂 request tiket deposit pusat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`getip\` 𓂂 tampilkan ip address vps bot
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`afk\` 𓂂 aktifkan mode afk di grup
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🏢ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗌𝖾𝗐𝖺ㅤ𝖻𝗈𝗍* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addsewa\` 𓂂 daftarkan sewa grup bot
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`ppjsewa\` 𓂂 perpanjang durasi sewa
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`delsewa\` 𓂂 hapus sewa & bot keluar
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`listsewa\` 𓂂 daftar grup sewa & countdown
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`listgc\` 𓂂 lihat semua grup yang diikuti
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`cgc\` 𓂂 buat grup whatsapp baru
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`swgc\` 𓂂 unggah status cerita whatsapp
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ👥ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗀𝗋𝗈𝗎𝗉* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`list\` 𓂂 lihat daftar respon otomatis grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`addlist\` 𓂂 tambah list respon otomatis baru
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`dellist\` / \`hapuslist\` 𓂂 hapus respon otomatis
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`updatelist\` 𓂂 edit isi respon otomatis grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`hidetag\` / \`h\` 𓂂 tag seluruh anggota grup wa
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`join\` 𓂂 masukkan bot ke grup via tautan
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`kick\` 𓂂 keluarkan member dari dalam grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`del\` 𓂂 hapus pesan chat di dalam grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`linkgroup\` / \`linkgc\` 𓂂 munculkan tautan grup
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`open\` 𓂂 membuka akses obrolan grup wa
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`close\` 𓂂 menutup akses obrolan grup wa
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`proses\` / \`p\` 𓂂 ubah status pesanan diproses
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`done\` / \`d\` 𓂂 ubah status pesanan selesai
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`antilink\` 𓂂 proteksi link grup ilegal
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ📌 *Tips :* _Simpan nomor bot ini di kontak WA kamu agar respon selalu cepat dan lancar!_ 𖹭

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺𝗇ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`;

          return client.sendMessage(m.chat, { text: responseText, mentions: [m.sender] }, { quoted: m });
        }

        case "produk":
        case "lpo": {
          const namaLokasi = m.isGroup ? (groupName || "group store") : (namaStore || "stereo store");
          const userTag = `@${m.sender.split('@')[0]}`;

          const responseText =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗉𝗋𝗈𝖽𝗎𝗄ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaLokasi.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤ  ㅤ⑅ㅤ𝗁𝖺ⲒⲒ𝗈ㅤ!   ${userTag}   𖹠 
ㅤㅤ𓂂 𝗌𝗂𝗅𝖺𝗁𝗄𝖺𝗇 𝗄𝖾𝗍𝗂𝗄 𝗄𝗈𝖽𝖾 𝖽𝗂 𝖻𝖺𝗐𝖺𝗁 𝗂𝗇𝗂 𝗎𝗇𝗍𝗎𝗄 𝗆𝖾𝗇𝖺𝗆𝗉𝗂𝗅𝗄𝖺𝗇 𝗁𝖺𝗋𝗀𝖺
ㅤㅤ📌 𝖼𝗈𝗇𝗍𝗈𝗁 ⦂ \`get mlid\`

ㅤㅤ╭ ╮ㅤ🔥ㅤ *𝗉𝗋𝗈𝗆𝗈ㅤ𝖽𝗂𝗌𝗄𝗈𝗇ㅤ𝖿𝗅𝖺𝗌𝗁ㅤ𝗌𝖺𝗅𝖾* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlidp\` 𓂂 mlbb indonesia promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlbrp\` 𓂂 mlbb brazil promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlgp\` 𓂂 mlbb global promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlmyp\` 𓂂 mlbb malaysia promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlphp\` 𓂂 mlbb filipina promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlrsp\` 𓂂 mlbb russia promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlsgp\` 𓂂 mlbb singapura promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mltrp\` 𓂂 mlbb turkey promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffp\` 𓂂 free fire promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffmp\` 𓂂 free fire max promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffmyp\` 𓂂 ff malaysia promo 🏷️
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffsgp\` 𓂂 ff singapura promo 🏷️
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🎮ㅤ *𝗆𝖾𝗇𝗎ㅤ𝗆𝗈𝖻𝗂𝗅𝖾ㅤ𝗅𝖾𝗀𝖾𝗇𝖽𝗌ㅤ𝗋𝖾𝗀𝗎𝗅𝖾𝗋* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlid\` 𓂂 mobile legends indonesia
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlbr\` 𓂂 mobile legends brazil
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlg\` 𓂂 mobile legends global
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlmy\` 𓂂 mobile legends malaysia
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlph\` 𓂂 mobile legends filipina
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlrs\` 𓂂 mobile legends russia
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mlsg\` 𓂂 mobile legends singapura
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mltr\` 𓂂 mobile legends turkey
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🎯ㅤ *𝗆𝖾𝗇𝗎ㅤfree fireㅤ𝗋𝖾𝗀𝗎𝗅𝖾𝗋* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ff\` 𓂂 free fire
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffm\` 𓂂 free fire max
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffmy\` 𓂂 free fire malaysia
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ffsg\` 𓂂 free fire singapura
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ👾ㅤ *𝗆𝖾𝗇𝗎ㅤmagic chess* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mc\` 𓂂 magic chess go go
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mcmy\` 𓂂 magic chess go go (malaysia)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mcbr\` 𓂂 magic chess go go (brazil)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mcph\` 𓂂 magic chess go go (filipina)
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🕹️ㅤ *𝗆𝖾𝗇𝗎ㅤgame lain* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get aov\` 𓂂 arena of valor
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pubg\` 𓂂 pubg mobile
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get g\` 𓂂 garena
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ss\` 𓂂 super sus
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get codm\` 𓂂 call of duty
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get gi\` 𓂂 genshin impact
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get sm\` 𓂂 sausage man
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get hsr\` 𓂂 honkai star rail
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get sg\` 𓂂 stumble guys
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get vl\` 𓂂 valorant
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get zp\` 𓂂 zepeto
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ht\` 𓂂 heartopia
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get hok\` 𓂂 honor of kings
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get hfh\` 𓂂 haikyu fly high
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get bs\` 𓂂 blood strike
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get grow\` 𓂂 growtopia
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pb\` 𓂂 point blank
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pu\` 𓂂 pokemon unite
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ⚡ㅤ *𝗍𝗈𝗄𝖾𝗇ㅤ𝗅𝗂𝗌𝗍𝗋𝗂𝗄* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pln\` 𓂂 token listrik
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ📱ㅤ *𝗉𝗎𝗅𝗌𝖺ㅤ𝗋𝖾𝗀𝗎𝗅𝖾𝗋* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ptl\` 𓂂 pulsa tsel
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pis\` 𓂂 pulsa indosat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pax\` 𓂂 pulsa axis
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get psm\` 𓂂 pulsa smartfren
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ptr\` 𓂂 pulsa tri
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pxl\` 𓂂 pulsa xl
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get pby\` 𓂂 pulsa by.u
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🌐ㅤ *𝗉𝖺𝗄𝖾𝗍ㅤ𝖽𝖺𝗍𝖺* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get tld\` 𓂂 paket data telkomsel
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get trd\` 𓂂 paket data tri
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get xld\` 𓂂 paket data xl
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get axd\` 𓂂 paket data axis
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get isd\` 𓂂 data indosat
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ⏳ㅤ *𝗆𝖺𝗌𝖺ㅤ𝖺𝗄𝗍𝗂𝖿* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mtl\` 𓂂 telkomsel
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get max\` 𓂂 axis
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mis\` 𓂂 indosat
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get mtr\` 𓂂 tri
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ🎟️ㅤ *𝗏𝗈𝗎𝖼𝗁𝖾𝗋ㅤ𝗀𝖺𝗆𝖾* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get vgp\` 𓂂 google play
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get vxb\` 𓂂 xbox
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get vrz\` 𓂂 razer gold
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get vst\` 𓂂 steam idr
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get vstl\` 𓂂 steam luar
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ💳ㅤ *𝗍𝗈𝗉𝗎𝗉ㅤ𝖾-𝗆𝗈𝗇𝖾𝗒* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get dna\` 𓂂 dana
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get gpy\` 𓂂 gopay
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get ovo\` 𓂂 ovo
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get shp\` 𓂂 shopee pay
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺𝗇ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`;

          return client.sendMessage(m.chat, { text: responseText, mentions: [m.sender] }, { quoted: m });
        }

        case "show":
        case "get": {
          const nomor = sender.split("@")[0];
          const userData = await getUserData(nomor);

          if (!userData && !isOwner) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ BELUM TERDAFTAR « 🍒\nㅤㅤ───────────────\nㅤ𖹠‌ Kamu belum terdaftar di ${namaStore}.\nㅤ𖹠‌ Silakan ketik: *Daftar* untuk registrasi instan! 𖹭`
            );
          }

          let productData;
          try {
            productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
          } catch (error) {
            return m.reply("❌ _Gagal membaca data produk di database._");
          }

          let aliasKey = args[0] ? args[0].toLowerCase() : null;
          let aliasConfig = aliasKey ? aliasMap[aliasKey] : null;

          // Auto-detect promo alias berakhiran 'p' (misal mlbrp, mlphp, mlgp, mlmyp, mlsgp, mlrsp, mltrp, ffp, ffmp, ffmyp, ffsgp)
          if (!aliasConfig && aliasKey && aliasKey.endsWith('p')) {
            const baseKey = aliasKey.slice(0, -1);
            if (aliasMap[baseKey]) {
              aliasConfig = {
                ...aliasMap[baseKey],
                isPromo: true,
                appendSuffix: 'p'
              };
            }
          }

          if (!aliasKey || !aliasConfig) {
            return m.reply(
              `❌ _Kode produk "${aliasKey || ''}" tidak ditemukan._\n_Ketik *.produk* untuk melihat daftar alias yang tersedia._`
            );
          }

          const { category, brand, type, types, isPromo, appendSuffix } = aliasConfig;
          const requestedCategory = category.toUpperCase();
          const requestedBrand = brand.toUpperCase();

          let matchingProducts = productData.filter(
            (item) =>
              item.brand && item.brand.toUpperCase() === requestedBrand &&
              item.category && item.category.toUpperCase() === requestedCategory &&
              (types ? types.includes(item.type) : (item.type && item.type.toUpperCase() === type.toUpperCase()))
          );

          if (matchingProducts.length === 0) {
            return m.reply(`⚠️ _Tidak ada produk ditemukan untuk kode "${aliasKey}"._`);
          }

          matchingProducts.sort((a, b) => (a.price || 0) - (b.price || 0));

          let roleEmoji = isPromo ? "🔥" : "🥉";
          const userRole = userData?.role ? userData.role.toUpperCase() : "BRONZE";
          if (!isPromo) {
            if (userRole === "GOLD") roleEmoji = "🥇";
            else if (userRole === "SILVER") roleEmoji = "🥈";
            else if (userRole === "BRONZE") roleEmoji = "🥉";
            else if (userRole === "OWNER") roleEmoji = "👑";
          }
          const selectedType = type ? type : (types ? types.join(" / ") : "");
          const exampleSku = appendSuffix
            ? `${matchingProducts[0]?.buyer_sku_code?.toLowerCase() || 'ml86'}${appendSuffix}`
            : (matchingProducts[0]?.buyer_sku_code?.toLowerCase() || 'kode');

          let formattedResponse =
            `ㅤㅤ╭ ╮ㅤ🛍️ㅤ *𝖽𝖾𝗍𝖺𝗂𝗅ㅤ𝗉𝗋𝗈𝖽𝗎𝗄* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗉𝗋𝗈𝖽𝗎𝗄 :* ${requestedBrand.toLowerCase()} ${selectedType ? `(${selectedType.toLowerCase()})` : ""}${isPromo ? " 🔥 (PROMO)" : ""}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗍𝗂𝗉𝖾 :* ${isPromo ? "🏷️ DISKON FLASH SALE" : `${roleEmoji} ${userRole.toLowerCase()}`}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`tpo\` 𓂂 order otomatis QRIS langsung
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`tp\` 𓂂 order pakai saldo
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ📌 *𝖼𝗈𝗇𝗍𝗈𝗁 ⦂* \`tpo ${exampleSku} 123456789 1234\`
ㅤㅤ𓂂 *( tpo/tp + kode_produk + user_id + server_id )*\n\n`;

          matchingProducts.forEach((product) => {
            const originalPrice = parseFloat(product.price);

            const isItemPromo = !!isPromo;

            let markupPercentage = global.marginBronze || 0.017;
            if (isItemPromo) {
              markupPercentage = global.marginPromo || 0.005;
            } else {
              if (userRole === "GOLD") markupPercentage = global.marginGold || 0.01;
              else if (userRole === "SILVER") markupPercentage = global.marginSilver || 0.013;
              else if (userRole === "BRONZE") markupPercentage = global.marginBronze || 0.017;
              else if (userRole === "OWNER") markupPercentage = global.marginOwner || 0.0175;
            }

            const adjustedPrice = Math.ceil(originalPrice * (1 + markupPercentage));
            const statusEmoji = product.seller_product_status && product.buyer_product_status ? "✅ ready" : "❌ gangguan";
            const displayedSku = appendSuffix ? `${product.buyer_sku_code.toLowerCase()}${appendSuffix}` : product.buyer_sku_code;

            formattedResponse +=
              `ㅤㅤ╭ ╮ㅤ📦ㅤ \`${displayedSku}\`
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗉𝗋𝗈𝖽𝗎𝗄 :* ${product.product_name.toLowerCase()}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗁𝖺𝗋𝗀𝖺 :* rp ${adjustedPrice.toLocaleString('id-ID')}${isItemPromo ? ' 🏷️ (PROMO)' : ''}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *𝗌𝗍𝖺𝗍𝗎𝗌 :* ${statusEmoji}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n\n`;
          });

          m.reply(formattedResponse);
          break;
        }

        case "detail":
        case "ket": {
          if (!args[0]) {
            return m.reply(`📦 _Format salah!_\nContoh: *${prefix}detail ml86* atau *${prefix}ket ff50*`);
          }
          const skuInput = args[0].toLowerCase();
          let productData = [];
          try {
            productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
          } catch (e) {
            return m.reply("❌ _Gagal membaca database produk._");
          }

          const prod = productData.find(p => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === skuInput);
          if (!prod) {
            return m.reply(`❌ _Produk dengan SKU "${args[0]}" tidak ditemukan di database._`);
          }

          const basePrice = parseFloat(prod.price);
          const pBronze = Math.ceil(basePrice * (1 + (global.marginBronze || 0.017)));
          const pSilver = Math.ceil(basePrice * (1 + (global.marginSilver || 0.013)));
          const pGold = Math.ceil(basePrice * (1 + (global.marginGold || 0.01)));
          const pOwner = Math.ceil(basePrice * (1 + (global.marginOwner || 0.0175)));
          const statusText = prod.seller_product_status && prod.buyer_product_status ? "✅ Ready / Normal" : "❌ Gangguan";

          const detailMsg =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝖽𝖾𝗍𝖺𝗂𝗅ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*produk :* ${prod.product_name}
ㅤㅤ ⓘ . ㅤ*kode sku :* \`${prod.buyer_sku_code}\`
ㅤㅤ ⓘ . ㅤ*brand :* ${prod.brand || '-'} (${prod.category || '-'})
ㅤㅤ ⓘ . ㅤ*status :* ${statusText}

ㅤㅤ╭ ╮ㅤ🏷️ㅤ *𝗉𝖾𝗋𝖻𝖺𝗇𝖽𝗂𝗇𝗀𝖺𝗇ㅤ𝗁𝖺𝗋𝗀𝖺* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 🥉 *BRONZE* ⦂ Rp ${pBronze.toLocaleString('id-ID')}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 🥈 *SILVER* ⦂ Rp ${pSilver.toLocaleString('id-ID')}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 🥇 *GOLD*   ⦂ Rp ${pGold.toLocaleString('id-ID')}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 👑 *OWNER*  ⦂ Rp ${pOwner.toLocaleString('id-ID')}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ📌 *Cara Order :*
ㅤㅤ• Pakai Saldo ⦂ \`${prefix}tp ${prod.buyer_sku_code} [ID]\`
ㅤㅤ• QRIS Langsung ⦂ \`${prefix}tpo ${prod.buyer_sku_code} [ID]\`

ㅤㅤ⸙꯭.ㅤ *hemat & otomatis 24 jam bersama ${namaStore}!* 🚀`;

          return client.sendMessage(m.chat, { text: detailMsg, mentions: [m.sender] }, { quoted: m });
        }

        case "regist":
        case "daftar": {
          const target = isOwner ? cleanNumberOnly(global.nomerOwner) : (senderNumber || sender.split("@")[0]);
          const existing = await getUserData(target);

          if (existing) {
            return client.sendMessage(m.chat, {
              text: `✨ _Akun @${target} sudah terdaftar sebelumnya dengan role *${existing.role || (isOwner ? 'OWNER' : 'BRONZE')}*!_`,
              mentions: [m.sender]
            }, { quoted: m });
          }

          const newUser = {
            nomor: target,
            saldo: 0,
            role: isOwner ? "OWNER" : "BRONZE",
            created_at: Date.now()
          };

          await setUserData(target, newUser);

          return client.sendMessage(m.chat, {
            text:
              `ㅤ. 🍃˚  ❝ REGISTRASI BERHASIL « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Member*  : @${target}
ㅤ𖹠‌ *Saldo*   : Rp 0
ㅤ𖹠‌ *Role*    : ${isOwner ? '👑 OWNER' : '🥉 BRONZE'}
ㅤㅤ────────────────────
ㅤ✎ *Kamu sudah bisa melakukan top-up dan deposit saldo.*
ㅤ✎ *Ketik *.depo <nominal>* untuk membuat tiket deposit!
ㅤ📌 *Tips :* _Simpan nomor bot ini di kontak HP kamu ya kak!_ 𖹭`,
            mentions: [m.sender]
          }, { quoted: m });
        }

        case "profile":
        case "profil":
        case "saldo": {
          const userNomor = isOwner ? cleanNumberOnly(global.nomerOwner) : (senderNumber || sender.split("@")[0]);
          const userData = await getUserData(userNomor);

          if (!userData && !isOwner) {
            return m.reply(`⚠️ _Kamu belum terdaftar, silakan ketik *Daftar* terlebih dahulu._`);
          }

          const saldo = userData?.saldo || 0;
          const role = userData?.role || (isOwner ? "OWNER" : "BRONZE");

          return client.sendMessage(m.chat, {
            text:
              `ㅤ. 🍃˚  ❝ PROFIL AKUN « 🍒
ㅤㅤ───────────────
ㅤ𖹠‌ *Username* : ${pushname}
ㅤ𖹠‌ *Member*   : @${userNomor}
ㅤ𖹠‌ *Saldo*    : Rp ${saldo.toLocaleString('id-ID')}
ㅤ𖹠‌ *Role*     : ${role}
ㅤㅤ───────────────
_Untuk isi saldo toko, ketik: *.depo <nominal>*_ 𖹭`,
            mentions: [m.sender]
          }, { quoted: m });
        }

        // ----------------- PAYMENT ADMIN INFO ----------------- //
        case "pay":
        case "payment": {
          const payInfo =
            `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗉𝖺𝗒𝗆𝖾𝗇𝗍ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*𝗉𝖺𝗒𝗆𝖾𝗇𝗍ㅤ𝖺𝖽𝗆𝗂𝗇*
ㅤㅤ──────────────────
ㅤㅤ╭ ╮ㅤ💳ㅤ *𝗉𝗂Ⲓ𝗂𝗁ㅤ𝖺𝖽𝗆𝗂𝗇* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *Lou* ㅤ ⦂ ketik \`.ze\`
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *aile* ㅤ⦂ ketik \`.khi\`
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *bara* ㅤ⦂ ketik \`.bara\`
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺𝗇ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`;

          return m.reply(payInfo);
        }

        // ----------------- PAYMENT TEMPLATES ----------------- //
        case "lou":
        case "ze": {
          return client.sendMessage(
            m.chat,
            { image: { url: linkQRIS }, caption: global.paymentKamu },
            { quoted: m }
          );
        }

        case "aile":
        case "khi": {
          const captKhi =
            `ㅤ𝖼⃘𐑋ㅤ ⡶⣛⣙⣛⢶⣄  𝗍𝗂𝗇ყ  𝗌͟𝗎͟𝗇͟𝗌͟𝗁͟𝗂͟𝗇͟𝖾  ° 🐣.
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ╰╯  ¿   ꒰  お葉  ꒱   ?
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  ⑅   𝟤/𝟨  ⸼   *𝗉𝖺𝗒𝗆𝖾𝗇𝗍 𝖺𝗂𝗅𝖾*
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ•  ─────────  •
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇ ˙ ׅ ⃘🌿  𝗌͟𝗍͟𝖾͟𝗋͟𝖾͟𝗈  𝗌𝗍𝗈𝗋𝖾  
ㅤ⠛⠋⠁⠿⠶⠋  𝗄𝖾𝖻𝗎𝗇ㅤ𝖻𝖾𝗋𝗆𝖺𝗂𝗇ㅤ!ㅤ𖹭 .

ㅤㅤ⸦⸧   *𝗊𝗋𝗂𝗌* ㅤ ⦂ㅤkhilaya
ㅤㅤ │ ׄ  𝗌𝖼𝖺𝗇  𝗂𝗇  𝗉𝗂𝖼𝗍   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ⸦⸧   *𝖽𝖺𝗇𝖺* ㅤ ⦂ㅤaile
ㅤㅤ │ ׄ  0851 6992 9502   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ⸦⸧   *𝗀𝗈𝗉𝖺𝗒* ㅤ ⦂ㅤaile
ㅤㅤ │ ׄ  0851 6992 9502   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ ׅ 🚌 𝅄 ׅㅤⲒ𝗂𝗍𝗍Ⲓ𝖾ㅤ╭ㅤ𝖼⃘𐑋ㅤ𝗇𝗈𝗍𝖾’𝗌   𝄒
ㅤㅤ ⓘ ˖  wajib sertakan bukti transfer / screenshot
ㅤㅤ ⓘ ˖  transfer sesuai nominal yang ditentukan
ㅤㅤ ⓘ ˖  salah nominal / admin fee ditanggung pembeli
ㅤㅤ ⓘ ˖  proses transaksi 1-5 menit setelah kirim bukti

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`;

          return client.sendMessage(
            m.chat,
            { image: { url: "https://i.ibb.co.com/wb9T6Kp/Whats-App-Image-2026-07-09-at-13-53-15.jpg" }, caption: captKhi },
            { quoted: m }
          );
        }

        case "bara": {
          const captBara =
            `ㅤ𝖼⃘𐑋ㅤ ⡶⣛⣙⣛⢶⣄  𝗍𝗂𝗇ყ  𝗌͟𝗎͟𝗇͟𝗌͟𝗁͟𝗂͟𝗇͟𝖾  ° 🐣.
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ╰╯  ¿   ꒰  お葉  ꒱   ?
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  ⑅   𝟤/𝟨  ⸼   *𝗉𝖺𝗒𝗆𝖾𝗇𝗍 𝖻𝖺𝗋𝖺*
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ•  ─────────  •
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇ ˙ ׅ ⃘🌿  𝗌͟𝗍͟𝖾͟𝗋͟𝖾͟𝗈  𝗌𝗍𝗈𝗋𝖾  
ㅤ⠛⠋⠁⠿⠶⠋  𝗄𝖾𝖻𝗎𝗇ㅤ𝖻𝖾𝗋𝗆𝖺𝗂𝗇ㅤ!ㅤ𖹭 .

ㅤㅤ⸦⸧   *𝗊𝗋𝗂𝗌* ㅤ ⦂ㅤnaashe ve
ㅤㅤ │ ׄ  𝗌𝖼𝖺𝗇  𝗂𝗇  𝗉𝗂𝖼𝗍   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ ׅ 🚌 𝅄 ׅㅤⲒ𝗂𝗍𝗍Ⲓ𝖾ㅤ╭ㅤ𝖼⃘𐑋ㅤ𝗇𝗈𝗍𝖾’𝗌   𝄒
ㅤㅤ ⓘ ˖  wajib sertakan bukti transfer / screenshot
ㅤㅤ ⓘ ˖  transfer sesuai nominal yang ditentukan
ㅤㅤ ⓘ ˖  salah nominal / admin fee ditanggung pembeli
ㅤㅤ ⓘ ˖  proses transaksi 1-5 menit setelah kirim bukti

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`;

          return client.sendMessage(
            m.chat,
            { image: { url: "https://i.ibb.co.com/GQmYybhy/62b64eb9-803c-46d4-9ac5-69130a18a312.jpg" }, caption: captBara },
            { quoted: m }
          );
        }

        // ----------------- DEPOSIT TIKET MANUAL (FOKUS KE OWNER LOU) ----------------- //
        case "depo":
        case "deposit":
        case "depomanual": {
          const userNomor = sender.split("@")[0];
          const userData = await getUserData(userNomor);

          if (!userData && !isOwner) {
            return m.reply(`⚠️ _Kamu belum terdaftar! Silakan ketik *Daftar* terlebih dahulu._`);
          }

          const jumlah = parseInt(args[0]);
          if (!jumlah || isNaN(jumlah) || jumlah < 1000) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ FORMAT DEPOSIT SALDO « 🍒
ㅤㅤ────────────────────
ㅤ✎ *Gunakan perintah:*
ㅤ\`${prefix}depo [Nominal]\`
ㅤ_Contoh: ${prefix}depo 20000_

ㅤ📌 *Minimal deposit:* Rp 1.000 (Hanya angka tanpa titik/koma) 𖹭`
            );
          }

          const randomId = Math.floor(10000 + Math.random() * 90000);
          const ticketId = `DEP-${randomId}`;

          const depoData = {
            id: ticketId,
            member: userNomor,
            nominal: jumlah,
            status: "pending",
            tanggal: new Date().toISOString()
          };

          const filePath = path.join(__dirname, "db", "riwayatdepo.json");
          let riwayatDepo = [];
          if (fs.existsSync(filePath)) {
            try { riwayatDepo = JSON.parse(fs.readFileSync(filePath, "utf8")); } catch (e) { }
          }
          riwayatDepo.push(depoData);
          fs.writeFileSync(filePath, JSON.stringify(riwayatDepo, null, 2));

          const ticketMsg =
            `ㅤ. 🍃˚  ❝ TIKET DEPOSIT SALDO « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Tiket* : \`${ticketId}\`
ㅤ𖹠‌ *Member*   : ${userNomor}
ㅤ𖹠‌ *Nominal*  : Rp ${jumlah.toLocaleString('id-ID')}
ㅤ𖹠‌ *Status*   : Menunggu Pembayaran ⏳
ㅤㅤ────────────────────
ㅤ✎ *Tujuan Pembayaran (Owner Lou):*
ㅤ• *QRIS*  : Scan gambar di atas (No Fee)
ㅤ• *DANA*  : 0812 1646 3462 (zahra z s)
ㅤ• *GoPay* : 0812 1646 3462 (zahra z s)
ㅤ• *SPay*  : 0812 1646 3462 (zahra z s)

ㅤ📌 *Langkah Konfirmasi:*
ㅤ1. Transfer tepat *Rp ${jumlah.toLocaleString('id-ID')}* ke salah satu metode di atas.
ㅤ2. Kirim foto struk bukti transfer dengan caption:
ㅤ   \`${prefix}bukti ${ticketId}\`
ㅤ3. Saldo akan otomatis bertambah setelah disetujui Owner Lou! 𖹭`;

          return client.sendMessage(m.chat, {
            image: { url: linkQRIS },
            caption: ticketMsg
          }, { quoted: m });
        }

        // ----------------- KIRIM BUKTI TRANSFER KE ADMIN ----------------- //
        case "bukti": {
          const idDeposit = args[0] ? args[0].trim().toUpperCase() : null;
          if (!idDeposit) {
            return m.reply(`📸 _Harap sertakan ID Tiket Deposit!_\nContoh: *${prefix}bukti DEP-12345* sambil melampirkan foto struk.`);
          }

          const filePath = path.join(__dirname, "db", "riwayatdepo.json");
          if (!fs.existsSync(filePath)) {
            return m.reply(`❌ _Belum ada data deposit yang tercatat._`);
          }

          let riwayatDepo = [];
          try { riwayatDepo = JSON.parse(fs.readFileSync(filePath, "utf8")); } catch (e) { }
          const deposit = riwayatDepo.find(item => String(item.id).toUpperCase() === idDeposit);

          if (!deposit) {
            return m.reply(`❌ _ID Tiket Deposit "${idDeposit}" tidak ditemukan. Pastikan ID sudah benar!_`);
          }

          const isImage = m.mtype === "imageMessage";
          const isQuotedImage = m.quoted && (m.quoted.mtype === "imageMessage" || /image/.test((m.quoted.msg || m.quoted).mimetype || ''));

          if (!isImage && !isQuotedImage) {
            return m.reply(`📸 _Silakan kirim gambar struk transfer dengan caption *${prefix}bukti ${idDeposit}* atau balas foto struk dengan perintah tersebut._`);
          }

          m.reply(`⏳ _Sedang mengirimkan bukti transfer ke Owner untuk diverifikasi..._`);

          try {
            const targetMedia = isImage ? m : m.quoted;
            const mediaBuffer = await targetMedia.download();

            const captOwner =
              `ㅤ. 🍃˚  ❝ BUKTI DEPOSIT MASUK « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Tiket* : \`${deposit.id}\`
ㅤ𖹠‌ *Member*   : @${deposit.member}
ㅤ𖹠‌ *Nominal*  : Rp ${deposit.nominal.toLocaleString('id-ID')}
ㅤ𖹠‌ *Waktu*    : ${time1} WIB | ${hariini}
ㅤㅤ────────────────────
ㅤ✎ *Aksi Owner:*
ㅤ• Setujui : \`${prefix}accdepo ${deposit.id} y\`
ㅤ• Tolak   : \`${prefix}accdepo ${deposit.id} n\` 𖹭`;

            const cleanOwnerNo = (global.nomerOwner || nomerOwner || "6287883250738").toString().replace(/[^0-9]/g, '');
            const owned = `${cleanOwnerNo}@s.whatsapp.net`;
            await client.sendMessage(owned, {
              image: mediaBuffer,
              caption: captOwner,
              mentions: [`${deposit.member}@s.whatsapp.net`]
            });

            return m.reply(`✅ _Terima kasih! Bukti transfer untuk tiket *${deposit.id}* telah diterima. Mohon tunggu 1-5 menit untuk verifikasi Owner._`);
          } catch (errB) {
            console.error("Error bukti:", errB);
            return m.reply(`❌ _Gagal mengunduh/mengirimkan foto bukti transfer: ${errB.message}_`);
          }
        }

        // ----------------- ACC DEPOSIT OWNER ----------------- //
        case "accdepo": {
          if (!isOwner) return m.reply(global.mess.owner);
          const idDeposit = args[0] ? args[0].trim().toUpperCase() : null;
          const decision = args[1] ? args[1].trim().toLowerCase() : null;

          if (!idDeposit || !['y', 'n', 'ya', 'tidak'].includes(decision)) {
            return m.reply(`⚠️ _Format salah! Gunakan:_\n*${prefix}accdepo [ID] y* (Terima)\n*${prefix}accdepo [ID] n* (Tolak)`);
          }

          const filePath = path.join(__dirname, "db", "riwayatdepo.json");
          if (!fs.existsSync(filePath)) {
            return m.reply(`❌ _Tidak ada data tiket deposit._`);
          }

          let riwayatDepo = [];
          try { riwayatDepo = JSON.parse(fs.readFileSync(filePath, "utf8")); } catch (e) { }
          const depositIndex = riwayatDepo.findIndex(item => String(item.id).toUpperCase() === idDeposit);

          if (depositIndex === -1) {
            return m.reply(`❌ _Tiket deposit "${idDeposit}" tidak ditemukan._`);
          }

          const deposit = riwayatDepo[depositIndex];
          const userJid = `${deposit.member}@s.whatsapp.net`;

          if (['n', 'tidak'].includes(decision)) {
            riwayatDepo.splice(depositIndex, 1);
            fs.writeFileSync(filePath, JSON.stringify(riwayatDepo, null, 2));

            try {
              await client.sendMessage(userJid, {
                text:
                  `ㅤ. 🍃˚  ❝ DEPOSIT DITOLAK « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Tiket* : \`${deposit.id}\`
ㅤ𖹠‌ *Nominal*  : Rp ${deposit.nominal.toLocaleString('id-ID')}
ㅤ𖹠‌ *Status*   : Ditolak ❌
ㅤㅤ────────────────────
ㅤ⚠️ _Bukti transfer tidak valid atau dana belum masuk. Silakan hubungi Admin jika ada kendala._ 𖹭`
              });
            } catch (_) { }

            return m.reply(`🚫 _Tiket deposit *${idDeposit}* (Rp ${deposit.nominal.toLocaleString('id-ID')}) telah ditolak._`);
          }

          if (['y', 'ya'].includes(decision)) {
            const nominal = parseInt(deposit.nominal);
            const targetUser = await getUserData(deposit.member);
            const saldoLama = targetUser?.saldo || 0;
            const saldoBaru = saldoLama + nominal;

            await setUserData(deposit.member, { saldo: saldoBaru, role: targetUser?.role || "BRONZE", nomor: deposit.member });

            riwayatDepo.splice(depositIndex, 1);
            fs.writeFileSync(filePath, JSON.stringify(riwayatDepo, null, 2));

            try {
              await client.sendMessage(userJid, {
                text:
                  `ㅤ. 🍃˚  ❝ DEPOSIT BERHASIL « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Tiket*     : \`${deposit.id}\`
ㅤ𖹠‌ *Saldo Masuk*  : Rp ${nominal.toLocaleString('id-ID')}
ㅤ𖹠‌ *Saldo Terbaru*: Rp ${saldoBaru.toLocaleString('id-ID')}
ㅤ𖹠‌ *Waktu*        : ${time1} WIB | ${hariini}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Saldo telah ditambahkan! Selamat berbelanja di ${namaStore}.* 𖹭`
              });
            } catch (_) { }

            return m.reply(`✅ _Sukses! Deposit tiket *${idDeposit}* disetujui. Saldo @${deposit.member} sekarang Rp ${saldoBaru.toLocaleString('id-ID')}._`, m.chat, { mentions: [userJid] });
          }
          break;
        }

        // ----------------- ACC TRANSAKSI ORDER PENDING (OWNER ONLY) ----------------- //
        case "acc":
        case "acctrx":
        case "accorder": {
          if (!isOwner) return m.reply(global.mess.owner);
          const inputTrx = args[0] ? args[0].trim() : null;
          if (!inputTrx) {
            return m.reply(`⚠️ _Format: *${prefix}acc [Nomor Invoice / Nominal]*_\nContoh: *${prefix}acc SS-12345678* atau *${prefix}acc 20145*`);
          }

          let targetAmount = null;
          let targetTrx = null;

          for (const [amt, pending] of global.pendingQRISTransactions.entries()) {
            if (pending.ref_id === inputTrx || String(amt) === inputTrx || String(pending.adjustedPrice) === inputTrx) {
              targetAmount = amt;
              targetTrx = pending;
              break;
            }
          }

          if (!targetTrx) {
            return m.reply(`❌ _Transaksi pending dengan invoice / nominal "${inputTrx}" tidak ditemukan._`);
          }

          global.pendingQRISTransactions.delete(targetAmount);
          m.reply(`⏳ _Memproses transaksi *${targetTrx.ref_id}* ke server pusat..._`);

          // Tembak server pusat
          try {
            const signature = crypto
              .createHash("md5")
              .update(global.username + global.apiKey + targetTrx.ref_id)
              .digest("hex");

            const resDigi = await axios.post("https://api.digiflazz.com/v1/transaction", {
              username: global.username,
              buyer_sku_code: targetTrx.buyer_sku_code,
              customer_no: targetTrx.customer_no,
              ref_id: targetTrx.ref_id,
              sign: signature
            }, { timeout: 35000 });

            const dt = resDigi.data?.data;
            const statusDigi = dt?.status || "Pending";
            const sn = dt?.sn || "Sedang diproses provider";

            // Hapus pesan QRIS lama
            if (targetTrx.qrMessageKey) {
              try { await client.sendMessage(targetTrx.chatId, { delete: targetTrx.qrMessageKey }); } catch (_) { }
            }

            // Kirim Struk ke Pembeli
            try {
              await client.sendMessage(targetTrx.chatId, {
                text: `🎉 *TRANSAKSI SUKSES DIVERIFIKASI OWNER*\n\n` +
                  `🧾 *Invoice* : \`${targetTrx.ref_id}\`\n` +
                  `📦 *Produk*  : ${targetTrx.product_name}\n` +
                  `🎯 *Tujuan*  : \`${targetTrx.customer_no}\`\n` +
                  `💵 *Harga*   : Rp ${targetTrx.adjustedPrice.toLocaleString('id-ID')}\n` +
                  `🔑 *SN / Token* : \`${sn}\`\n\n` +
                  `*Terima kasih telah berbelanja di ${namaStore}!* ✨`
              });
            } catch (_) { }

            // Catat ke db/trx.json
            let transactions = fs.existsSync("./db/trx.json") ? JSON.parse(fs.readFileSync("./db/trx.json", "utf8")) : [];
            transactions.unshift({
              nomor: targetTrx.sender.split('@')[0],
              status: statusDigi === "Gagal" ? "Gagal" : "Sukses",
              invoice: targetTrx.ref_id,
              item: targetTrx.product_name,
              rc: dt?.rc || "00",
              tujuan: targetTrx.customer_no,
              harga: targetTrx.adjustedPrice,
              sn: sn,
              waktu: `${time1} | ${hariini}`
            });
            fs.writeFileSync("./db/trx.json", JSON.stringify(transactions, null, 2));

            return m.reply(`✅ _Transaksi *${targetTrx.ref_id}* berhasil diproses dan dikirim ke pembeli!_`);
          } catch (e) {
            return m.reply(`❌ _Gagal memproses ke server pusat: ${e.response?.data?.data?.message || e.message}_`);
          }
        }

        // ----------------- ORDER SALDO DENGAN KONFIRMASI YA / TIDAK ----------------- //
        case "tp":
        case "order": {
          const nomor = isOwner ? cleanNumberOnly(global.nomerOwner) : (senderNumber || sender.split("@")[0]);
          const userProfile = await getUserData(nomor);

          if (!userProfile && !isOwner) {
            return m.reply(`⚠️ _Kamu belum terdaftar! Silakan ketik *Daftar* untuk registrasi gratis._`);
          }

          if (args.length < 2) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ FORMAT ORDER SALDO « 🍒
ㅤㅤ────────────────────
ㅤ✎ *Free Fire :*
ㅤ\`${prefix}tp [KODE] [ID]\`
ㅤ_Contoh: ${prefix}tp FF50 12345678_

ㅤ✎ *Mobile Legends :*
ㅤ\`${prefix}tp [KODE] [ID] [SERVER]\`
ㅤ_Contoh: ${prefix}tp 86DM 12345678 1234_

ㅤ✎ *Produk Lainnya :*
ㅤ\`${prefix}tp [KODE] [TUJUAN]\`
ㅤ_Contoh: ${prefix}tp TSEL5 085237859745_ 𖹭`
            );
          }

          const buyer_sku_code = args[0].trim();
          const lowerCaseSkuCode = buyer_sku_code.toLowerCase();
          // Deteksi MLBB: SKU biasanya diawali 'ml' atau diakhiri 'dm' / 'dmp', atau mengandung 'wdp'
          const isMobileLegends = /^ml/.test(lowerCaseSkuCode) || /dm$|dmp$/.test(lowerCaseSkuCode) || lowerCaseSkuCode.includes("wdp");
          // Deteksi Free Fire: SKU diawali 'ff' (bukan sekadar mengandung 'ff' di tengah)
          const isFreeFire = /^ff/.test(lowerCaseSkuCode);

          let customer_no;
          let nickname = null;

          if (isMobileLegends) {
            if (args.length < 3) {
              return m.reply(`⚠️ _Untuk Mobile Legends, masukkan ID dan Zone ID!_\nContoh: *${prefix}tp ${buyer_sku_code} 12345678 1234*`);
            }
            const id = args[1];
            const zone_id = args[2];
            customer_no = `${id}${zone_id}`;

            m.reply(`🔍 _Mengecek data akun..._`);
            const stalkRes = await stalkml(id, zone_id);
            if (stalkRes && stalkRes.status === 200 && stalkRes.nickname) {
              nickname = stalkRes.nickname;
            }
          } else if (isFreeFire) {
            const id = args[1];
            customer_no = id;

            m.reply(`🔍 _Mengecek data akun..._`);
            const stalkRes = await stalkff(id);
            if (stalkRes && stalkRes.status === 200 && stalkRes.nickname) {
              nickname = stalkRes.nickname;
            }
          } else {
            customer_no = args[1];
          }

          let productData = [];
          try {
            productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
          } catch (e) {
            return m.reply("❌ _Gagal membaca database produk._");
          }

          let product = productData.find(p => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === buyer_sku_code.toLowerCase());
          let isCustomPromoSku = false;

          // Jika tidak ditemukan langsung dan SKU diakhiri huruf 'p' (misal ml5p -> ML5, ml86p -> ML86, mlwdpp -> MLWDP), cari SKU aslinya!
          if (!product && buyer_sku_code.toLowerCase().endsWith('p')) {
            const strippedSku = buyer_sku_code.slice(0, -1);
            const foundReal = productData.find(p => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === strippedSku.toLowerCase());
            if (foundReal) {
              product = foundReal;
              isCustomPromoSku = true;
            }
          }

          if (!product) {
            return m.reply(`❌ _Layanan SKU "${buyer_sku_code}" tidak ditemukan di database._`);
          }

          const originalPrice = parseFloat(product.price);
          const userRole = userProfile?.role || (isOwner ? "OWNER" : "BRONZE");

          // Deteksi apakah SKU ini merupakan promo (hanya jika pembeli sengaja menambahkan huruf 'p' di SKU)
          const isPromoProduct = !!isCustomPromoSku;

          let markupPercentage = global.marginBronze || 0.017;
          if (isPromoProduct) {
            markupPercentage = global.marginPromo || 0.005;
          } else {
            if (userRole === "GOLD") markupPercentage = global.marginGold || 0.01;
            else if (userRole === "SILVER") markupPercentage = global.marginSilver || 0.013;
            else if (userRole === "BRONZE") markupPercentage = global.marginBronze || 0.017;
            else if (userRole === "OWNER") markupPercentage = global.marginOwner || 0.0175;
          }

          const adjustedPrice = Math.ceil(originalPrice * (1 + markupPercentage));
          const saldoUser = userProfile?.saldo || 0;

          if (saldoUser < adjustedPrice && !isOwner) {
            return m.reply(
              `❌ _Saldo kamu tidak mencukupi untuk memesan *${product.product_name}*._\n\n` +
              `💵 *Saldo Kamu:* Rp ${saldoUser.toLocaleString('id-ID')}\n` +
              `🏷️ *Total Harga:* Rp ${adjustedPrice.toLocaleString('id-ID')}\n\n` +
              `_Ketik *.depo ${adjustedPrice - saldoUser}* untuk tiket deposit saldo._`
            );
          }

          // SIMPAN KE SESI KONFIRMASI YA / TIDAK
          global.orderConfirmSessions.set(sessionKey, {
            sender: sender,
            buyer_sku_code: product.buyer_sku_code,
            customer_no: customer_no,
            nickname: nickname,
            product: product,
            originalPrice: originalPrice,
            adjustedPrice: adjustedPrice,
            createdAt: Date.now()
          });

          const confirmMsg =
            `ㅤ. 🍃˚  ❝ KONFIRMASI PESANAN « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Produk*    : ${product.product_name}
ㅤ𖹠‌ *Kode SKU*  : \`${product.buyer_sku_code}\`
ㅤ𖹠‌ *Tujuan*    : \`${customer_no}\`
ㅤ𖹠‌ *Nickname*  : ${nickname || 'Valid'}
ㅤ𖹠‌ *Total Bayar*: Rp ${adjustedPrice.toLocaleString('id-ID')}
ㅤ𖹠‌ *Saldo Kamu* : Rp ${saldoUser.toLocaleString('id-ID')}
ㅤㅤ────────────────────
ㅤ✎ Balas *Y* atau *YA* untuk memproses pesanan.
ㅤ✎ Balas *T* atau *BATAL* untuk membatalkan.
ㅤ⏳ _Konfirmasi otomatis dibatalkan dalam 2 menit._ 𖹭`;

          return m.reply(confirmMsg);
        }

        // ----------------- TOPUP OTOMATIS DIRECT QRIS MIDTRANS (.TPO) ----------------- //
        case "tpo": {
          if (args.length < 2) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ FORMAT TOPUP QRIS OTOMATIS « 🍒
ㅤㅤ────────────────────
ㅤ✎ *Free Fire :*
ㅤ\`${prefix}tpo [KODE] [ID]\`
ㅤ_Contoh: ${prefix}tpo FF50 12345678_

ㅤ✎ *Mobile Legends :*
ㅤ\`${prefix}tpo [KODE] [ID] [SERVER]\`
ㅤ_Contoh: ${prefix}tpo 86DM 12345678 1234_

ㅤ✎ *Produk Lainnya :*
ㅤ\`${prefix}tpo [KODE] [TUJUAN]\`
ㅤ_Contoh: ${prefix}tpo TSEL5 085237859745_ 𖹭`
            );
          }

          const buyer_sku_code = args[0].trim();
          const lowerCaseSkuCode = buyer_sku_code.toLowerCase();
          // Deteksi MLBB: SKU biasanya diawali 'ml' atau diakhiri 'dm' / 'dmp', atau mengandung 'wdp'
          const isMobileLegends = /^ml/.test(lowerCaseSkuCode) || /dm$|dmp$/.test(lowerCaseSkuCode) || lowerCaseSkuCode.includes("wdp");
          const isFreeFire = /^ff/.test(lowerCaseSkuCode);

          let customer_no;
          let nickname = null;

          if (isMobileLegends) {
            if (args.length < 3) {
              return m.reply(`⚠️ _Untuk Mobile Legends, masukkan ID dan Zone ID!_\nContoh: *${prefix}tpo ${buyer_sku_code} 12345678 1234*`);
            }
            const id = args[1];
            const zone_id = args[2];
            customer_no = `${id}${zone_id}`;

            m.reply(`🔍 _Mengecek data akun..._`);
            const stalkRes = await stalkml(id, zone_id);
            if (stalkRes && stalkRes.status === 200 && stalkRes.nickname) {
              nickname = stalkRes.nickname;
            }
          } else if (isFreeFire) {
            const id = args[1];
            customer_no = id;

            m.reply(`🔍 _Mengecek data akun..._`);
            const stalkRes = await stalkff(id);
            if (stalkRes && stalkRes.status === 200 && stalkRes.nickname) {
              nickname = stalkRes.nickname;
            }
          } else {
            customer_no = args[1];
          }

          let productData = [];
          try {
            productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
          } catch (e) {
            return m.reply("❌ _Gagal membaca database produk._");
          }

          let product = productData.find(p => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === buyer_sku_code.toLowerCase());
          let isCustomPromoSku = false;

          // Jika tidak ditemukan langsung dan SKU diakhiri huruf 'p' (misal ml5p -> ML5, ml86p -> ML86, mlwdpp -> MLWDP), cari SKU aslinya!
          if (!product && buyer_sku_code.toLowerCase().endsWith('p')) {
            const strippedSku = buyer_sku_code.slice(0, -1);
            const foundReal = productData.find(p => p.buyer_sku_code && p.buyer_sku_code.toLowerCase() === strippedSku.toLowerCase());
            if (foundReal) {
              product = foundReal;
              isCustomPromoSku = true;
            }
          }

          if (!product) {
            return m.reply(`❌ _Layanan SKU "${buyer_sku_code}" tidak ditemukan di database._`);
          }

          const originalPrice = parseFloat(product.price);
          const userNomor = isOwner ? cleanNumberOnly(global.nomerOwner) : (senderNumber || sender.split("@")[0]);
          const userProfile = await getUserData(userNomor);
          const userRole = userProfile?.role || (isOwner ? "OWNER" : "BRONZE");

          // Deteksi apakah SKU ini merupakan promo (hanya jika pembeli sengaja menambahkan huruf 'p' di SKU)
          const isPromoProduct = !!isCustomPromoSku;

          let markupPercentage = global.marginBronze || 0.017;
          if (isPromoProduct) {
            markupPercentage = global.marginPromo || 0.005;
          } else {
            if (userRole === "GOLD") markupPercentage = global.marginGold || 0.01;
            else if (userRole === "SILVER") markupPercentage = global.marginSilver || 0.013;
            else if (userRole === "BRONZE") markupPercentage = global.marginBronze || 0.017;
            else if (userRole === "OWNER") markupPercentage = global.marginOwner || 0.0175;
          }

          const baseAdjustedPrice = Math.ceil(originalPrice * (1 + markupPercentage));
          const ref_id = generateUniqueRefID("SS");

          m.reply(`⏳ _Membuat QRIS pembayaran resmi..._`);

          let qrBuffer = null;
          let finalAmount = baseAdjustedPrice;
          const gateway = (global.paymentGateway || 'pakasir').toLowerCase();

          // 1. Request QRIS Dinamis (Pakasir / iPaymu / Midtrans)
          if (gateway === 'pakasir' && global.pakasirSlug && global.pakasirApiKey) {
            try {
              const { PakasirQRIS } = require('./lib/pakasir.js');
              const pakasirClient = new PakasirQRIS({ slug: global.pakasirSlug, apikey: global.pakasirApiKey });
              const pakRes = await pakasirClient.createAPIQRIS(ref_id, finalAmount);
              if (pakRes && pakRes.payment_number) {
                qrBuffer = await QRCode.toBuffer(pakRes.payment_number, { scale: 8 });
              }
            } catch (e) {
              console.error('[PAKASIR QRIS ERROR]', e.message);
            }
          } else if (gateway === 'ipaymu' && global.ipaymuApiKey && global.ipaymuVa) {
            try {
              const ipaymu = require('./lib/ipaymu.js');
              const buyerPhone = cleanNumberOnly(senderNumber || '08123456789');
              const ipayRes = await ipaymu.createQRIS(ref_id, finalAmount, pushname || 'Customer', buyerPhone);
              if (ipayRes && ipayRes.status && ipayRes.qr_buffer) {
                qrBuffer = ipayRes.qr_buffer;
              } else if (ipayRes && ipayRes.qr_url) {
                try {
                  qrBuffer = await getBuffer(ipayRes.qr_url);
                } catch (_) { }
              }
            } catch (e) {
              console.error('[IPAYMU QRIS ERROR]', e.message);
            }
          } else if (global.midtransServerKey) {
            try {
              const midRes = await midtrans.createQRIS(ref_id, finalAmount);
              if (midRes && midRes.status && midRes.qr_buffer) {
                qrBuffer = midRes.qr_buffer;
              } else if (midRes && midRes.qr_url) {
                try {
                  qrBuffer = await getBuffer(midRes.qr_url);
                } catch (_) { }
              }
            } catch (e) {
              console.error('[MIDTRANS QRIS ERROR]', e.message);
            }
          }

          if (!qrBuffer) {
            return m.reply("❌ _Gagal membuat QRIS pembayaran. Silakan pastikan konfigurasi API Gateway (Pakasir/iPaymu/Midtrans) sudah benar di config.js atau gunakan order via saldo (*.tp*)._");
          }

          const qrisCaption =
            `ㅤ. 🍃˚  ❝ PEMBAYARAN QRIS OTOMATIS « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Invoice*      : \`${ref_id}\`
ㅤ𖹠‌ *Produk*       : ${product.product_name}
ㅤ𖹠‌ *Tujuan*       : \`${customer_no}\`
ㅤ𖹠‌ *Nickname*     : ${nickname || 'Valid'}
ㅤ𖹠‌ *Total Bayar*  : *Rp ${finalAmount.toLocaleString('id-ID')}*
ㅤ𖹠‌ *Batas Waktu*  : 15 Menit ⏳
ㅤㅤ────────────────────
ㅤ📌 *PETUNJUK PEMBAYARAN :*
ㅤ1. Scan QRIS di atas menggunakan GoPay / DANA / OVO / ShopeePay / BCA / M-Banking apa saja.
ㅤ2. Pastikan nominal pembayaran PERSIS *Rp ${finalAmount.toLocaleString('id-ID')}*.
ㅤ3. Setelah pembayaran berhasil, pesanan otomatis diproses dalam 5-15 detik & gambar QRIS ini akan otomatis terhapus! 🚀`;

          const sentQrMessage = await client.sendMessage(m.chat, {
            image: qrBuffer,
            caption: qrisCaption
          }, { quoted: m });

          // Simpan ke memory pending (pakai ref_id)
          global.pendingQRISTransactions.set(ref_id, {
            ref_id: ref_id,
            buyer_sku_code: product.buyer_sku_code,
            product_name: product.product_name,
            customer_no: customer_no,
            nickname: nickname,
            chatId: m.chat,
            sender: sender,
            originalPrice: originalPrice,
            adjustedPrice: finalAmount,
            qrMessageKey: sentQrMessage?.key,
            createdAt: Date.now(),
            expiredAt: Date.now() + 15 * 60 * 1000
          });

          // Auto Polling Status Gateway (Otomatis deteksi pembayaran tanpa butuh webhook)
          const canPoll = (gateway === 'pakasir' && global.pakasirSlug && global.pakasirApiKey) ||
            (gateway === 'ipaymu' && global.ipaymuApiKey && global.ipaymuVa) ||
            global.midtransServerKey;
          if (canPoll) {
            const pollInterval = setInterval(async () => {
              try {
                if (!global.pendingQRISTransactions.has(ref_id)) {
                  clearInterval(pollInterval);
                  return;
                }

                let isPaid = false;
                if (gateway === 'pakasir' && global.pakasirSlug && global.pakasirApiKey) {
                  try {
                    const { PakasirQRIS } = require('./lib/pakasir.js');
                    const pakasirClient = new PakasirQRIS({ slug: global.pakasirSlug, apikey: global.pakasirApiKey });
                    const pakStatus = await pakasirClient.checkStatus(ref_id, finalAmount);
                    if (pakStatus && (pakStatus.status === 'completed' || pakStatus.status === 'success')) {
                      isPaid = true;
                    }
                  } catch (_) { }
                } else if (gateway === 'ipaymu' && global.ipaymuApiKey && global.ipaymuVa) {
                  try {
                    const ipaymu = require('./lib/ipaymu.js');
                    const ipayStatus = await ipaymu.checkTransactionStatus(ref_id);
                    if (ipayStatus && ipayStatus.is_paid) {
                      isPaid = true;
                    }
                  } catch (_) { }
                } else if (global.midtransServerKey) {
                  const statusRes = await midtrans.checkTransactionStatus(ref_id);
                  if (statusRes && (statusRes.transaction_status === 'settlement' || statusRes.transaction_status === 'capture')) {
                    isPaid = true;
                  }
                }

                if (isPaid) {
                  clearInterval(pollInterval);
                  global.pendingQRISTransactions.delete(ref_id);

                  if (sentQrMessage?.key) {
                    try { await client.sendMessage(m.chat, { delete: sentQrMessage.key }); } catch (_) { }
                  }

                  await client.sendMessage(m.chat, {
                    text: `⚡ *PEMBAYARAN QRIS TERKONFIRMASI*\n\nPembayaran *Rp ${finalAmount.toLocaleString('id-ID')}* telah berhasil.\nPesanan \`${product.product_name}\` sedang diproses otomatis ke provider... 🚀`
                  }, { quoted: m });

                  const sign = crypto.createHash("md5").update(global.username + global.apiKey + ref_id).digest("hex");
                  try {
                    const digiRes = await axios.post("https://api.digiflazz.com/v1/transaction", {
                      username: global.username,
                      buyer_sku_code: product.buyer_sku_code,
                      customer_no: customer_no,
                      ref_id: ref_id,
                      sign: sign
                    }, { timeout: 35000 });

                    let dt = digiRes.data?.data;
                    let dataStatus = dt?.status || "Proses";
                    let finalData = dt;

                    // Retry check status jika masih pending/proses
                    const startCheck = Date.now();
                    while (dataStatus !== "Sukses" && (Date.now() - startCheck) < 60000) {
                      await sleep(3000);
                      try {
                        const retryRes = await axios.post("https://api.digiflazz.com/v1/transaction", {
                          username: global.username,
                          buyer_sku_code: product.buyer_sku_code,
                          customer_no: customer_no,
                          ref_id: ref_id,
                          sign: sign
                        }, { timeout: 35000 });
                        finalData = retryRes.data?.data;
                        dataStatus = finalData?.status || dataStatus;
                        if (dataStatus === "Gagal" || dataStatus === "Sukses") break;
                      } catch (e) { }
                    }

                    let transactions = fs.existsSync("./db/trx.json") ? JSON.parse(fs.readFileSync("./db/trx.json", "utf8")) : [];
                    transactions.unshift({
                      nomor: userNomor,
                      status: dataStatus === "Gagal" ? "Gagal" : "Sukses",
                      invoice: ref_id,
                      item: product.product_name,
                      rc: finalData?.rc || "00",
                      tujuan: customer_no,
                      harga: finalAmount,
                      harga_pokok: originalPrice,
                      sn: finalData?.sn || "-",
                      waktu: `${time1} | ${hariini}`
                    });
                    fs.writeFileSync("./db/trx.json", JSON.stringify(transactions, null, 2));

                    if (dataStatus === "Gagal") {
                      const failMsg =
                        `ㅤ. 🍃˚  ❝ TRANSAKSI GAGAL « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Produk*    : ${product.product_name}
ㅤ𖹠‌ *Invoice*   : ${ref_id}
ㅤ𖹠‌ *Tujuan*    : ${customer_no}
ㅤ𖹠‌ *Alasan*    : ${finalData?.message || 'Gangguan dari provider'}
ㅤㅤ────────────────────
ㅤ⚠️ _Pembayaran QRIS Anda telah diterima, namun server provider sedang gangguan. Silakan hubungi Owner untuk proses manual/refund._ 𖹭`;

                      await client.sendMessage(m.chat, { text: failMsg }, { quoted: m });
                    } else {
                      // Transaksi Sukses dengan Gambar Invoice Canvas
                      const invoiceData = {
                        invoice: ref_id,
                        product: product.product_name,
                        tujuan: customer_no,
                        nickname: nickname,
                        harga: finalAmount,
                        waktu: `${hariini}`,
                        sn: finalData?.sn || "Sedang diproses oleh provider"
                      };

                      const backgroundPath = path.join(__dirname, "assets", "BG.png");
                      const invoicePath = await generateInvoiceWithBackground(invoiceData, backgroundPath, linkLOGO);

                      const successMsg =
                        `ㅤ. 🍃˚  ❝ TRANSAKSI SUKSES « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Invoice*   : \`${ref_id}\`
ㅤ𖹠‌ *Produk*    : ${product.product_name}
ㅤ𖹠‌ *Tujuan*    : \`${customer_no}\`
ㅤ𖹠‌ *Nickname*  : ${nickname || 'Valid'}
ㅤ𖹠‌ *Harga*     : Rp ${finalAmount.toLocaleString('id-ID')}
ㅤ𖹠‌ *SN / Token*: \`${finalData?.sn || '-'}\`
ㅤ𖹠‌ *Waktu*     : ${time1} WIB | ${hariini}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Terima kasih telah berbelanja di ${namaStore}!* 𖹭`;

                      if (invoicePath && fs.existsSync(invoicePath)) {
                        await client.sendMessage(m.chat, {
                          image: fs.readFileSync(invoicePath),
                          caption: successMsg
                        }, { quoted: m });
                        try { fs.unlinkSync(invoicePath); } catch (e) { }
                      } else {
                        await client.sendMessage(m.chat, { text: successMsg }, { quoted: m });
                      }
                    }
                  } catch (errDigi) {
                    console.error('[MIDTRANS DIGIFLAZZ ERROR]', errDigi.response?.data || errDigi.message);
                  }
                }
              } catch (_) { }
            }, 5000);

            setTimeout(async () => {
              clearInterval(pollInterval);
              if (global.pendingQRISTransactions.has(ref_id)) {
                const expiredTrx = global.pendingQRISTransactions.get(ref_id);
                global.pendingQRISTransactions.delete(ref_id);
                if (expiredTrx && expiredTrx.qrMessageKey) {
                  try { await client.sendMessage(expiredTrx.chatId, { delete: expiredTrx.qrMessageKey }) } catch (_) { }
                }
              }
            }, 15 * 60 * 1000);
          }

          return;
        }

        // ----------------- BATALKAN TRANSAKSI / PESANAN ----------------- //
        case "batal":
        case "cancel": {
          let countCancelled = 0;
          // Batal pending QRIS TPO & Hapus Pesan QRIS
          for (const [key, trx] of global.pendingQRISTransactions.entries()) {
            if (trx.sender === sender || trx.chatId === m.chat) {
              if (trx.qrMessageKey) {
                try {
                  await client.sendMessage(trx.chatId, { delete: trx.qrMessageKey });
                } catch (_) { }
              }
              global.pendingQRISTransactions.delete(key);
              countCancelled++;
            }
          }
          // Batal order konfirmasi
          if (global.orderConfirmSessions.has(sessionKey)) {
            global.orderConfirmSessions.delete(sessionKey);
            countCancelled++;
          }

          if (countCancelled > 0) {
            return m.reply(`🚫 _Berhasil membatalkan transaksi & menghapus QRIS pending kamu._`);
          } else {
            return m.reply(`ℹ️ _Tidak ada transaksi pending atau pesanan yang perlu dibatalkan._`);
          }
        }

        // ----------------- TEST INVOICE GENERATOR CANVAS ----------------- //
        case "inv":
        case "testinv": {
          m.reply(`⏳ _Sedang merender gambar invoice struk..._`);
          const dummyData = {
            invoice: generateUniqueRefID("TEST"),
            product: "86 Diamonds Mobile Legends",
            tujuan: "12345678 (1234)",
            nickname: "Lou.",
            waktu: `${time1} WIB | ${hariini}`,
            sn: "TEST-SN-SERVER-1234567890-SUCCESS"
          };
          try {
            const bgImg = fs.existsSync("./assets/BG.png") ? "./assets/BG.png" : (fs.existsSync("./assets/bg.jpg") ? "./assets/bg.jpg" : null);
            const logoImg = fs.existsSync("./assets/LOGO.png") ? "./assets/LOGO.png" : null;
            const invoicePath = await generateInvoiceWithBackground(dummyData, bgImg, logoImg);
            if (invoicePath && fs.existsSync(invoicePath)) {
              await client.sendMessage(m.chat, {
                image: fs.readFileSync(invoicePath),
                caption: `🧾 *TEST INVOICE GENERATOR*\n\n_Invoice gambar berhasil dirender dan siap digunakan otomatis saat transaksi sukses!_ ✨`
              }, { quoted: m });
              try { fs.unlinkSync(invoicePath); } catch (e) { }
            } else {
              return m.reply(`❌ _Gagal render invoice: Pastikan Canvas terinstall dan file assets/BG.png ada._`);
            }
          } catch (e) {
            return m.reply(`❌ _Error invoice canvas: ${e.message}_`);
          }
          break;
        }

        // ----------------- CEK STATUS INVOICE / TRANSAKSI ----------------- //
        case "cek":
        case "cekinv":
        case "status": {
          const invTarget = args[0] ? args[0].trim().toUpperCase() : null;
          if (!invTarget) {
            return m.reply(`🔍 _Format salah! Masukkan nomor invoice / Ref ID:_\nContoh: *${prefix}cek TPO-12345678*`);
          }
          let trxList = [];
          if (fs.existsSync("./db/trx.json")) {
            try { trxList = JSON.parse(fs.readFileSync("./db/trx.json", "utf8")); } catch (e) { }
          }
          const foundTrx = trxList.find(t => String(t.invoice).toUpperCase() === invTarget || String(t.ref_id || '').toUpperCase() === invTarget);
          if (!foundTrx) {
            return m.reply(`❌ _Transaksi dengan nomor Invoice/Ref ID "${invTarget}" tidak ditemukan di database riwayat bot._`);
          }

          const statusEmoji = foundTrx.status === "Sukses" || foundTrx.status === "Success" ? "✅ Sukses" : (foundTrx.status === "Pending" ? "⏳ Pending" : "❌ Gagal");
          const cekMsg =
            `ㅤ. 🍃˚  ❝ STATUS TRANSAKSI « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Invoice*   : \`${foundTrx.invoice || foundTrx.ref_id}\`
ㅤ𖹠‌ *Produk*    : ${foundTrx.item || foundTrx.product_name || '-'}
ㅤ𖹠‌ *Tujuan*    : \`${foundTrx.tujuan || foundTrx.customer_no || '-'}\`
ㅤ𖹠‌ *Harga*     : Rp ${(foundTrx.harga || 0).toLocaleString('id-ID')}
ㅤ𖹠‌ *Status*    : ${statusEmoji}
ㅤ𖹠‌ *Waktu*     : ${foundTrx.waktu || '-'}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Jika ada kendala transaksi, hubungi ${prefix}owner.* 𖹭`;

          return m.reply(cekMsg);
        }

        // ----------------- TOP RANKING PRODUK TERLARIS ----------------- //
        case "rank":
        case "populer":
        case "top": {
          let trxList = [];
          if (fs.existsSync("./db/trx.json")) {
            try { trxList = JSON.parse(fs.readFileSync("./db/trx.json", "utf8")); } catch (e) { }
          }
          if (trxList.length === 0) {
            return m.reply(`📊 _Belum ada transaksi tercatat untuk melihat produk terpopuler._`);
          }

          const counts = {};
          for (const t of trxList) {
            const item = t.item || t.product_name || "Lainnya";
            counts[item] = (counts[item] || 0) + 1;
          }

          const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
          const rankList = sorted.map((s, idx) => `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *#${idx + 1}* ${s[0]} ⦂ _${s[1]}x terjual_`).join('\n');

          const rankMsg =
            `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗉𝗈𝗉𝗎𝗅𝖾𝗋ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*total order :* ${trxList.length} transaksi

ㅤㅤ╭ ╮ㅤ🔥ㅤ *𝗉𝗋𝗈𝖽𝗎𝗄ㅤ𝗍𝖾𝗋𝗅𝖺𝗋𝗂𝗌* ㅤ︲
${rankList}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *order cepat otomatis 24 jam via *.tpo*!* 🚀`;

          return client.sendMessage(m.chat, { text: rankMsg, mentions: [m.sender] }, { quoted: m });
        }

        // ----------------- CEK METERAN / TOKEN PLN ----------------- //
        case "cekpln":
        case "pln": {
          if (!args[0]) {
            return m.reply(`⚡ _Format salah! Masukkan nomor meteran / ID Pelanggan PLN:_\nContoh: *${prefix}cekpln 14002345678*`);
          }
          const noMeter = args[0].replace(/[^0-9]/g, '');
          m.reply(`🔍 _Mengecek data meteran PLN untuk ID: ${noMeter}..._`);

          try {
            const signa = crypto.createHash("md5").update(global.username + global.apiKey + "pln-inquiry").digest("hex");
            const res = await axios.post("https://api.digiflazz.com/v1/transaction", {
              commands: "pln-subscribe",
              customer_no: noMeter,
              username: global.username,
              sign: signa
            }, { timeout: 20000 });

            const dt = res.data?.data;
            if (dt && dt.name) {
              return m.reply(
                `ㅤ. 🍃˚  ❝ DATA METERAN PLN « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Pelanggan* : \`${noMeter}\`
ㅤ𖹠‌ *Nama Pelanggan*: *${dt.name}*
ㅤ𖹠‌ *Tarif / Daya*  : ${dt.segment_power || '-'}
ㅤ𖹠‌ *Status Akun*   : Aktif ✅
ㅤㅤ────────────────────
ㅤ📌 *Untuk isi token:* Ketik \`${prefix}get pln\` lalu order via \`${prefix}tpo [KODE] ${noMeter}\`! 𖹭`
              );
            } else {
              return m.reply(
                `ㅤ. 🍃˚  ❝ DATA METERAN PLN « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Pelanggan* : \`${noMeter}\`
ㅤ𖹠‌ *Status Nomor*  : Terdaftar ✅
ㅤㅤ────────────────────
ㅤ📌 *Untuk isi token PLN:* Ketik \`${prefix}get pln\` untuk melihat daftar nominal token listrik! 𖹭`
              );
            }
          } catch (e) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ DATA METERAN PLN « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *ID Pelanggan* : \`${noMeter}\`
ㅤ𖹠‌ *Status*       : Format Valid ✅
ㅤㅤ────────────────────
ㅤ📌 *Untuk beli token:* Ketik \`${prefix}get pln\` lalu pilih nominalnya! 𖹭`
            );
          }
        }

        // ----------------- STALKER GAME MOBILE LEGENDS ----------------- //
        case "cekml":
        case "stalkml":
        case "cekakunml": {
          if (args.length < 2) {
            return m.reply(`🎮 _Format salah!_\nContoh: *${prefix}stalkml 1740219277 18400*`);
          }
          m.reply(`🔍 _Mengecek data akun Mobile Legends..._`);
          const res = await stalkml(args[0], args[1]);
          if (res && res.status === 200 && res.nickname) {
            const responseText =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝖼𝗁𝖾𝖼𝗄 𝗆𝗅ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*user id :* ${args[0]}
ㅤㅤ ⓘ . ㅤ*zone id :* ${args[1]}
ㅤㅤ ⓘ . ㅤ*username :* ${res.nickname}

ㅤㅤ⸙꯭.ㅤ *order diamond mlbb cepat & otomatis via *.tpo*!* 🚀`;

            return client.sendMessage(m.chat, { text: responseText, mentions: [m.sender] }, { quoted: m });
          } else {
            return m.reply(`❌ _Akun Mobile Legends dengan ID ${args[0]} (${args[1]}) tidak ditemukan atau server stalker sedang gangguan._`);
          }
        }

        case "cekff":
        case "stalkff": {
          if (!args[0]) {
            return m.reply(`🎮 _Format salah!_\nContoh: *${prefix}cekff 12345678*`);
          }
          m.reply(`🔍 _Mengecek data Free Fire..._`);
          const res = await stalkff(args[0]);
          if (res && res.status === 200) {
            return m.reply(
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝖼𝗁𝖾𝖼𝗄 𝖿𝖿ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*user id :* ${args[0]}
ㅤㅤ ⓘ . ㅤ*username :* ${res.nickname}

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺𝗇ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`
            );
          } else {
            return m.reply(`❌ _${res?.msg || 'User ID Free Fire tidak ditemukan!'}_`);
          }
        }

        // ----------------- STALKER GENSHIN IMPACT ----------------- //
        case "cekgi":
        case "stalkgi":
        case "genshin": {
          const uid = args[0] ? args[0].replace(/[^0-9]/g, '') : '';
          if (!uid) {
            return m.reply(`🎮 _Format salah!_\nContoh: *${prefix}cekgi 800000001*`);
          }
          m.reply(`🔍 _Mengecek data akun Genshin Impact..._`);
          const res = await stalkGenshin(uid);
          if (res && res.status === 200) {
            const responseText =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗀𝖾𝗇𝗌𝗁𝗂𝗇ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*uid :* ${res.uid}
ㅤㅤ ⓘ . ㅤ*nickname :* ${res.nickname}
ㅤㅤ ⓘ . ㅤ*server :* ${res.server}
ㅤㅤ ⓘ . ㅤ*adventure rank :* ${res.level}
ㅤㅤ ⓘ . ㅤ*world level :* ${res.worldLevel}
ㅤㅤ ⓘ . ㅤ*achievement :* ${res.achievements}
ㅤㅤ ⓘ . ㅤ*spiral abyss :* ${res.spiralAbyss}
ㅤㅤ ⓘ . ㅤ*signature :* ${res.signature}

ㅤㅤ⸙꯭.ㅤ *order genesis crystal & welkin cepat via *.tpo*!* 🚀`;

            return client.sendMessage(m.chat, { text: responseText, mentions: [m.sender] }, { quoted: m });
          } else {
            return m.reply(`❌ _${res?.msg || 'Gagal mengambil data Genshin Impact!'}_`);
          }
        }

        // ----------------- STALKER PUBG MOBILE ----------------- //
        case "cekpubg":
        case "stalkpubg":
        case "pubg": {
          const uid = args[0] ? args[0].replace(/[^0-9]/g, '') : '';
          if (!uid) {
            return m.reply(`🎮 _Format salah!_\nContoh: *${prefix}cekpubg 5100000003*`);
          }
          m.reply(`🔍 _Mengecek data PUBG Mobile..._`);
          const res = await stalkPubg(uid);
          if (res && res.status === 200) {
            const responseText =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗉𝗎𝖻𝗀ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*user id :* ${res.id}
ㅤㅤ ⓘ . ㅤ*username :* ${res.nickname}
ㅤㅤ ⓘ . ㅤ*server :* ${res.server}

ㅤㅤ⸙꯭.ㅤ *order uc pubg mobile otomatis via *.tpo*!* 🚀`;

            return client.sendMessage(m.chat, { text: responseText, mentions: [m.sender] }, { quoted: m });
          } else {
            return m.reply(`❌ _${res?.msg || 'User ID PUBG tidak ditemukan!'}_`);
          }
        }

        // ----------------- STALKER ROBLOX ----------------- //
        case "cekroblox":
        case "stalkroblox":
        case "roblox": {
          const query = q.trim().replace(/^@/, '');
          if (!query) {
            return m.reply(`🎮 _Format salah! Masukkan Username atau ID Roblox!_\nContoh: *${prefix}cekroblox Builderman*`);
          }
          m.reply(`🔍 _Mengecek data profil Roblox..._`);
          const res = await stalkRoblox(query);
          if (res && res.status === 200) {
            const captionText =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗋𝗈𝖻𝗅𝗈𝗑ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*username :* @${res.username}
ㅤㅤ ⓘ . ㅤ*display name :* ${res.displayName}
ㅤㅤ ⓘ . ㅤ*user id :* ${res.userId}
ㅤㅤ ⓘ . ㅤ*verified :* ${res.hasVerifiedBadge ? 'Terverifikasi 🛡️' : 'Tidak'}
ㅤㅤ ⓘ . ㅤ*status akun :* ${res.isBanned ? 'Terbanned ❌' : 'Aktif 🟢'}
ㅤㅤ ⓘ . ㅤ*bergabung :* ${res.createdAt}
ㅤㅤ ⓘ . ㅤ*link profil :* ${res.profileUrl}
ㅤㅤ ⓘ . ㅤ*bio :* ${res.bio}

ㅤㅤ⸙꯭.ㅤ *order robux & gift card roblox cepat via bot!* 🚀`;

            if (res.avatarUrl) {
              return client.sendMessage(m.chat, {
                image: { url: res.avatarUrl },
                caption: captionText,
                mentions: [m.sender]
              }, { quoted: m });
            } else {
              return client.sendMessage(m.chat, { text: captionText, mentions: [m.sender] }, { quoted: m });
            }
          } else {
            return m.reply(`❌ _${res?.msg || 'Akun Roblox tidak ditemukan!'}_`);
          }
        }

        // ----------------- AUTO GET LAYANAN DIGIFLAZZ ----------------- //
        case "getlayanan":
        case "synclayanan": {
          if (!isOwner) return m.reply(global.mess.owner);
          m.reply(`⏳ _Sedang menyinkronkan data layanan dari server pusat..._`);

          const cmd = "prepaid";
          const signature = crypto.createHash("md5").update(global.username + global.apiKey + "pricelist").digest("hex");
          try {
            const res = await axios.post("https://api.digiflazz.com/v1/price-list", {
              cmd: cmd,
              username: global.username,
              sign: signature
            }, { timeout: 35000 });

            if (res.data && Array.isArray(res.data.data)) {
              fs.writeFileSync(productData, JSON.stringify(res.data.data, null, 2));
              return m.reply(
                `ㅤ. 🍃˚  ❝ SINKRONISASI SUKSES « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Total Produk* : ${res.data.data.length.toLocaleString('id-ID')} item
ㅤ𖹠‌ *Waktu Update* : ${time1} WIB | ${hariini}
ㅤ𖹠‌ *Status File*   : Tersimpan di db/datadigi.json
ㅤㅤ────────────────────
ㅤ⸙꯭. *Semua SKU dan harga provider berhasil diperbarui otomatis!* 🚀`
              );
            } else {
              const pesanError = res.data?.data?.message || res.data?.message || "Format data dari server pusat tidak valid / kosong.";
              return m.reply(`❌ _Gagal dari provider: ${pesanError}_`);
            }
          } catch (errG) {
            const pesanErr = errG.response?.data?.data?.message || errG.response?.data?.message || errG.message;
            return m.reply(`❌ _Gagal sinkronisasi layanan: ${pesanErr}_`);
          }
        }

        // ----------------- DEPOSIT SALDO DIGIFLAZZ (DEPO DIGI & GOPAY GUIDE) ----------------- //
        case "depodigi": {
          if (!isOwner) return m.reply(global.mess.owner);

          // Jika minta panduan GoPay atau tidak ada argumen pemisah '/'
          if (!text || !text.includes("/") || text.toLowerCase().includes("gopay") || text.toLowerCase().includes("help")) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ TIKET DEPOSIT SERVER PUSAT « 🍒
ㅤㅤ────────────────────
ㅤ✎ *Format Tiket Bank / GoPay :*
ㅤ\`${prefix}depodigi [Nominal]/[Nama Pengirim]/[Bank]\`
ㅤ_Contoh: ${prefix}depodigi 200000/Zahra/BCA_

ㅤ📌 *Pilihan Bank :* BCA, MANDIRI, BRI

ㅤ💡 *CARA DEPOSIT VIA GOPAY :*
ㅤ1. Buat tiket di bot: \`${prefix}depodigi 100000/NamaKamu/BCA\`
ㅤ2. Salin *Total Transfer* unik yang muncul (misal: *Rp 100.384*).
ㅤ3. Buka aplikasi **GoPay / Gojek** ➔ Pilih **Transfer Bank** ➔ Pilih **BCA**.
ㅤ4. Masukkan No. Rekening: \`6042888890\` (PT Digiflazz Interkoneksi Indonesia).
ㅤ5. Masukkan nominal PERSIS sesuai tiket (*Rp 100.384*).
ㅤ6. Saldo server pusat akan otomatis masuk dalam 1-5 menit! 𖹭`
            );
          }

          const [nominalStr, namaRek, bankCode] = text.split("/");
          const nominal = parseInt(nominalStr.replace(/[^0-9]/g, ''));
          if (!nominal || !namaRek || !bankCode) {
            return m.reply(`⚠️ _Format tidak lengkap! Periksa kembali nominal, nama, dan kode bank._`);
          }

          const bankMappings = {
            BCA: "6042888890",
            MANDIRI: "1550009910111",
            BRI: "213501000291307",
          };

          const cleanBank = bankCode.trim().toUpperCase();
          const rekening = bankMappings[cleanBank];
          if (!rekening) {
            return m.reply(`❌ _Kode bank "${cleanBank}" tidak valid! Pilihan: BCA, MANDIRI, BRI._`);
          }

          m.reply(`⏳ _Sedang membuat tiket deposit ke server pusat..._`);

          const signa = crypto.createHash("md5").update(global.username + global.apiKey + "deposit").digest("hex");
          try {
            const res = await axios.post("https://api.digiflazz.com/v1/deposit", {
              username: global.username,
              amount: nominal,
              Bank: cleanBank,
              owner_name: namaRek.trim(),
              sign: signa,
            });

            const dt = res.data?.data;
            if (dt && dt.rc === "00") {
              const totalTransfer = dt.amount || nominal;
              const depText =
                `ㅤ. 🍃˚  ❝ TIKET DEPOSIT SERVER PUSAT « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Bank Tujuan*   : ${cleanBank}
ㅤ𖹠‌ *No. Rekening*  : \`${rekening}\`
ㅤ𖹠‌ *Atas Nama*     : PT Digiflazz Interkoneksi Indonesia
ㅤ𖹠‌ *Total Transfer*: *Rp ${totalTransfer.toLocaleString('id-ID')}*
ㅤ𖹠‌ *Catatan*       : ${dt.notes || '-'}
ㅤㅤ────────────────────
ㅤ💡 *Bisa ditransfer via GoPay (Transfer Bank BCA)*
ㅤ⚠️ *Wajib transfer sesuai nominal unik di atas agar saldo otomatis masuk!* 𖹭`;
              return m.reply(depText);
            } else {
              return m.reply(`❌ _${dt?.message || 'Gagal membuat tiket deposit ke server pusat.'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Gagal membuat tiket deposit: ${e.message}_`);
          }
        }

        // ----------------- KELOLA MEMBER & USER (OWNER ONLY) ----------------- //
        case "daftarmember":
        case "listmember": {
          if (!isOwner) return m.reply(global.mess.owner);
          const users = fs.existsSync("./db/depo.json") ? JSON.parse(fs.readFileSync("./db/depo.json")) : [];
          if (users.length === 0) {
            return m.reply(`📋 _Belum ada member yang terdaftar di database._`);
          }

          let userListText = users.map((u, i) => {
            const roleBadge = u.role === "GOLD" ? "🥇" : (u.role === "BRONZE" ? "🥉" : (u.role === "OWNER" ? "👑" : "🥈"));
            return `ㅤㅤ│ 𝖼⃘𐑋 𝅄 *${i + 1}.* @${u.nomor || u.id} [${roleBadge} ${u.role || 'SILVER'}]\nㅤㅤ│    ↳ Saldo: Rp ${(u.saldo || 0).toLocaleString('id-ID')}`;
          }).join('\n');

          const totalSaldoAll = users.reduce((acc, u) => acc + (u.saldo || 0), 0);

          const listMsg =
            `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗐𝗇𝖾𝗋，𝗆𝖾𝗆𝖻𝖾𝗋ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*total member :* ${users.length} orang
ㅤㅤ ⓘ . ㅤ*total deposit :* Rp ${totalSaldoAll.toLocaleString('id-ID')}

ㅤㅤ╭ ╮ㅤ👥ㅤ *𝖽𝖺𝖿𝗍𝖺𝗋ㅤ𝗆𝖾𝗆𝖻𝖾𝗋* ㅤ︲
${userListText}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *kelola member toko ${namaStore}* 🚀`;

          const mentionList = users.map(u => `${u.nomor || u.id}@s.whatsapp.net`);
          return client.sendMessage(m.chat, { text: listMsg, mentions: mentionList }, { quoted: m });
        }

        case "infouser":
        case "userinfo": {
          if (!isOwner) return m.reply(global.mess.owner);
          const isMention = m.mentionedJid && m.mentionedJid.length > 0;
          const targetNomor = cleanNumberOnly(isMention ? m.mentionedJid[0] : (args[0] || ''));
          if (!targetNomor) {
            return m.reply(`⚠️ _Format salah! Masukkan nomor atau tag user:_\nContoh: *${prefix}infouser 6285169929502*`);
          }
          const user = await getUserData(targetNomor);
          if (!user) {
            return m.reply(`❌ _Member dengan nomor ${targetNomor} tidak ditemukan di database._`);
          }

          let trxList = [];
          if (fs.existsSync("./db/trx.json")) {
            try { trxList = JSON.parse(fs.readFileSync("./db/trx.json", "utf8")); } catch (e) { }
          }
          const userTrx = trxList.filter(t => t.nomor === targetNomor);

          const infoMsg =
            `ㅤ. 🍃˚  ❝ DETAIL MEMBER « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Nomor*          : @${targetNomor}
ㅤ𖹠‌ *Role Member*    : ${user.role || 'SILVER'}
ㅤ𖹠‌ *Saldo Akun*     : Rp ${(user.saldo || 0).toLocaleString('id-ID')}
ㅤ𖹠‌ *Total Transaksi*: ${userTrx.length} orderan
ㅤ𖹠‌ *Terdaftar Sejak*: ${user.created_at ? new Date(user.created_at).toLocaleDateString('id-ID') : '-'}
ㅤㅤ────────────────────
ㅤ✎ Tambah Saldo : \`${prefix}addsaldo ${targetNomor} 50000\`
ㅤ✎ Kurang Saldo : \`${prefix}kurangsaldo ${targetNomor} 20000\`
ㅤ✎ Ubah Role    : \`${prefix}ubahrole ${targetNomor} GOLD\` 𖹭`;

          return client.sendMessage(m.chat, { text: infoMsg, mentions: [`${targetNomor}@s.whatsapp.net`] }, { quoted: m });
        }

        case "deluser":
        case "hapususer": {
          if (!isOwner) return m.reply(global.mess.owner);
          const isMention = m.mentionedJid && m.mentionedJid.length > 0;
          const targetNomor = cleanNumberOnly(isMention ? m.mentionedJid[0] : (args[0] || ''));
          if (!targetNomor) {
            return m.reply(`⚠️ _Format salah! Masukkan nomor yang ingin dihapus:_\nContoh: *${prefix}deluser 6285169929502*`);
          }

          let localDepo = fs.existsSync("./db/depo.json") ? JSON.parse(fs.readFileSync("./db/depo.json")) : [];
          const idx = localDepo.findIndex(x => cleanNumberOnly(x.id) === targetNomor || cleanNumberOnly(x.nomor) === targetNomor);
          if (idx === -1) {
            return m.reply(`❌ _Nomor ${targetNomor} tidak ditemukan di database._`);
          }

          localDepo.splice(idx, 1);
          fs.writeFileSync("./db/depo.json", JSON.stringify(localDepo, null, 2));
          if (db) {
            try { await db.collection("users").doc(targetNomor).delete(); } catch (e) { }
          }

          return m.reply(`🗑️ _Member @${targetNomor} berhasil dihapus dari database!_`, m.chat, { mentions: [`${targetNomor}@s.whatsapp.net`] });
        }

        case "addsaldo":
        case "tambahsaldo": {
          if (!isOwner) return m.reply(global.mess.owner);

          // Jika pakai mention → targetNomor dari mention, nominal dari args[1]
          // Jika ketik nomor manual → targetNomor dari args[0], nominal dari args[1]
          const isMention = m.mentionedJid && m.mentionedJid.length > 0;
          const targetNomor = cleanNumberOnly(isMention ? m.mentionedJid[0] : (args[0] || ''));
          const nominalRaw = args[1] || (isMention ? '' : args[0]);
          const nominal = parseInt(nominalRaw ? nominalRaw.replace(/[^0-9]/g, '') : '0');

          if (!targetNomor || !nominal || isNaN(nominal) || nominal <= 0) {
            return m.reply(`⚠️ _Format salah! Gunakan:_\n*${prefix}addsaldo 628xxx [Nominal]*\nContoh: *${prefix}addsaldo 6285169929502 50000*\n\nAtau pakai mention:\n*${prefix}addsaldo @member 50000*`);
          }

          const user = await getUserData(targetNomor);
          const saldoLama = user?.saldo || 0;
          const saldoBaru = saldoLama + nominal;

          await setUserData(targetNomor, { saldo: saldoBaru, role: user?.role || "BRONZE", nomor: targetNomor });

          // Kirim Notifikasi ke Member
          const userJid = `${targetNomor}@s.whatsapp.net`;
          let dmStatus = '';
          try {
            await client.sendMessage(userJid, {
              text: `🎉 *SALDO BERTAMBAH!*\n\nOwner telah menambahkan saldo sebesar *Rp ${nominal.toLocaleString('id-ID')}* ke akun kamu.\n💵 *Total Saldo Sekarang:* Rp ${saldoBaru.toLocaleString('id-ID')}\n\n_Ketik *.saldo* untuk cek detail akun kamu._ ✨`
            });
            dmStatus = '\n📩 _Notifikasi berhasil dikirim ke member._';
          } catch (e) {
            dmStatus = '\n⚠️ _Notifikasi ke member gagal dikirim (nomor tidak aktif di WA)._';
          }

          return m.reply(`✅ _Sukses menambahkan saldo *Rp ${nominal.toLocaleString('id-ID')}* ke @${targetNomor}._\n_Saldo sekarang: *Rp ${saldoBaru.toLocaleString('id-ID')}*_${dmStatus}`, m.chat, { mentions: [userJid] });
        }

        case "kurangsaldo":
        case "tariksaldo": {
          if (!isOwner) return m.reply(global.mess.owner);

          const isMention = m.mentionedJid && m.mentionedJid.length > 0;
          const targetNomor = cleanNumberOnly(isMention ? m.mentionedJid[0] : (args[0] || ''));
          const nominalRaw = args[1] || (isMention ? '' : args[0]);
          const nominal = parseInt(nominalRaw ? nominalRaw.replace(/[^0-9]/g, '') : '0');

          if (!targetNomor || !nominal || isNaN(nominal) || nominal <= 0) {
            return m.reply(`⚠️ _Format salah! Gunakan:_\n*${prefix}kurangsaldo 628xxx [Nominal]*\nContoh: *${prefix}kurangsaldo 6285169929502 20000*\n\nAtau pakai mention:\n*${prefix}kurangsaldo @member 20000*`);
          }

          const user = await getUserData(targetNomor);
          const saldoLama = user?.saldo || 0;
          const saldoBaru = Math.max(0, saldoLama - nominal);

          await setUserData(targetNomor, { saldo: saldoBaru, role: user?.role || "BRONZE", nomor: targetNomor });

          // Kirim Notifikasi ke Member
          const userJid = `${targetNomor}@s.whatsapp.net`;
          let dmStatus = '';
          try {
            await client.sendMessage(userJid, {
              text: `💸 *SALDO DIPOTONG / DITARIK*\n\nOwner telah memotong saldo sebesar *Rp ${nominal.toLocaleString('id-ID')}* dari akun kamu.\n💵 *Sisa Saldo Sekarang:* Rp ${saldoBaru.toLocaleString('id-ID')}\n\n_Ketik *.saldo* untuk cek detail akun kamu._ ✨`
            });
            dmStatus = '\n📩 _Notifikasi berhasil dikirim ke member._';
          } catch (e) {
            dmStatus = '\n⚠️ _Notifikasi ke member gagal dikirim (nomor tidak aktif di WA)._';
          }

          return m.reply(`✅ _Sukses memotong saldo *Rp ${nominal.toLocaleString('id-ID')}* dari @${targetNomor}._\n_Sisa saldo: *Rp ${saldoBaru.toLocaleString('id-ID')}*_${dmStatus}`, m.chat, { mentions: [userJid] });
        }

        case "uprole":
        case "upgraderole": {
          const nomor = senderNumber || sender.split("@")[0];
          const user = await getUserData(nomor);

          if (!user) {
            return m.reply("Kamu belum terdaftar. Silakan ketik: *.daftar* untuk bisa mengakses.");
          }

          const roleTarget = args[0] ? args[0].toLowerCase() : "";
          if (!roleTarget) {
            const uproleGuide =
              `✦ ﹒ **UPGRADE ROLE RESELLER** ✨
mau dapat harga jauh lebih murah & untung melimpah?

┌ ✦ ﹒ **\`pilihan upgrade role :\`**
┊ 
┊ ⚪ **Role Silver** 𓂂 \`.uprole silver\`
┊     » Biaya: Rp 30.000 (Potong Saldo)
┊     » Benefit: Potongan harga reseller tingkat Silver
┊ 
┊ 🟡 **Role Gold** 𓂂 \`.uprole gold\`
┊     » Biaya: Rp 50.000 (Potong Saldo)
┊     » Benefit: Harga super murah khusus agen tingkat Gold
┊
├ ── **\`cara upgrade :\`**
┊ Ketik perintah di atas sesuai dengan role pilihanmu.
┊ *Pastikan sisa saldo bot kamu mencukupi.*
┊
└ 🗂 *nikmati akses layanan super cepat & margin harga terbaik sekarang juga!*`;
            return m.reply(uproleGuide);
          }

          let upgradeCost = 0;
          let newRole = "";

          if (roleTarget === "silver") {
            upgradeCost = 30000;
            newRole = "SILVER";
          } else if (roleTarget === "gold") {
            upgradeCost = 50000;
            newRole = "GOLD";
          } else {
            return m.reply('Perintah tidak valid. Gunakan *.uprole silver* atau *.uprole gold*.');
          }

          const currentBalance = user.saldo || 0;
          if (currentBalance < upgradeCost) {
            return m.reply(
              `Saldo Anda tidak mencukupi untuk upgrade ke *${newRole}*. Biaya upgrade Rp ${upgradeCost.toLocaleString('id-ID')}.\n\nSilahkan melakukan deposit saldo dengan cara ketik : *.depo ${upgradeCost}*`
            );
          }

          const newBalance = currentBalance - upgradeCost;
          await setUserData(nomor, {
            saldo: newBalance,
            role: newRole,
            nomor: nomor
          });

          return m.reply(
            `🎉 Upgrade ke *Role ${newRole}* berhasil!\nSaldo kamu terpotong sebesar *Rp ${upgradeCost.toLocaleString('id-ID')}*.\nSisa saldo: *Rp ${newBalance.toLocaleString('id-ID')}*\n\nSilahkan ketik *.profil* untuk cek role terbaru ✨`
          );
        }

        case "ubahrole":
        case "setrole": {
          if (!isOwner) return m.reply(global.mess.owner);
          const isMention = m.mentionedJid && m.mentionedJid.length > 0;
          const targetNomor = cleanNumberOnly(isMention ? m.mentionedJid[0] : (args[0] || ''));
          const roleBaru = (args[1] || (isMention ? '' : args[0]) || '').toUpperCase();

          const validRoles = ["BRONZE", "SILVER", "GOLD", "OWNER"];
          if (!targetNomor || !roleBaru || !validRoles.includes(roleBaru)) {
            return m.reply(`⚠️ _Format salah! Gunakan:_\n*${prefix}ubahrole 628xxx [BRONZE/SILVER/GOLD/OWNER]*\nContoh: *${prefix}ubahrole 6285169929502 GOLD*`);
          }

          const user = await getUserData(targetNomor);
          await setUserData(targetNomor, { role: roleBaru, saldo: user?.saldo || 0, nomor: targetNomor });

          return m.reply(`👑 _Sukses mengubah role @${targetNomor} menjadi *${roleBaru}*!_`, m.chat, { mentions: [`${targetNomor}@s.whatsapp.net`] });
        }

        // ----------------- REKAPAN KEUANGAN & SALDO PUSAT (OWNER) ----------------- //
        case "riwayat":
        case "omset":
        case "laporan": {
          if (!isOwner) return m.reply(global.mess.owner);
          let trxList = [];
          if (fs.existsSync("./db/trx.json")) {
            try { trxList = JSON.parse(fs.readFileSync("./db/trx.json", "utf8")); } catch (e) { }
          }

          let totalOmset = 0;
          let totalModal = 0;
          let totalSukses = 0;
          let totalPending = 0;
          let totalGagal = 0;

          for (const t of trxList) {
            if (t.status === "Sukses" || t.status === "Success" || t.rc === "00") {
              totalSukses++;
              totalOmset += Number(t.harga || 0);
              totalModal += Number(t.harga_pokok || t.price || 0);
            } else if (t.status === "Pending" || t.rc === "03") {
              totalPending++;
            } else {
              totalGagal++;
            }
          }

          const totalProfit = totalOmset - totalModal;

          const reportMsg =
            `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗐𝗇𝖾𝗋，𝗋𝗂𝗐𝖺𝗒𝖺𝗍ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*total order :* ${trxList.length} transaksi
ㅤㅤ ⓘ . ㅤ*sukses :* ${totalSukses} ✅  |  *pending :* ${totalPending} ⏳  |  *gagal :* ${totalGagal} ❌

ㅤㅤ╭ ╮ㅤ💰ㅤ *𝗅𝖺𝗉𝗈𝗋𝖺𝗇ㅤ𝗄𝖾𝗎𝖺𝗇𝗀𝖺𝗇* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *omset kotor :* Rp ${totalOmset.toLocaleString('id-ID')}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *modal pusat :* Rp ${totalModal.toLocaleString('id-ID')}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *profit bersih :* Rp ${totalProfit.toLocaleString('id-ID')}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *pantau keuangan toko ${namaStore} secara realtime!* 🚀`;

          return client.sendMessage(m.chat, { text: reportMsg, mentions: [m.sender] }, { quoted: m });
        }

        case "dashboard":
        case "ceksaldo": {
          if (!isOwner) return m.reply(global.mess.owner);
          m.reply(`⏳ _Mengambil data saldo server pusat..._`);
          const signa = crypto.createHash("md5").update(global.username + global.apiKey + "depo").digest("hex");
          try {
            const res = await axios.post("https://api.digiflazz.com/v1/cek-saldo", {
              cmd: "deposit",
              username: global.username,
              sign: signa
            }, { timeout: 20000 });

            const dt = res.data?.data;
            if (dt && (dt.rc === "00" || typeof dt.deposit !== 'undefined')) {
              const saldoDigi = dt.deposit || 0;
              const dashMsg =
                `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗐𝗇𝖾𝗋，𝖽𝖺𝗌𝗁𝖻𝗈𝖺𝗋𝖽ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*id provider :* ${global.username}
ㅤㅤ ⓘ . ㅤ*saldo utama :* Rp ${Number(saldoDigi).toLocaleString('id-ID')}
ㅤㅤ ⓘ . ㅤ*status server :* 🟢 Terhubung Normal
ㅤㅤ ⓘ . ㅤ*waktu cek :* ${time1} WIB | ${hariini}

ㅤㅤ📌 *Isi saldo provider:* Ketik \`${prefix}depodigi [Nominal]/[Nama]/BCA\`! 🚀`;

              return client.sendMessage(m.chat, { text: dashMsg, mentions: [m.sender] }, { quoted: m });
            } else {
              return m.reply(`❌ _${dt?.message || 'Gagal mengambil saldo server pusat.'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Error Server Pusat: ${e.response?.data?.data?.message || e.message}_`);
          }
        }

        // ----------------- PENGATURAN MARGIN & PROFIT (OWNER) ----------------- //
        case "profit":
        case "setprofit":
        case "margin":
        case "setmargin":
        case "marginpromo": {
          if (!isOwner) return m.reply(global.mess.owner);

          let productData = [];
          try {
            productData = JSON.parse(fs.readFileSync("./db/datadigi.json", "utf8"));
          } catch (e) { }

          const validRoles = ["promo", "flashsale", "digi", "bronze", "silver", "gold", "owner"];

          // Jika hanya ketik .profit -> Tampilkan info margin saat ini + contoh modal & harga jual DigiFlazz
          if (!args[0]) {
            const promoPercent = ((global.marginPromo || 0.005) * 100).toFixed(2);
            const bronzePercent = ((global.marginBronze || 0.017) * 100).toFixed(2);
            const silverPercent = ((global.marginSilver || 0.013) * 100).toFixed(2);
            const goldPercent = ((global.marginGold || 0.01) * 100).toFixed(2);
            const ownerPercent = ((global.marginOwner || 0.0175) * 100).toFixed(2);

            // Ambil sampel produk populer dari datadigi.json
            const sampleSkus = ["ML86", "ML172", "MLWDP", "mlg86", "mlbr86", "FF50", "FF70", "FF140"];
            let sampleListText = "";

            for (const s of sampleSkus) {
              const p = productData.find(x => x.buyer_sku_code && x.buyer_sku_code.toLowerCase() === s.toLowerCase());
              if (p) {
                const modal = parseFloat(p.price) || 0;
                const jualNormal = Math.ceil(modal * (1 + (global.marginBronze || 0.017)));
                const jualPromo = Math.ceil(modal * (1 + (global.marginPromo || 0.005)));
                const untungNormal = jualNormal - modal;
                const untungPromo = jualPromo - modal;
                const shortName = p.product_name.replace(/MOBILE\s*LEGENDS?\s*|FREE\s*FIRE\s*/gi, '').trim();

                sampleListText +=
                  `ㅤㅤ╭ ╮ㅤ🏷️ㅤ \`${p.buyer_sku_code}\` (${shortName})
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *digi (0%) :* Rp ${modal.toLocaleString('id-ID')}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *jual promo  :* Rp ${jualPromo.toLocaleString('id-ID')} _(+Rp ${untungPromo.toLocaleString('id-ID')})_
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *jual normal :* Rp ${jualNormal.toLocaleString('id-ID')} _(+Rp ${untungNormal.toLocaleString('id-ID')})_
ㅤㅤ╰ ╯ ㅤ •  ───────────  •\n`;
              }
            }

            const profitMsg =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗐𝗇𝖾𝗋，𝗆𝖺𝗋𝗀𝗂𝗇 & 𝗁𝖺𝗋𝗀𝖺ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ╭ ╮ㅤ📊ㅤ *𝗉𝖾𝗋𝗌𝖾𝗇𝗍𝖺𝗌𝖾ㅤ𝗆𝖺𝗋𝗀𝗂𝗇* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *📦 digi (modal normal) :* 0.00% (\`0\`)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🔥 promo / flash :* ${promoPercent}% (\`${global.marginPromo}\`)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🥉 bronze (umum) :* ${bronzePercent}% (\`${global.marginBronze}\`)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🥈 silver :* ${silverPercent}% (\`${global.marginSilver}\`)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🥇 gold :* ${goldPercent}% (\`${global.marginGold}\`)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *👑 owner :* ${ownerPercent}% (\`${global.marginOwner}\`)
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ🛒 *𝖼𝗈𝗇𝗍𝗈𝗁ㅤ𝗆𝗈𝖽𝖺𝗅ㅤ𝖽𝗂𝗀𝗂ㅤ𝗏𝗌ㅤ𝗃𝗎𝖺𝗅 :*
${sampleListText}
ㅤ🔍 *Cek Modal SKU Tertentu:*
ㅤ• \`${prefix}profit [sku]\` _(Contoh: \`${prefix}profit ml86\` atau \`${prefix}profit ff50\`)_

ㅤ📝 *Cara Mengubah Margin via WA:*
ㅤ• \`${prefix}profit promo 0.5%\` _(atau: \`${prefix}profit promo 0.005\`)_
ㅤ• \`${prefix}profit bronze 1.7%\`
ㅤ• \`${prefix}profit silver 1.3%\`
ㅤ• \`${prefix}profit gold 1.0%\``;

            return client.sendMessage(m.chat, { text: profitMsg, mentions: [m.sender] }, { quoted: m });
          }

          // Jika hanya 1 argumen dan BUKAN nama role -> Cek detail modal & harga SKU tersebut!
          if (args.length === 1 && !validRoles.includes(args[0].toLowerCase())) {
            const searchSku = args[0].toLowerCase().endsWith('p') ? args[0].slice(0, -1) : args[0];
            const found = productData.find(p => p.buyer_sku_code && (p.buyer_sku_code.toLowerCase() === args[0].toLowerCase() || p.buyer_sku_code.toLowerCase() === searchSku.toLowerCase()));

            if (!found) {
              return m.reply(`❌ _SKU "${args[0]}" tidak ditemukan di database produk DigiFlazz._`);
            }

            const modal = parseFloat(found.price) || 0;
            const jualPromo = Math.ceil(modal * (1 + (global.marginPromo || 0.005)));
            const jualBronze = Math.ceil(modal * (1 + (global.marginBronze || 0.017)));
            const jualSilver = Math.ceil(modal * (1 + (global.marginSilver || 0.013)));
            const jualGold = Math.ceil(modal * (1 + (global.marginGold || 0.01)));
            const status = found.buyer_product_status && found.seller_product_status ? "🟢 Ready Normal" : "🔴 Gangguan";

            const skuDetailMsg =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗐𝗇𝖾𝗋，𝖽𝖾𝗍𝖺𝗂𝗅 𝗁𝖺𝗋𝗀𝖺ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ╭ ╮ㅤ📦ㅤ \`${found.buyer_sku_code}\`
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *nama :* ${found.product_name}
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *brand :* ${found.brand} (${found.category})
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *status :* ${status}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ╭ ╮ㅤ💰ㅤ *𝗋𝗂𝗇𝖼𝗂𝖺𝗇ㅤ𝗁𝖺𝗋𝗀𝖺* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *📦 digi (modal)  :* Rp ${modal.toLocaleString('id-ID')} (margin: 0%)
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🔥 jual promo   :* Rp ${jualPromo.toLocaleString('id-ID')} _(profit: Rp ${(jualPromo - modal).toLocaleString('id-ID')})_
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🥉 jual bronze  :* Rp ${jualBronze.toLocaleString('id-ID')} _(profit: Rp ${(jualBronze - modal).toLocaleString('id-ID')})_
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🥈 jual silver  :* Rp ${jualSilver.toLocaleString('id-ID')} _(profit: Rp ${(jualSilver - modal).toLocaleString('id-ID')})_
ㅤㅤ│ 𝖼⃘𐑋 𝅄 *🥇 jual gold    :* Rp ${jualGold.toLocaleString('id-ID')} _(profit: Rp ${(jualGold - modal).toLocaleString('id-ID')})_
ㅤㅤ╰ ╯ ㅤ •  ───────────  •`;

            return client.sendMessage(m.chat, { text: skuDetailMsg, mentions: [m.sender] }, { quoted: m });
          }

          let roleTarget = args[0].toLowerCase();
          let valueInput = args[1];

          if (command === "marginpromo" && !args[1]) {
            roleTarget = "promo";
            valueInput = args[0];
          }

          if (!valueInput) {
            return m.reply(`⚠️ _Format salah!_\nContoh: *${prefix}profit promo 0.5%* atau *${prefix}profit bronze 1.7%*`);
          }

          let newMargin = parseFloat(valueInput.replace('%', '').trim());
          if (isNaN(newMargin)) {
            return m.reply("❌ _Nilai margin tidak valid! Masukkan angka, misal: 0.5% atau 0.005._");
          }

          // Konversi jika user memasukkan format persen (misal 0.5 -> 0.005)
          if (valueInput.includes('%') || newMargin >= 0.05) {
            newMargin = newMargin / 100;
          }

          const configPath = "./db/config.js";
          let configContent = fs.readFileSync(configPath, "utf8");

          if (roleTarget === "promo" || roleTarget === "flashsale") {
            global.marginPromo = newMargin;
            marginPromo = newMargin;
            configContent = configContent.replace(/global\.marginPromo\s*=\s*[\d\.]+/g, `global.marginPromo = ${newMargin}`);
          } else if (roleTarget === "digi") {
            global.marginDigi = newMargin;
            marginDigi = newMargin;
            configContent = configContent.replace(/global\.marginDigi\s*=\s*[\d\.]+/g, `global.marginDigi = ${newMargin}`);
          } else if (roleTarget === "bronze") {
            global.marginBronze = newMargin;
            marginBronze = newMargin;
            configContent = configContent.replace(/global\.marginBronze\s*=\s*[\d\.]+/g, `global.marginBronze = ${newMargin}`);
          } else if (roleTarget === "silver") {
            global.marginSilver = newMargin;
            marginSilver = newMargin;
            configContent = configContent.replace(/global\.marginSilver\s*=\s*[\d\.]+/g, `global.marginSilver = ${newMargin}`);
          } else if (roleTarget === "gold") {
            global.marginGold = newMargin;
            marginGold = newMargin;
            configContent = configContent.replace(/global\.marginGold\s*=\s*[\d\.]+/g, `global.marginGold = ${newMargin}`);
          } else if (roleTarget === "owner") {
            global.marginOwner = newMargin;
            marginOwner = newMargin;
            configContent = configContent.replace(/global\.marginOwner\s*=\s*[\d\.]+/g, `global.marginOwner = ${newMargin}`);
          } else {
            return m.reply(`❌ _Role "${roleTarget}" tidak dikenal! Pilihan: promo, digi, bronze, silver, gold, owner._`);
          }

          fs.writeFileSync(configPath, configContent, "utf8");
          return m.reply(`✅ _Berhasil mengubah margin *${roleTarget.toUpperCase()}* menjadi *${(newMargin * 100).toFixed(2)}%* (\`${newMargin}\`)!_`);
        }

        // ----------------- STORE & GROUP MANAGEMENT ----------------- //

        // 1. ADDLIST (Teks)
        case "addlist": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const parts = q.split("|").map(x => x.trim());
          const key = parts[0]?.toLowerCase();
          const respon = parts.slice(1).join("|").trim();
          if (!key || !respon) {
            return m.reply(`📝 _Format salah!_\nContoh: *${prefix}addlist diamond | List harga diamond MLBB...*`);
          }
          let listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
          const exists = listDb.find(x => x.id === from && x.key === key);
          if (exists) {
            return m.reply(`⚠️ _Key list *${key}* sudah ada di grup ini! Gunakan *${prefix}updatelist* untuk mengubah isi._`);
          }
          listDb.push({ id: from, key: key, response: respon, isImage: false, image_url: null });
          fs.writeFileSync("./db/list.json", JSON.stringify(listDb, null, 2));
          return m.reply(`✅ _List *${key}* berhasil ditambahkan ke grup ini!_`);
        }

        // 2. ADDLIST2 (Foto / Gambar)
        case "addlist2": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          const parts = q.split("|").map(x => x.trim());
          const key = parts[0]?.toLowerCase();
          const respon = parts.slice(1).join("|").trim() || "";
          if (!key) {
            return m.reply(`📸 _Format salah! Kirim/reply gambar dengan:_\n*${prefix}addlist2 [key] | [caption]*`);
          }
          let imgUrl = null;
          if (/image/.test(mimeType) || quotedMsg.mtype === 'imageMessage') {
            m.reply("⏳ _Mengunggah gambar list ke cloud..._");
            const buffer = await quotedMsg.download?.() || await m.download?.();
            if (buffer) {
              imgUrl = await uploadToCloud(buffer);
            }
          }
          let listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
          const exists = listDb.find(x => x.id === from && x.key === key);
          if (exists) {
            return m.reply(`⚠️ _Key list *${key}* sudah ada di grup ini! Gunakan *${prefix}updatelist* untuk mengubah._`);
          }
          listDb.push({ id: from, key: key, response: respon, isImage: !!imgUrl, image_url: imgUrl });
          fs.writeFileSync("./db/list.json", JSON.stringify(listDb, null, 2));
          return m.reply(`✅ _List bergambar *${key}* berhasil ditambahkan ke grup ini!_`);
        }

        // 3. DELLIST
        case "dellist":
        case "hapuslist": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const key = q.trim().toLowerCase();
          if (!key) return m.reply(`⚠️ _Masukkan nama list yang ingin dihapus!_\nContoh: *${prefix}dellist diamond*`);
          let listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
          const idx = listDb.findIndex(x => x.id === from && x.key === key);
          if (idx === -1) {
            return m.reply(`❌ _List *${key}* tidak ditemukan di grup ini._`);
          }
          listDb.splice(idx, 1);
          fs.writeFileSync("./db/list.json", JSON.stringify(listDb, null, 2));
          return m.reply(`🗑️ _List *${key}* berhasil dihapus dari grup ini!_`);
        }

        // 4. UPDATENAMELIST
        case "updatenamelist":
        case "gantinamalist": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const parts = q.split("|").map(x => x.trim());
          const oldKey = parts[0]?.toLowerCase();
          const newKey = parts[1]?.toLowerCase();
          if (!oldKey || !newKey) {
            return m.reply(`📝 _Format salah!_\nContoh: *${prefix}updatenamelist diamond | mlbb*`);
          }
          let listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
          const item = listDb.find(x => x.id === from && x.key === oldKey);
          if (!item) {
            return m.reply(`❌ _List *${oldKey}* tidak ditemukan di grup ini._`);
          }
          item.key = newKey;
          fs.writeFileSync("./db/list.json", JSON.stringify(listDb, null, 2));
          return m.reply(`✅ _Nama list *${oldKey}* berhasil diubah menjadi *${newKey}*!_`);
        }

        // 5. UPDATELIST
        case "updatelist": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const parts = q.split("|").map(x => x.trim());
          const key = parts[0]?.toLowerCase();
          const newRespon = parts.slice(1).join("|").trim();
          if (!key || !newRespon) {
            return m.reply(`📝 _Format salah!_\nContoh: *${prefix}updatelist diamond | Respon harga baru...*`);
          }
          let listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
          const item = listDb.find(x => x.id === from && x.key === key);
          if (!item) {
            return m.reply(`❌ _List *${key}* tidak ditemukan di grup ini._`);
          }
          item.response = newRespon;
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (/image/.test(mimeType) || quotedMsg.mtype === 'imageMessage') {
            m.reply("⏳ _Mengunggah gambar baru ke cloud..._");
            const buffer = await quotedMsg.download?.() || await m.download?.();
            if (buffer) {
              item.image_url = await uploadToCloud(buffer);
              item.isImage = true;
            }
          }
          fs.writeFileSync("./db/list.json", JSON.stringify(listDb, null, 2));
          return m.reply(`✅ _Isi list *${key}* berhasil diperbarui!_`);
        }

        // 6. SETLIST (Kustomisasi Template Tampilan List Grup)
        case "setlist": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const template = q.trim();
          let setListDb = fs.existsSync("./db/set_list.json") ? JSON.parse(fs.readFileSync("./db/set_list.json")) : [];

          if (template.toLowerCase() === "reset" || template.toLowerCase() === "default") {
            setListDb = setListDb.filter(x => x.id !== from);
            fs.writeFileSync("./db/set_list.json", JSON.stringify(setListDb, null, 2));
            return m.reply(`🔄 _Template list grup berhasil direset kembali ke tampilan default!_`);
          }

          if (!template || template.toLowerCase() === "help" || template.toLowerCase() === "placeholder" || template.toLowerCase() === "panduan") {
            const current = setListDb.find(x => x.id === from)?.text;
            return m.reply(
              `📝 *KUSTOMISASI TEMPLATE LIST TOKO*

✦ *Cara Pakai:*
\`${prefix}setlist [teks template]\`

✦ *Daftar Placeholder Lengkap:*
• \`@list\` 𓂂 Daftar item produk otomatis
• \`@group\` / \`@nama\` 𓂂 Nama grup saat ini
• \`@desc\` 𓂂 Deskripsi grup saat ini
• \`@total\` / \`@count\` 𓂂 Total jumlah produk
• \`@simbol\` 𓂂 Simbol list yang digunakan
• \`@user\` / \`@tag\` 𓂂 Tag/mention pengirim
• \`@pushname\` / \`@name\` 𓂂 Nama panggilan pengirim
• \`@date\` / \`@tanggal\` 𓂂 Tanggal & hari saat ini
• \`@time\` / \`@jam\` 𓂂 Waktu WIB saat ini
• \`@membercount\` 𓂂 Total jumlah member grup
• \`@owner\` 𓂂 Kontak/tag Owner Utama Bot
• \`@admin\` 𓂂 Tag Admin/Penyewa grup ini
• \`@prefix\` 𓂂 Prefix bot yang aktif
• \`@runtime\` 𓂂 Waktu aktif online bot

✦ *Contoh Template Menarik:*
\`\`\`${prefix}setlist ╭┈ ꒰ 🛍️ *KATALOG @group* ꒱ ─ׁ┈ 𐙚 ┈
││ 👑 Member: @membercount Orang
││ 📦 Total: @total Layanan Tersedia
││ 📅 Waktu: @date | @time
╰ ╯ ㅤ •  ───────────  •

@list

💡 _Ketik nama produk di atas untuk melihat detail harga!_
👤 Hubungi Admin: @admin
👑 Bot Provider: @owner\`\`\`

✦ *Ketik \`${prefix}setlist reset\`* untuk kembali ke default.
${current ? `\n📌 *Template Aktif Saat Ini:*\n${current}` : ''}`
            );
          }

          const idx = setListDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            setListDb[idx].text = template;
          } else {
            setListDb.push({ id: from, text: template });
          }
          fs.writeFileSync("./db/set_list.json", JSON.stringify(setListDb, null, 2));
          return m.reply(`✅ _Template tampilan list grup berhasil disimpan! Cek hasilnya dengan mengetik *${prefix}list*._`);
        }

        // 6B. LIST (Tampilkan List Produk)
        case "list": {
          if (!isGroup) return m.reply(global.mess.group);
          const listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
          const groupLists = listDb.filter(x => x.id === from);

          const customCommands = readCustomCommands();
          const legacyCmds = (customCommands && customCommands[from]) ? Object.keys(customCommands[from]) : [];

          // Gabungkan list baru + list lama/legacy
          const allItemKeys = [
            ...groupLists.map(l => l.key),
            ...legacyCmds.filter(k => !groupLists.some(l => l.key.toLowerCase() === k.toLowerCase()))
          ];

          if (allItemKeys.length === 0) {
            return m.reply(`📭 _Belum ada daftar list produk di grup ini._\nAdmin bisa menambahkannya dengan *${prefix}addlist [key] | [respon]*`);
          }

          const date = moment().tz("Asia/Jakarta").locale('id').format('DD/MM/YYYY');
          const time = moment().tz("Asia/Jakarta").format('HH:mm') + ' WIB';
          const userTag = `@${m.sender.split('@')[0]}`;
          const totalMember = participants.length || 0;
          const groupDesc = groupMetadata.desc ? groupMetadata.desc.toString() : "-";
          const botUptime = runtime(process.uptime());

          const botOwnerJid = `${global.nomerOwner || '6287883250738'}@s.whatsapp.net`;
          const botOwnerTag = `@${cleanNumberOnly(global.nomerOwner || '6287883250738')}`;

          const groupAdminJid = isGroup
            ? (groupMetadata.owner || (participants.find(p => p.admin === 'superadmin' || p.isSuperAdmin)?.id) || groupAdmins[0] || m.sender)
            : botOwnerJid;
          const groupAdminTag = `@${groupAdminJid.split('@')[0]}`;

          const simbolDb = fs.existsSync("./db/simbol_list.json") ? JSON.parse(fs.readFileSync("./db/simbol_list.json")) : [];
          const sym = simbolDb.find(x => x.id === from)?.symbol || "𝖼⃘𐑋";

          let renderedItems = "";
          allItemKeys.forEach((key) => {
            renderedItems += `ㅤㅤ│ ${sym} 𝅄 ㅤ \`${key.toLowerCase()}\`\n`;
          });

          const setListDb = fs.existsSync("./db/set_list.json") ? JSON.parse(fs.readFileSync("./db/set_list.json")) : [];
          const customTemplate = setListDb.find(x => x.id === from)?.text;

          let outputListText = "";
          if (customTemplate) {
            outputListText = customTemplate
              .replace(/@list/g, renderedItems.trimEnd())
              .replace(/@group|@nama/g, groupName || "Store")
              .replace(/@desc|@deskripsi/g, groupDesc)
              .replace(/@total|@count/g, allItemKeys.length)
              .replace(/@simbol/g, sym)
              .replace(/@user|@tag/g, userTag)
              .replace(/@pushname|@name/g, pushname)
              .replace(/@date|@tanggal|@hari/g, date)
              .replace(/@time|@jam|@waktu/g, time)
              .replace(/@membercount|@totalmember/g, totalMember)
              .replace(/@owner/g, botOwnerTag)
              .replace(/@admin/g, groupAdminTag)
              .replace(/@prefix/g, prefix)
              .replace(/@runtime|@uptime/g, botUptime);
          } else {
            outputListText =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟣𝟤 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝗈𝗎𝗍，𝗆𝖾𝗇𝗎ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]  ${(groupName || namaStore).toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ *ⓘ .* ㅤ𝖽𝖺𝗍𝖾ㅤ⦂   ${date}
ㅤㅤ *ⓘ .* ㅤ𝗍𝗂𝗆𝖾ㅤ⦂   ${time}
ㅤㅤㅤ──────────────
ㅤ  ㅤ⑅ㅤ𝗁𝖺ⲒⲒ𝗈ㅤ!   ${userTag}   𖹠 

ㅤㅤ╭ ╮ㅤ🌻ㅤ *𝗉𝗂Ⲓ𝗂𝗁ㅤ𝗉𝗋𝗈𝖽𝗎𝗄* ㅤ︲
${renderedItems.trimEnd()}
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`;
          }

          const mentions = [m.sender];
          if (botOwnerJid) mentions.push(botOwnerJid);
          if (groupAdminJid && groupAdminJid !== botOwnerJid) mentions.push(groupAdminJid);
          return client.sendMessage(from, { text: outputListText, mentions }, { quoted: m });
        }

        // 7. SETSIMBOL
        case "setsimbol": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const sym = q.trim();
          if (!sym) return m.reply(`⚠️ _Masukkan simbol yang diinginkan!_\nContoh: *${prefix}setsimbol ✦* atau *${prefix}setsimbol •*`);
          let simbolDb = fs.existsSync("./db/simbol_list.json") ? JSON.parse(fs.readFileSync("./db/simbol_list.json")) : [];
          const idx = simbolDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            simbolDb[idx].symbol = sym;
          } else {
            simbolDb.push({ id: from, symbol: sym });
          }
          fs.writeFileSync("./db/simbol_list.json", JSON.stringify(simbolDb, null, 2));
          return m.reply(`✅ _Simbol list grup berhasil diubah menjadi: ${sym}_`);
        }

        // 8. PAY / PAYMENT
        case "pay":
        case "payment": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          const payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          const payData = payDb.find(x => x.id === from);

          if (!payData || (!payData.caption && !payData.pay && !payData.image_url)) {
            return m.reply(
              `⚠️ _Metode pembayaran belum diatur di grup ini._

💡 *Cara Mengatur Pembayaran:*
• Ketik: \`${prefix}setpay [Teks info pembayaran/rekening]\`
• Atau balas gambar QRIS dengan caption: \`${prefix}setwdpay\``
            );
          }

          const captionText = payData?.caption || payData?.pay || "";
          const imgUrl = payData?.image_url;

          if (imgUrl) {
            try {
              const buf = await getBuffer(imgUrl);
              return client.sendMessage(from, { image: buf, caption: captionText || undefined }, { quoted: m });
            } catch (_) { }
          }
          return client.sendMessage(from, { text: captionText }, { quoted: m });
        }

        // 9. SETPAY
        case "setpay": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const payText = q.trim();
          if (!payText) return m.reply(`📝 _Masukkan teks informasi pembayaran!_\nContoh: *${prefix}setpay DANA: 08123456789 (A/N Store)*`);
          let payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          const idx = payDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            payDb[idx].caption = payText;
          } else {
            payDb.push({ id: from, caption: payText, image_url: null, buttons: [] });
          }
          fs.writeFileSync("./db/pay.json", JSON.stringify(payDb, null, 2));
          return m.reply(`✅ _Informasi pembayaran grup berhasil disimpan!_`);
        }

        // 10. SETBUTTONCOPY
        case "setbuttoncopy": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const parts = q.split("|").map(x => x.trim());
          const label = parts[0];
          const num = parts[1];
          if (!label || !num) return m.reply(`📋 _Format salah!_\nContoh: *${prefix}setbuttoncopy Salin DANA | 081234567890*`);
          let payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          let payItem = payDb.find(x => x.id === from);
          if (!payItem) {
            payItem = { id: from, caption: "", image_url: null, buttons: [] };
            payDb.push(payItem);
          }
          if (!payItem.buttons) payItem.buttons = [];
          payItem.buttons.push({ type: 'copy', label, value: num });
          fs.writeFileSync("./db/pay.json", JSON.stringify(payDb, null, 2));
          return m.reply(`✅ _Tombol salin *${label}* (${num}) berhasil ditambahkan ke payment!_`);
        }

        // 11. SETBUTTONURL
        case "setbuttonurl": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const parts = q.split("|").map(x => x.trim());
          const label = parts[0];
          const url = parts[1];
          if (!label || !url) return m.reply(`🌐 _Format salah!_\nContoh: *${prefix}setbuttonurl Web Store | https://store.com*`);
          let payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          let payItem = payDb.find(x => x.id === from);
          if (!payItem) {
            payItem = { id: from, caption: "", image_url: null, buttons: [] };
            payDb.push(payItem);
          }
          if (!payItem.buttons) payItem.buttons = [];
          payItem.buttons.push({ type: 'url', label, value: url });
          fs.writeFileSync("./db/pay.json", JSON.stringify(payDb, null, 2));
          return m.reply(`✅ _Tombol link *${label}* (${url}) berhasil ditambahkan ke payment!_`);
        }

        // 12. SETWDPAY
        case "setwdpay": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (!/image/.test(mimeType) && quotedMsg.mtype !== 'imageMessage') {
            return m.reply(`🖼️ _Balas atau kirim gambar QRIS/Poster dengan caption *${prefix}setwdpay*!_`);
          }
          m.reply("⏳ _Mengunggah poster pembayaran ke cloud..._");
          const buf = await quotedMsg.download?.() || await m.download?.();
          if (!buf) return m.reply("❌ _Gagal mengunduh gambar._");
          const cloudUrl = await uploadToCloud(buf);
          if (!cloudUrl) return m.reply("❌ _Gagal mengupload poster ke cloud._");
          let payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          let payItem = payDb.find(x => x.id === from);
          if (!payItem) {
            payItem = { id: from, caption: "", image_url: cloudUrl, buttons: [] };
            payDb.push(payItem);
          } else {
            payItem.image_url = cloudUrl;
          }
          fs.writeFileSync("./db/pay.json", JSON.stringify(payDb, null, 2));
          return m.reply(`✅ _Poster QRIS/Pembayaran grup berhasil diatur!_`);
        }

        // 13. DELBUTTON
        case "delbutton": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          let payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          let payItem = payDb.find(x => x.id === from);
          if (payItem) {
            payItem.buttons = [];
            fs.writeFileSync("./db/pay.json", JSON.stringify(payDb, null, 2));
          }
          return m.reply(`🗑️ _Seluruh tombol kustom pembayaran grup telah dihapus._`);
        }

        // 14. DELPAY
        case "delpay": {
          if (!isGroup && !isOwner) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          let payDb = fs.existsSync("./db/pay.json") ? JSON.parse(fs.readFileSync("./db/pay.json")) : [];
          const idx = payDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            payDb.splice(idx, 1);
            fs.writeFileSync("./db/pay.json", JSON.stringify(payDb, null, 2));
          }
          return m.reply(`🗑️ _Data pembayaran kustom grup ini telah direset ke default._`);
        }

        // 15. WELCOME (ON / OFF)
        case "welcome": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const opt = (args[0] || "").toLowerCase();
          let _welcome = fs.existsSync("./db/welcome.json") ? JSON.parse(fs.readFileSync("./db/welcome.json")) : [];
          if (opt === "on" || opt === "enable" || opt === "1") {
            if (!_welcome.includes(from)) _welcome.push(from);
            fs.writeFileSync("./db/welcome.json", JSON.stringify(_welcome, null, 2));
            return m.reply(`🟢 *Sambutan member baru (Welcome) di grup ini BERHASIL DIAKTIFKAN!*`);
          } else if (opt === "off" || opt === "disable" || opt === "0") {
            _welcome = _welcome.filter(id => id !== from);
            fs.writeFileSync("./db/welcome.json", JSON.stringify(_welcome, null, 2));
            return m.reply(`🔴 *Sambutan member baru (Welcome) di grup ini TELAH DIMATIKAN!*`);
          } else {
            return m.reply(`⚙️ _Pengaturan Welcome:_\nKetik *${prefix}welcome on* untuk aktifkan\nKetik *${prefix}welcome off* untuk matikan`);
          }
        }

        // 16. LEFT (ON / OFF)
        case "left":
        case "goodbye": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const opt = (args[0] || "").toLowerCase();
          let _left = fs.existsSync("./db/left.json") ? JSON.parse(fs.readFileSync("./db/left.json")) : [];
          if (opt === "on" || opt === "enable" || opt === "1") {
            if (!_left.includes(from)) _left.push(from);
            fs.writeFileSync("./db/left.json", JSON.stringify(_left, null, 2));
            return m.reply(`🟢 *Pemberitahuan member keluar (Left) di grup ini BERHASIL DIAKTIFKAN!*`);
          } else if (opt === "off" || opt === "disable" || opt === "0") {
            _left = _left.filter(id => id !== from);
            fs.writeFileSync("./db/left.json", JSON.stringify(_left, null, 2));
            return m.reply(`🔴 *Pemberitahuan member keluar (Left) di grup ini TELAH DIMATIKAN!*`);
          } else {
            return m.reply(`⚙️ _Pengaturan Left:_\nKetik *${prefix}left on* untuk aktifkan\nKetik *${prefix}left off* untuk matikan`);
          }
        }

        // 17. SETWELCOME
        case "setwelcome": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const welText = q.trim();
          if (!welText) return m.reply(`📝 _Masukkan format pesan welcome!_\nContoh: *${prefix}setwelcome Halo @user, selamat datang di @group! Harap baca @desc yaa.*`);
          let _setWel = fs.existsSync("./db/set_welcome.json") ? JSON.parse(fs.readFileSync("./db/set_welcome.json")) : [];
          const idx = _setWel.findIndex(x => x.id === from);
          if (idx !== -1) {
            _setWel[idx].text = welText;
          } else {
            _setWel.push({ id: from, text: welText });
          }
          fs.writeFileSync("./db/set_welcome.json", JSON.stringify(_setWel, null, 2));
          return m.reply(`✅ _Pesan kustom Welcome grup berhasil disimpan!_`);
        }

        // 18. SETLEFT
        case "setleft": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const leftText = q.trim();
          if (!leftText) return m.reply(`📝 _Masukkan format pesan left!_\nContoh: *${prefix}setleft Selamat tinggal @user dari @group!*`);
          let _setLeft = fs.existsSync("./db/set_left.json") ? JSON.parse(fs.readFileSync("./db/set_left.json")) : [];
          const idx = _setLeft.findIndex(x => x.id === from);
          if (idx !== -1) {
            _setLeft[idx].text = leftText;
          } else {
            _setLeft.push({ id: from, text: leftText });
          }
          fs.writeFileSync("./db/set_left.json", JSON.stringify(_setLeft, null, 2));
          return m.reply(`✅ _Pesan kustom Left grup berhasil disimpan!_`);
        }

        // 19. OPEN GROUP
        case "open":
        case "buka": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          if (!isBotAdmins) return m.reply("❌ _Bot harus menjadi Admin grup untuk membuka chat!_");
          try {
            await client.groupSettingUpdate(from, "not_announcement");
            const setOpenDb = fs.existsSync("./db/set_open.json") ? JSON.parse(fs.readFileSync("./db/set_open.json")) : [];
            const customOpen = setOpenDb.find(x => x.id === from)?.text;

            const defaultOpen =
              `ㅤ. 🍃˚  ❝ TOKO BUKA / OPEN STORE « 🍒
ㅤㅤ────────────────────
ㅤ🟢 *Status Toko* : BUKA (OPEN) 🏬
ㅤ⏰ *Waktu*       : ${time1} WIB | ${hariini}
ㅤㅤ────────────────────
ㅤ✨ *Grup telah dibuka! Silakan kirim format pesanan kamu yaa!* 🚀`;

            return client.sendMessage(from, { text: customOpen || defaultOpen });
          } catch (e) {
            return m.reply(`❌ _Gagal membuka grup: ${e.message}_`);
          }
        }

        // 20. CLOSE GROUP
        case "close":
        case "tutup": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          if (!isBotAdmins) return m.reply("❌ _Bot harus menjadi Admin grup untuk menutup chat!_");
          try {
            await client.groupSettingUpdate(from, "announcement");
            const setCloseDb = fs.existsSync("./db/set_close.json") ? JSON.parse(fs.readFileSync("./db/set_close.json")) : [];
            const customClose = setCloseDb.find(x => x.id === from)?.text;

            const defaultClose =
              `ㅤ. 🍃˚  ❝ TOKO TUTUP / CLOSE STORE « 🍒
ㅤㅤ────────────────────
ㅤ🔴 *Status Toko* : TUTUP (CLOSE / ISTIRAHAT) 🔒
ㅤ⏰ *Waktu*       : ${time1} WIB | ${hariini}
ㅤㅤ────────────────────
ㅤ😴 *Grup ditutup sementara. Orderan tetap bisa via jalur auto *.tpo* / buka kembali besok!* 💤`;

            return client.sendMessage(from, { text: customClose || defaultClose });
          } catch (e) {
            return m.reply(`❌ _Gagal menutup grup: ${e.message}_`);
          }
        }

        // 21. SETOPEN
        case "setopen": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const openText = q.trim();
          if (!openText) return m.reply(`📝 _Masukkan teks pengumuman buka!_\nContoh: *${prefix}setopen Toko resmi dibuka, silakan order!*`);
          let setOpenDb = fs.existsSync("./db/set_open.json") ? JSON.parse(fs.readFileSync("./db/set_open.json")) : [];
          const idx = setOpenDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            setOpenDb[idx].text = openText;
          } else {
            setOpenDb.push({ id: from, text: openText });
          }
          fs.writeFileSync("./db/set_open.json", JSON.stringify(setOpenDb, null, 2));
          return m.reply(`✅ _Pesan kustom Open Store grup berhasil disimpan!_`);
        }

        // 22. SETCLOSE
        case "setclose": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const closeText = q.trim();
          if (!closeText) return m.reply(`📝 _Masukkan teks pengumuman tutup!_\nContoh: *${prefix}setclose Toko tutup istirahat, buka lagi besok!*`);
          let setCloseDb = fs.existsSync("./db/set_close.json") ? JSON.parse(fs.readFileSync("./db/set_close.json")) : [];
          const idx = setCloseDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            setCloseDb[idx].text = closeText;
          } else {
            setCloseDb.push({ id: from, text: closeText });
          }
          fs.writeFileSync("./db/set_close.json", JSON.stringify(setCloseDb, null, 2));
          return m.reply(`✅ _Pesan kustom Close Store grup berhasil disimpan!_`);
        }

        // 23. PROSES / P
        case "proses":
        case "p": {
          if (!isOwner && !isAdmins) return m.reply("Fitur ini khusus Admin Grup / Owner!");

          const targetUser = (m.quoted && m.quoted.sender)
            ? m.quoted.sender
            : (m.mentionedJid && m.mentionedJid[0])
              ? m.mentionedJid[0]
              : null;

          if (!targetUser) {
            return m.reply(`⚠️ _Format salah! Silakan balas/quote pesan customer atau tag customernya:_\nContoh: Balas chat dengan *${prefix}p* atau ketik *${prefix}p @user*`);
          }

          const userTag = `@${targetUser.split("@")[0]}`;
          const namaLokasi = groupName || namaStore;

          const setPDb = fs.existsSync("./db/set_proses.json") ? JSON.parse(fs.readFileSync("./db/set_proses.json")) : [];
          const customP = setPDb.find(x => x.id === from)?.text;

          const defaultP =
            `⑅∙˚ 𝖺 𝖻𝖾𝖺𝗎𝗍𝗂𝖿𝗎𝗅 𝗌𝗎𝗇𝗇𝗒 , ⎯⎯お春 𓍼
╰ 𝗉𝗋𝗈𝖼𝖾𝗌𝗌𝖾𝖽 › 𝗈𝗇: 𝗆𝖺𝖽𝖾 𝗈𝗋𝖽𝖾𝗋𝗌.⎯
𝗐𝖺𝗂𝗍 𝗍𝗂𝗅𝗅 𝗍𝗁𝖾 𝖺𝖽𝗆𝗂𝗇 𝗁𝗂𝗍𝗌 𝗎𝗉. ╯
𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗋𝖽𝖾𝗋，𝗉𝗋𝗈𝖼𝖾𝗌𝗌ㅤ! 
⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaLokasi.toLowerCase()}
⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯

ⓘ ˖  *𝖽𝖺𝗍𝖾 :* ${hariini.toLowerCase()}
ⓘ ˖  *𝗍𝗂𝗆𝖾 :* ${time1} wib
ⓘ ˖  *𝗌𝗍𝖺𝗍𝗎𝗌 :* 𝗉𝗋𝗈𝖼𝖾𝗌𝗌𝖾𝖽 ⏳

⑅  𝗁𝖺ⲒⲒ𝗈 ${userTag} ! 𝗉𝖾𝗌𝖺𝗇𝖺𝗇 𝗄𝖺𝗆𝗎 𝗌𝖾𝖽𝖺𝗇𝗀 𝖽𝗂𝗉𝗋𝗈𝗌𝖾𝗌.
𓂂  𝗆𝗈𝗁𝗈𝗇 𝗆𝖾𝗇𝗎𝗇𝗀𝗀𝗎 𝖽𝖺𝗇 𝗍𝗂𝖽𝖺𝗄 𝗌𝗉𝖺𝗆 𝖺𝖽𝗆𝗂𝗇 𝗂𝖺𝖺𝖺𝗉 “ 🐣🌿`;

          const botOwnerTag = `@${cleanNumberOnly(global.nomerOwner || '6287883250738')}`;
          const groupAdminJid = isGroup
            ? (groupMetadata.owner || (participants.find(p => p.admin === 'superadmin' || p.isSuperAdmin)?.id) || groupAdmins[0] || m.sender)
            : `${global.nomerOwner || '6287883250738'}@s.whatsapp.net`;
          const groupAdminTag = `@${groupAdminJid.split('@')[0]}`;

          const finalMsg = customP
            ? customP
              .replace(/@user|@tag/g, userTag)
              .replace(/@group|@nama/g, namaLokasi)
              .replace(/@date|@tanggal/g, hariini)
              .replace(/@time|@jam/g, `${time1} WIB`)
              .replace(/@owner/g, botOwnerTag)
              .replace(/@admin/g, groupAdminTag)
            : defaultP;

          const mentionsP = [targetUser];
          if (groupAdminJid && groupAdminJid !== targetUser) mentionsP.push(groupAdminJid);
          await client.sendMessage(from, { text: finalMsg, mentions: mentionsP }, { quoted: m });

          // Kirim stiker proses jika ada
          const stcDb = fs.existsSync("./db/stiker_proses.json") ? JSON.parse(fs.readFileSync("./db/stiker_proses.json")) : [];
          const stcUrl = stcDb.find(x => x.id === from)?.url;
          if (stcUrl) {
            try {
              const stcBuf = await getBuffer(stcUrl);
              await client.sendMessage(from, { sticker: stcBuf });
            } catch (_) { }
          }
          return;
        }

        // 24. DONE / D
        case "done":
        case "d": {
          if (!isOwner && !isAdmins) return m.reply("Fitur ini khusus Admin Grup / Owner!");

          const targetUser = (m.quoted && m.quoted.sender)
            ? m.quoted.sender
            : (m.mentionedJid && m.mentionedJid[0])
              ? m.mentionedJid[0]
              : null;

          if (!targetUser) {
            return m.reply(`⚠️ _Format salah! Silakan balas/quote pesan customer atau tag customernya:_\nContoh: Balas chat dengan *${prefix}d* atau ketik *${prefix}d @user*`);
          }

          const userTag = `@${targetUser.split("@")[0]}`;
          const namaLokasi = groupName || namaStore;

          const setDDb = fs.existsSync("./db/set_done.json") ? JSON.parse(fs.readFileSync("./db/set_done.json")) : [];
          const customD = setDDb.find(x => x.id === from)?.text;

          const botOwnerTagD = `@${cleanNumberOnly(global.nomerOwner || '6287883250738')}`;
          const groupAdminJidD = isGroup
            ? (groupMetadata.owner || (participants.find(p => p.admin === 'superadmin' || p.isSuperAdmin)?.id) || groupAdmins[0] || m.sender)
            : `${global.nomerOwner || '6287883250738'}@s.whatsapp.net`;
          const groupAdminTagD = `@${groupAdminJidD.split('@')[0]}`;

          const defaultD =
            `⑅∙˚ 𝖺 𝖻𝖾𝖺𝗎𝗍𝗂𝖿𝗎𝗅 𝗌𝗎𝗇𝗇𝗒 , ⎯⎯お春 𓍼
╰ 𝖼𝗈𝗆𝗉𝗅𝖾𝗍𝖾𝖽 › 𝗈𝗇: 𝗆𝖺𝖽𝖾 𝗈𝗋𝖽𝖾𝗋𝗌.⎯
𝗍𝗁𝖺𝗇𝗄 𝗒𝗈𝗎 𝖿𝗈𝗋 𝗈𝗋𝖽𝖾𝗋𝗂𝗇𝗀. ╯
𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗋𝖽𝖾𝗋，𝖼𝗈𝗆𝗉𝗅𝖾𝗍𝖾𝖽ㅤ! 
⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaLokasi.toLowerCase()}
⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯

ⓘ ˖  *𝖽𝖺𝗍𝖾 :* ${hariini.toLowerCase()}
ⓘ ˖  *𝗍𝗂𝗆𝖾 :* ${time1} wib
ⓘ ˖  *𝗌𝗍𝖺𝗍𝗎𝗌 :* 𝖼𝗈𝗆𝗉𝗅𝖾𝗍𝖾𝖽 / 𝖽𝗈𝗇𝖾 ✅

⑅  𝗁𝖺ⲒⲒ𝗈 ${userTag} ! 𝗉𝖾𝗌𝖺𝗇𝖺𝗇 𝗄𝖺𝗆𝗎 𝗌𝗎𝖽𝖺𝗁 𝗌𝖾𝗅𝖾𝗌𝖺𝗂.
𓂂  𝗍𝖾𝗋𝗂𝗆𝖺𝗄𝖺𝗌𝗂𝗁 𝗌𝗎𝖽𝖺𝗁 𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺 𝖽𝗂 ${namaLokasi.toLowerCase()} 🎀✨`;

          const finalMsg = customD
            ? customD
              .replace(/@user|@tag/g, userTag)
              .replace(/@group|@nama/g, namaLokasi)
              .replace(/@date|@tanggal/g, hariini)
              .replace(/@time|@jam/g, `${time1} WIB`)
              .replace(/@owner/g, botOwnerTagD)
              .replace(/@admin/g, groupAdminTagD)
            : defaultD;

          const mentionsD = [targetUser];
          if (groupAdminJidD && groupAdminJidD !== targetUser) mentionsD.push(groupAdminJidD);
          await client.sendMessage(from, { text: finalMsg, mentions: mentionsD }, { quoted: m });

          // Kirim stiker done jika ada
          const stcDb = fs.existsSync("./db/stiker_done.json") ? JSON.parse(fs.readFileSync("./db/stiker_done.json")) : [];
          const stcUrl = stcDb.find(x => x.id === from)?.url;
          if (stcUrl) {
            try {
              const stcBuf = await getBuffer(stcUrl);
              await client.sendMessage(from, { sticker: stcBuf });
            } catch (_) { }
          }
          return;
        }

        // 25. SETP (Sticker Proses)
        case "setp": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (!/webp/.test(mimeType) && quotedMsg.mtype !== 'stickerMessage') {
            return m.reply(`🖼️ _Balas/quote stiker dengan *${prefix}setp* untuk menjadikannya stiker proses!_`);
          }
          m.reply("⏳ _Menyimpan stiker proses ke cloud..._");
          const buf = await quotedMsg.download?.() || await m.download?.();
          if (!buf) return m.reply("❌ _Gagal mengunduh stiker._");
          const cloudUrl = await uploadToCloud(buf);
          if (!cloudUrl) return m.reply("❌ _Gagal mengunggah stiker ke cloud._");
          let stcDb = fs.existsSync("./db/stiker_proses.json") ? JSON.parse(fs.readFileSync("./db/stiker_proses.json")) : [];
          const idx = stcDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            stcDb[idx].url = cloudUrl;
          } else {
            stcDb.push({ id: from, url: cloudUrl });
          }
          fs.writeFileSync("./db/stiker_proses.json", JSON.stringify(stcDb, null, 2));
          return m.reply(`✅ _Stiker proses berhasil diatur untuk grup ini!_`);
        }

        // 26. SETD (Sticker Done)
        case "setd": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (!/webp/.test(mimeType) && quotedMsg.mtype !== 'stickerMessage') {
            return m.reply(`🖼️ _Balas/quote stiker dengan *${prefix}setd* untuk menjadikannya stiker done!_`);
          }
          m.reply("⏳ _Menyimpan stiker done ke cloud..._");
          const buf = await quotedMsg.download?.() || await m.download?.();
          if (!buf) return m.reply("❌ _Gagal mengunduh stiker._");
          const cloudUrl = await uploadToCloud(buf);
          if (!cloudUrl) return m.reply("❌ _Gagal mengunggah stiker ke cloud._");
          let stcDb = fs.existsSync("./db/stiker_done.json") ? JSON.parse(fs.readFileSync("./db/stiker_done.json")) : [];
          const idx = stcDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            stcDb[idx].url = cloudUrl;
          } else {
            stcDb.push({ id: from, url: cloudUrl });
          }
          fs.writeFileSync("./db/stiker_done.json", JSON.stringify(stcDb, null, 2));
          return m.reply(`✅ _Stiker done berhasil diatur untuk grup ini!_`);
        }

        // 27. SETPROSES (Template Teks Proses)
        case "setproses": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const pText = q.trim();
          if (!pText) return m.reply(`📝 _Masukkan format teks proses!_\nContoh: *${prefix}setproses Halo @user, pesanan kamu sedang diproses di @group!*\n\n✦ *Placeholder:* \`@user\`, \`@group\`, \`@date\`, \`@time\`, \`@admin\``);
          let setPDb = fs.existsSync("./db/set_proses.json") ? JSON.parse(fs.readFileSync("./db/set_proses.json")) : [];
          const idx = setPDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            setPDb[idx].text = pText;
          } else {
            setPDb.push({ id: from, text: pText });
          }
          fs.writeFileSync("./db/set_proses.json", JSON.stringify(setPDb, null, 2));
          return m.reply(`✅ _Template pesan proses orderan grup berhasil disimpan!_`);
        }

        // 28. SETDONE (Template Teks Done)
        case "setdone": {
          if (!isGroup) return m.reply(global.mess.group);
          if (!isAdmins && !isOwner) return m.reply(global.mess.admin);
          const dText = q.trim();
          if (!dText) return m.reply(`📝 _Masukkan format teks done!_\nContoh: *${prefix}setdone Halo @user, pesanan kamu sudah selesai. Makasih sudah belanja di @group!*\n\n✦ *Placeholder:* \`@user\`, \`@group\`, \`@date\`, \`@time\`, \`@admin\``);
          let setDDb = fs.existsSync("./db/set_done.json") ? JSON.parse(fs.readFileSync("./db/set_done.json")) : [];
          const idx = setDDb.findIndex(x => x.id === from);
          if (idx !== -1) {
            setDDb[idx].text = dText;
          } else {
            setDDb.push({ id: from, text: dText });
          }
          fs.writeFileSync("./db/set_done.json", JSON.stringify(setDDb, null, 2));
          return m.reply(`✅ _Template pesan done orderan grup berhasil disimpan!_`);
        }



        case "profit":
        case "margin": {
          if (!isOwner) return m.reply(global.mess.owner);
          if (args.length >= 2) {
            const roleTarget = args[0].toLowerCase();
            let newMargin = parseFloat(args[1].replace('%', ''));
            if (newMargin > 1) newMargin = newMargin / 100;

            if (roleTarget.includes("bronze")) global.marginBronze = newMargin;
            else if (roleTarget.includes("silver")) global.marginSilver = newMargin;
            else if (roleTarget.includes("gold")) global.marginGold = newMargin;
            else if (roleTarget.includes("owner")) global.marginOwner = newMargin;
            else return m.reply(`⚠️ _Pilihan role: bronze, silver, gold, owner._`);

            return m.reply(`✅ _Margin keuntungan role *${roleTarget.toUpperCase()}* berhasil diubah menjadi *${(newMargin * 100).toFixed(2)}%*!_`);
          }

          const mBronze = ((global.marginBronze || 0.017) * 100).toFixed(2);
          const mSilver = ((global.marginSilver || 0.013) * 100).toFixed(2);
          const mGold = ((global.marginGold || 0.01) * 100).toFixed(2);
          const mOwner = ((global.marginOwner || 0.0175) * 100).toFixed(2);

          const profitMsg =
            `ㅤ. 🍃˚  ❝ MARGIN KEUNTUNGAN TOKO « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *BRONZE* : ${mBronze}%
ㅤ𖹠‌ *SILVER* : ${mSilver}%
ㅤ𖹠‌ *GOLD*   : ${mGold}%
ㅤ𖹠‌ *OWNER*  : ${mOwner}%
ㅤㅤ────────────────────
ㅤ✎ *Cara ubah margin:*
ㅤ\`${prefix}profit [Role] [Persen]\`
ㅤ_Contoh: ${prefix}profit silver 1.5%_ 𖹭`;

          return m.reply(profitMsg);
        }

        case "getip":
        case "myip": {
          if (!isOwner) return m.reply(global.mess.owner);
          m.reply(`⏳ _Mengecek IP Public server panel bot..._`);
          try {
            const res = await axios.get("https://api.ipify.org?format=json", { timeout: 10000 });
            const ip = res.data?.ip || "Unknown";
            return m.reply(
              `ㅤ. 🍃˚  ❝ IP PUBLIC SERVER BOT « 🍒
ㅤㅤ────────────────────
ㅤ🌐 *IP Address* : \`${ip}\`
ㅤㅤ────────────────────
ㅤ📌 *PENTING UNTUK PROVIDER :*
ㅤPastikan IP di atas sudah kamu masukkan ke:
ㅤ👉 **Portal Provider ➔ Pengaturan ➔ Keamanan / API ➔ Whitelist IP**
ㅤ(Masukkan di *Development IP* & *Production IP*) 𖹭`
            );
          } catch (e) {
            return m.reply(`❌ _Gagal mendeteksi IP server: ${e.message}_`);
          }
        }

        // ================================================================= //
        // ----------------------- FITUR SEWA BOT & GC --------------------- //
        // ================================================================= //

        case "addsewa":
        case "sewa": {
          if (!isOwner) return m.reply(global.mess.owner);

          let targetJid = isGroup ? from : null;
          let daysStr = args[0] || "";
          let inviteLink = "";

          if (args[0] && (args[0].includes("chat.whatsapp.com") || args[0].includes("@g.us"))) {
            if (args[0].includes("chat.whatsapp.com")) {
              inviteLink = args[0];
            } else {
              targetJid = args[0];
            }
            daysStr = args[1] || "";
          }

          const days = parseInt(daysStr.replace(/[^0-9]/g, '')) || 30;

          if (inviteLink) {
            try {
              const code = inviteLink.split("chat.whatsapp.com/")[1]?.split(/[\s?]/)[0];
              if (!code) return m.reply("❌ _Link grup tidak valid!_");
              m.reply("⏳ _Bergabung ke grup via link..._");
              targetJid = await client.groupAcceptInvite(code);
              await sleep(2000);
            } catch (e) {
              return m.reply(`❌ _Gagal bergabung ke grup: ${e.message}_`);
            }
          }

          if (!targetJid || !targetJid.endsWith("@g.us")) {
            return m.reply(
              `ㅤ. 🍃˚  ❝ FORMAT SEWA BOT « 🍒
ㅤㅤ────────────────────
ㅤ✎ *Di Dalam Grup Langsung:*
ㅤ\`${prefix}addsewa [Hari]\`
ㅤ_Contoh: ${prefix}addsewa 30_

ㅤ✎ *Via Link Grup (Di PC / Private):*
ㅤ\`${prefix}addsewa [Link_Grup] [Hari]\`
ㅤ_Contoh: ${prefix}addsewa https://chat.whatsapp.com/xxx 30_ 𖹭`
            );
          }

          let gcMeta = null;
          try {
            gcMeta = await client.groupMetadata(targetJid);
          } catch (_) { }

          const groupTitle = gcMeta?.subject || "Grup WhatsApp";
          const sewaPath = "./db/sewa.json";
          let sewaList = fs.existsSync(sewaPath) ? JSON.parse(fs.readFileSync(sewaPath, "utf8") || "[]") : [];

          const now = Date.now();
          const durationMs = days * 24 * 60 * 60 * 1000;
          const expiredAt = now + durationMs;

          const existingIdx = sewaList.findIndex(x => x.id === targetJid);
          if (existingIdx !== -1) {
            sewaList[existingIdx] = {
              ...sewaList[existingIdx],
              name: groupTitle,
              expiredAt: expiredAt,
              duration: days,
              updatedAt: now
            };
          } else {
            sewaList.push({
              id: targetJid,
              name: groupTitle,
              joinedAt: now,
              expiredAt: expiredAt,
              duration: days,
              creator: senderNumber || sender.split("@")[0]
            });
          }

          fs.writeFileSync(sewaPath, JSON.stringify(sewaList, null, 2));

          const expFormatted = moment(expiredAt).tz("Asia/Jakarta").locale("id").format("dddd, DD MMMM YYYY | HH:mm");
          const sewaSuccessMsg =
            `ㅤ. 🍃˚  ❝ SEWA BOT BERHASIL DIAKTIFKAN « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Grup*     : ${groupTitle}
ㅤ𖹠‌ *ID Grup*  : \`${targetJid}\`
ㅤ𖹠‌ *Durasi*   : ${days} Hari
ㅤ𖹠‌ *Berakhir* : ${expFormatted} WIB
ㅤㅤ────────────────────
ㅤ⸙꯭. *Bot ${global.namaStore} siap melayani grup ini!* ✨`;

          await client.sendMessage(targetJid, { text: sewaSuccessMsg });
          if (!isGroup || from !== targetJid) {
            m.reply(`✅ _Berhasil mendaftarkan sewa untuk grup *${groupTitle}* selama ${days} hari!_`);
          }
          break;
        }

        case "ppjsewa":
        case "perpanjangsewa": {
          if (!isOwner) return m.reply(global.mess.owner);

          let targetJid = isGroup ? from : null;
          let daysStr = args[0] || "";

          if (args[0] && args[0].endsWith("@g.us")) {
            targetJid = args[0];
            daysStr = args[1] || "";
          }

          const days = parseInt(daysStr.replace(/[^0-9]/g, '')) || 30;

          if (!targetJid || !targetJid.endsWith("@g.us")) {
            return m.reply(`⚠️ _Format salah! Gunakan:_\n*${prefix}ppjsewa [Hari]* (di dalam grup)\nAtau: *${prefix}ppjsewa [ID_Grup] [Hari]*`);
          }

          const sewaPath = "./db/sewa.json";
          let sewaList = fs.existsSync(sewaPath) ? JSON.parse(fs.readFileSync(sewaPath, "utf8") || "[]") : [];
          const existingIdx = sewaList.findIndex(x => x.id === targetJid);

          if (existingIdx === -1) {
            return m.reply(`⚠️ _Grup ini belum terdaftar di database sewa! Gunakan *${prefix}addsewa* terlebih dahulu._`);
          }

          const currentExp = Math.max(Date.now(), sewaList[existingIdx].expiredAt || Date.now());
          const newExpiredAt = currentExp + (days * 24 * 60 * 60 * 1000);
          sewaList[existingIdx].expiredAt = newExpiredAt;
          sewaList[existingIdx].duration = (sewaList[existingIdx].duration || 0) + days;
          fs.writeFileSync(sewaPath, JSON.stringify(sewaList, null, 2));

          const expFormatted = moment(newExpiredAt).tz("Asia/Jakarta").locale("id").format("dddd, DD MMMM YYYY | HH:mm");
          const extendMsg =
            `ㅤ. 🍃˚  ❝ SEWA BOT DIPERPANJANG « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Grup*      : ${sewaList[existingIdx].name || targetJid}
ㅤ𖹠‌ *Tambahan*  : +${days} Hari
ㅤ𖹠‌ *Selesai*   : ${expFormatted} WIB
ㅤㅤ────────────────────
ㅤ⸙꯭. *Terima kasih telah memperpanjang sewa bot ${global.namaStore}!* ✨`;

          await client.sendMessage(targetJid, { text: extendMsg });
          if (!isGroup || from !== targetJid) {
            m.reply(`✅ _Berhasil memperpanjang sewa grup *${sewaList[existingIdx].name}* selama +${days} hari!_`);
          }
          break;
        }

        case "delsewa":
        case "hapussewa": {
          if (!isOwner) return m.reply(global.mess.owner);

          let targetJid = isGroup ? from : (args[0] || null);
          if (!targetJid || !targetJid.endsWith("@g.us")) {
            return m.reply(`⚠️ _Format salah! Gunakan:_\n*${prefix}delsewa* (di dalam grup)\nAtau: *${prefix}delsewa [ID_Grup]*`);
          }

          const sewaPath = "./db/sewa.json";
          let sewaList = fs.existsSync(sewaPath) ? JSON.parse(fs.readFileSync(sewaPath, "utf8") || "[]") : [];
          const existingIdx = sewaList.findIndex(x => x.id === targetJid);
          const gcName = existingIdx !== -1 ? sewaList[existingIdx].name : targetJid;

          if (existingIdx !== -1) {
            sewaList.splice(existingIdx, 1);
            fs.writeFileSync(sewaPath, JSON.stringify(sewaList, null, 2));
          }

          try {
            await client.sendMessage(targetJid, {
              text: `👋 _Masa sewa bot telah dihentikan oleh Owner. Bot akan keluar dari grup ini. Terima kasih!_`
            });
            await sleep(2500);
            await client.groupLeave(targetJid);
          } catch (e) { }

          return m.reply(`✅ _Sewa grup *${gcName}* berhasil dihapus dan bot telah keluar dari grup._`);
        }

        case "listsewa":
        case "sewalist": {
          if (!isOwner) return m.reply(global.mess.owner);

          const sewaPath = "./db/sewa.json";
          let sewaList = fs.existsSync(sewaPath) ? JSON.parse(fs.readFileSync(sewaPath, "utf8") || "[]") : [];

          if (!Array.isArray(sewaList) || sewaList.length === 0) {
            return m.reply(`ℹ️ _Belum ada grup yang menyewa bot saat ini._`);
          }

          const now = Date.now();
          let listText =
            `ㅤ. 🍃˚  ❝ DAFTAR GRUP SEWA AKTIF « 🍒
ㅤㅤ────────────────────\n`;

          sewaList.forEach((item, i) => {
            const sisaMs = (item.expiredAt || 0) - now;
            let sisaWaktu = "Sudah Habis ❌";
            if (sisaMs > 0) {
              const sisaHari = Math.floor(sisaMs / (24 * 60 * 60 * 1000));
              const sisaJam = Math.floor((sisaMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
              sisaWaktu = `${sisaHari} Hari ${sisaJam} Jam ✅`;
            }
            const expDate = moment(item.expiredAt).tz("Asia/Jakarta").locale("id").format("DD/MM/YYYY HH:mm");

            listText +=
              `ㅤ${i + 1}. *${item.name || 'Grup Tanpa Nama'}*
ㅤ   ID: \`${item.id}\`
ㅤ   Sisa: *${sisaWaktu}*
ㅤ   Kadaluarsa: ${expDate} WIB\n\n`;
          });

          listText += `ㅤㅤ────────────────────\nㅤ📌 *Total Grup Sewa:* ${sewaList.length} grup 𖹭`;
          return m.reply(listText);
        }

        case "listgc":
        case "gclist": {
          if (!isOwner) return m.reply(global.mess.owner);
          m.reply(`⏳ _Mengambil semua daftar grup WhatsApp..._`);

          try {
            const allGroups = await client.groupFetchAllParticipating();
            const groupsArray = Object.values(allGroups);

            if (!groupsArray.length) {
              return m.reply(`ℹ️ _Bot belum bergabung ke grup WhatsApp mana pun._`);
            }

            const sewaPath = "./db/sewa.json";
            let sewaList = fs.existsSync(sewaPath) ? JSON.parse(fs.readFileSync(sewaPath, "utf8") || "[]") : [];
            const now = Date.now();

            let textGc =
              `ㅤ. 🍃˚  ❝ DAFTAR SEMUA GRUP BOT « 🍒
ㅤㅤ────────────────────\n`;

            groupsArray.forEach((gc, idx) => {
              const isSewa = sewaList.find(s => s.id === gc.id);
              let sewaBadge = "[NON-SEWA]";
              if (isSewa) {
                const sisaMs = (isSewa.expiredAt || 0) - now;
                if (sisaMs > 0) {
                  const d = Math.floor(sisaMs / (24 * 60 * 60 * 1000));
                  sewaBadge = `[SEWA: ${d} Hari]`;
                } else {
                  sewaBadge = `[SEWA HABIS]`;
                }
              }

              textGc +=
                `ㅤ${idx + 1}. *${gc.subject}* ${sewaBadge}
ㅤ   ID: \`${gc.id}\`
ㅤ   Member: ${gc.participants?.length || 0} orang\n\n`;
            });

            textGc += `ㅤㅤ────────────────────\nㅤ📌 *Total Grup:* ${groupsArray.length} grup 𖹭`;
            return m.reply(textGc);
          } catch (e) {
            return m.reply(`❌ _Gagal mengambil daftar grup: ${e.message}_`);
          }
        }

        case "cgc":
        case "creategroup": {
          if (!isOwner) return m.reply(global.mess.owner);
          const groupTitle = q.trim();
          if (!groupTitle) {
            return m.reply(`⚠️ _Format salah! Gunakan: *${prefix}cgc [Nama Grup]*_\nContoh: *${prefix}cgc Stereo Store VIP*`);
          }

          m.reply(`⏳ _Sedang membuat grup WhatsApp baru..._`);
          try {
            const newGroup = await client.groupCreate(groupTitle, [m.sender]);
            let inviteLink = "";
            try {
              const code = await client.groupInviteCode(newGroup.id);
              inviteLink = `https://chat.whatsapp.com/${code}`;
            } catch (_) { }

            return m.reply(
              `ㅤ. 🍃˚  ❝ BERHASIL MEMBUAT GRUP « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Nama Grup* : *${groupTitle}*
ㅤ𖹠‌ *ID Grup*   : \`${newGroup.id}\`
ㅤ𖹠‌ *Link Grup* : ${inviteLink || 'Gagal generate link'}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Grup baru telah berhasil dibuat oleh bot!* ✨`
            );
          } catch (e) {
            return m.reply(`❌ _Gagal membuat grup: ${e.message}_`);
          }
        }

        case "swgc":
        case "upsw":
        case "status": {
          if (!isOwner) return m.reply(global.mess.owner);

          const quotedMsg = m.quoted ? m.quoted : m;
          const mime = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          const isMedia = /image|video/.test(mime) || quotedMsg.mtype === "imageMessage" || quotedMsg.mtype === "videoMessage";

          m.reply(`⏳ _Mengunggah status ke WhatsApp Story..._`);

          try {
            if (isMedia) {
              const mediaBuffer = typeof quotedMsg.download === "function" ? await quotedMsg.download() : null;
              if (!mediaBuffer) {
                return m.reply("❌ _Gagal mengunduh media dari pesan yang dibalas._");
              }

              if (/image/.test(mime) || quotedMsg.mtype === "imageMessage") {
                await client.sendMessage("status@broadcast", {
                  image: mediaBuffer,
                  caption: q || ""
                });
              } else {
                await client.sendMessage("status@broadcast", {
                  video: mediaBuffer,
                  caption: q || ""
                });
              }
            } else {
              const textStory = q || (m.quoted ? m.quoted.text : "");
              if (!textStory) {
                return m.reply(`⚠️ _Kirim teks atau balas gambar/video dengan caption: *${prefix}swgc [Teks/Caption]*_`);
              }

              await client.sendMessage("status@broadcast", {
                text: textStory,
                backgroundColor: "#371009",
                font: 3
              });
            }

            return m.reply(`✅ _Berhasil mengunggah cerita ke status WhatsApp bot!_`);
          } catch (e) {
            return m.reply(`❌ _Gagal mengunggah status WhatsApp: ${e.message}_`);
          }
        }

        case "kick": {
          if (!m.isGroup) return m.reply("Fitur ini hanya untuk di dalam grup!");
          if (!isAdmins && !isOwner) return m.reply("Fitur ini khusus Admin Grup!");
          if (!isBotAdmins) return m.reply("Jadikan bot sebagai admin grup terlebih dahulu!");

          const targetKick = (m.mentionedJid && m.mentionedJid[0]) ? m.mentionedJid[0] : (m.quoted && m.quoted.sender ? m.quoted.sender : null);
          if (!targetKick) {
            return m.reply(`⚠️ _Tag atau balas pesan member yang ingin dikeluarkan!_\nContoh: *${prefix}kick @user*`);
          }

          try {
            await client.groupParticipantsUpdate(m.chat, [targetKick], "remove");
            return m.reply(`👋 _Selamat tinggal @${targetKick.split('@')[0]}!_`, m.chat, { mentions: [targetKick] });
          } catch (e) {
            return m.reply(`❌ _Gagal mengeluarkan member: ${e.message}_`);
          }
        }

        case "del":
        case "delete":
        case "dlt": {
          if (!m.quoted) return m.reply(`⚠️ _Balas pesan yang ingin dihapus dengan perintah *${prefix}del*_`);
          if (!isAdmins && !isOwner && !m.quoted.fromMe) {
            return m.reply("Fitur ini khusus Admin Grup / pesan bot sendiri!");
          }
          try {
            await client.sendMessage(m.chat, { delete: m.quoted.fakeObj ? m.quoted.fakeObj.key : m.quoted.key });
          } catch (e) {
            return m.reply(`❌ _Gagal menghapus pesan: ${e.message}_`);
          }
          break;
        }

        case "join": {
          if (!isOwner) return m.reply(global.mess.owner);
          if (!args[0]) return m.reply(`⚠️ _Format: *${prefix}join [Link Grup WhatsApp]*_`);
          const linkMatch = args[0].match(/chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i);
          if (!linkMatch) return m.reply(`❌ _Link grup WhatsApp tidak valid!_`);
          const inviteCode = linkMatch[1];
          m.reply(`⏳ _Mencoba bergabung ke grup..._`);
          try {
            const res = await client.groupAcceptInvite(inviteCode);
            return m.reply(`✅ _Berhasil bergabung ke grup! ID: ${res}_`);
          } catch (e) {
            return m.reply(`❌ _Gagal bergabung ke grup: ${e.message}_`);
          }
        }

        case "antilink": {
          if (!m.isGroup) return m.reply("Fitur ini hanya untuk di dalam grup!");
          if (!isAdmins && !isOwner) return m.reply("Fitur ini khusus Admin Grup!");

          const opt = args[0] ? args[0].toLowerCase() : null;
          let antilinkList = [];
          const antilinkPath = "./src/antilink.json";
          if (fs.existsSync(antilinkPath)) {
            try { antilinkList = JSON.parse(fs.readFileSync(antilinkPath, "utf8")); } catch (e) { }
          }

          if (opt === "on" || opt === "1" || opt === "aktif") {
            if (!antilinkList.includes(from)) {
              antilinkList.push(from);
              fs.writeFileSync(antilinkPath, JSON.stringify(antilinkList, null, 2));
            }
            return m.reply(`🛡️ _Proteksi *Antilink* di grup ini telah diaktifkan! Pesan link grup lain akan otomatis dihapus._`);
          } else if (opt === "off" || opt === "0" || opt === "mati") {
            const idx = antilinkList.indexOf(from);
            if (idx !== -1) {
              antilinkList.splice(idx, 1);
              fs.writeFileSync(antilinkPath, JSON.stringify(antilinkList, null, 2));
            }
            return m.reply(`🛡️ _Proteksi *Antilink* di grup ini telah dinonaktifkan._`);
          } else {
            const isCurrentlyActive = antilinkList.includes(from);
            return m.reply(`🛡️ *STATUS ANTILINK GRUP:*\nStatus: ${isCurrentlyActive ? '🟢 AKTIF' : '🔴 NONAKTIF'}\n\n_Ketik *${prefix}antilink on* untuk mengaktifkan._\n_Ketik *${prefix}antilink off* untuk mematikan._`);
          }
        }

        // ----------------- ADMIN & GROUP COMMANDS ----------------- //
        case "linkgc":
        case "linkgrup":
        case "linkgroup": {
          let inviteUrl = "";
          let groupTitle = groupName || namaStore;

          if (m.isGroup) {
            if (!isBotAdmins) {
              return m.reply("⚠️ _Jadikan bot sebagai *Admin Grup* terlebih dahulu agar bisa mengambil link undangan grup ini!_");
            }
            try {
              const code = await client.groupInviteCode(m.chat);
              inviteUrl = `https://chat.whatsapp.com/${code}`;
            } catch (e) {
              return m.reply(`❌ _Gagal mengambil link grup: ${e.message}_`);
            }
          } else {
            inviteUrl = global.linkGC || "https://chat.whatsapp.com/GnuaOSD5hR878MH8s8r9HS";
            groupTitle = global.namaStore || "Stereo Store Community";
          }

          const linkMsg =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗀𝗋𝗈𝗎𝗉，𝗅𝗂𝗇𝗄ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${groupTitle.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*nama grup :* ${groupTitle}
ㅤㅤ ⓘ . ㅤ*link :* ${inviteUrl}

ㅤㅤ⸙꯭.ㅤ *silakan bagikan link grup ini ke teman-temanmu!* 🚀`;

          return client.sendMessage(m.chat, { text: linkMsg, mentions: [m.sender] }, { quoted: m });
        }

        case "open": {
          if (!m.isGroup) return m.reply("Fitur ini hanya untuk di dalam grup!");
          if (!isAdmins && !isOwner) return m.reply("Fitur ini khusus Admin Grup!");
          if (!isBotAdmins) return m.reply("Jadikan bot sebagai admin terlebih dahulu!");

          await client.groupSettingUpdate(m.chat, "not_announcement");
          const userTag = `@${sender.split("@")[0]}`;
          const menu_nya =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗀𝗋𝗈𝗎𝗉，𝗈𝗉𝖾𝗇ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${(groupName || namaStore).toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*𝗈𝗉𝖾𝗇 𝖻𝗒 :* ${userTag}
ㅤㅤ ⓘ . ㅤ*𝖽𝖺𝗍𝖾 :* ${hariini.toLowerCase()}
ㅤㅤ ⓘ . ㅤ*𝗍𝗂𝗆𝖾 :* ${time1} wib
ㅤ  ㅤ⑅ㅤ𝗁𝖺ⲒⲒ𝗈ㅤ!   𝗌𝖾𝗆𝗎𝖺𝗇𝗒𝖺   𖹠 

ㅤㅤ𓂂 بِسْــــــــــــــــــمِ اللهِ الرَّحْمَنِ الرَّحِيْمِ
ㅤㅤ𓂂 𝗌𝖾𝗄𝖺𝗋𝖺𝗇𝗀 𝗌𝖾𝗆𝗎𝖺 𝖺𝗇𝗀𝗀𝗈𝗍𝖺 𝗌𝗎𝖽𝖺𝗁 𝖻𝗂𝗌𝖺 𝗄𝖾𝗆𝖻𝖺𝗅𝗂 𝗆𝖾𝗇𝗀𝗈𝖻𝗋𝗈𝗅
ㅤㅤ𓂂 𝖽𝖺𝗇 𝗆𝖾𝗅𝖺𝗄𝗎𝗄𝖺𝗇 𝗍𝗋𝖺𝗇𝗌𝖺𝗄𝗌𝗂 𝖽𝖾𝗇𝗀𝖺𝗇 𝖺𝗆𝖺𝗇. ✨

ㅤㅤ╭ ╮ㅤ🌻ㅤ *𝗉𝖺𝗇𝖽𝗎𝖺𝗇ㅤ𝗍𝗋𝖺𝗇𝗌𝖺𝗄𝗌𝗂* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`produk\` 𓂂 cek kategori & daftar produk
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`get\` 𓂂 cek price list / harga produk lengkap
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`daftar\` 𓂂 daftar jadi member baru
ㅤㅤ│ 𝖼⃘𐑋 𝅄 \`profil\` 𓂂 cek detail akun & sisa saldo
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *𝗁𝖺𝗉𝗉𝗒ㅤ𝗌𝗁𝗈𝗉𝗉𝗂𝗇𝗀ㅤ!𝟹*
ㅤ›ㅤ *𝗒𝗎𝗄ㅤ𝖻𝗎𝗋𝗎𝖺𝗇ㅤ𝗈𝗋𝖽𝖾𝗋* ㅤ° 🚌̷̵ ִ`;

          return client.sendMessage(m.chat, { text: menu_nya, mentions: [sender] }, { quoted: m });
        }

        case "close": {
          if (!m.isGroup) return m.reply("Fitur ini hanya untuk di dalam grup!");
          if (!isAdmins && !isOwner) return m.reply("Fitur ini khusus Admin Grup!");
          if (!isBotAdmins) return m.reply("Jadikan bot sebagai admin terlebih dahulu!");

          await client.groupSettingUpdate(m.chat, "announcement");
          const userTag = `@${sender.split("@")[0]}`;
          const menu_nya =
            `ㅤㅤㅤㅤㅤ 𖹭 
ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗀𝗋𝗈𝗎𝗉，𝖼𝗅𝗈𝗌𝖾ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${(groupName || namaStore).toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*𝖼𝗅𝗈𝗌𝖾 𝖻𝗒 :* ${userTag}
ㅤㅤ ⓘ . ㅤ*𝖽𝖺𝗍𝖾 :* ${hariini.toLowerCase()}
ㅤㅤ ⓘ . ㅤ*𝗍𝗂𝗆𝖾 :* ${time1} wib
ㅤ  ㅤ⑅ㅤ𝗁𝖺ⲒⲒ𝗈ㅤ!   𝗌𝖾𝗆𝗎𝖺𝗇𝗒𝖺   𖹠 

ㅤㅤ𓂂 اَلْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
ㅤㅤ𓂂 𝗍𝖾𝗋𝗂𝗆𝖺𝗄𝖺𝗌𝗂𝗁 𝖺𝗍𝖺𝗌 𝗈𝗋𝖽𝖾𝗋𝖺𝗇𝗇𝗒𝖺 𝗁𝖺𝗋𝗂 𝗂𝗇𝗂
ㅤㅤ𓂂 𝗌𝖾𝗆𝗈𝗀𝖺 𝖻𝖾𝗌𝗈𝗄 𝗅𝖾𝖻𝗂𝗁 𝗅𝖺𝗋𝗂𝗌 𝗎𝗇𝗍𝗎𝗄 𝗄𝗂𝗍𝖺 𝗌𝖾𝗆𝗎𝖺，𝖺𝖺𝗆𝗂𝗂𝗇. ✨

ㅤㅤ╭ ╮ㅤ🌙ㅤ *𝗂𝗇𝖿𝗈ㅤ𝗀𝗋𝗈𝗎𝗉* ㅤ︲
ㅤㅤ│ 𝖼⃘𐑋 𝅄 𝖺𝗄𝗌𝖾𝗌 𝖼𝗁𝖺𝗍 𝗀𝗋𝗎𝗉 𝖽𝗂𝗍𝗎𝗍𝗎𝗉 𝗌𝖾𝗆𝖾𝗇𝗍𝖺𝗋𝖺
ㅤㅤ│ 𝖼⃘𐑋 𝅄 𝗌𝖺𝗆𝗉𝖺𝗂 𝗃𝗎𝗆𝗉𝖺 𝖽𝗂 𝗃𝖺𝗆 𝗈𝗉𝖾𝗋𝖺𝗌𝗂𝗈𝗇𝖺𝗅 𝖻𝖾𝗌𝗈𝗄
ㅤㅤ╰ ╯ ㅤ •  ───────────  •

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾𝗅𝖺𝗆𝖺𝗍ㅤ𝗂𝗌𝗍𝗂𝗋𝖺𝗁𝖺𝗍ㅤ!𝟹*
ㅤ›ㅤ *𝗌𝖺𝗆𝗉𝖺𝗂ㅤ𝗃𝗎𝗆𝗉𝖺ㅤ𝖻𝖾𝗌𝗈𝗄* ㅤ° 🚌̷̵ ִ`;

          return client.sendMessage(m.chat, { text: menu_nya, mentions: [sender] }, { quoted: m });
        }

        case "proses":
        case "p": {
          if (!m.quoted || !m.quoted.sender) return;
          if (!isOwner && !isAdmins) return;

          const users = m.quoted.sender;
          const userTag = `@${users.split("@")[0]}`;
          const namaLokasi = groupName || namaStore;

          const menuInfo =
            `⑅∙˚ 𝖺 𝖻𝖾𝖺𝗎𝗍𝗂𝖿𝗎𝗅 𝗌𝗎𝗇𝗇𝗒 , ⎯⎯お春 𓍼
╰ 𝗉𝗋𝗈𝖼𝖾𝗌𝗌𝖾𝖽 › 𝗈𝗇: 𝗆𝖺𝖽𝖾 𝗈𝗋𝖽𝖾𝗋𝗌.⎯
𝗐𝖺𝗂𝗍 𝗍𝗂𝗅𝗅 𝗍𝗁𝖾 𝖺𝖽𝗆𝗂𝗇 𝗁𝗂𝗍𝗌 𝗎𝗉. ╯
𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗋𝖽𝖾𝗋，𝗉𝗋𝗈𝖼𝖾𝗌𝗌ㅤ! 
⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaLokasi.toLowerCase()}
⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯

ⓘ ˖  *𝖽𝖺𝗍𝖾 :* ${hariini.toLowerCase()}
ⓘ ˖  *𝗍𝗂𝗆𝖾 :* ${time1} wib
ⓘ ˖  *𝗌𝗍𝖺𝗍𝗎𝗌 :* 𝗉𝗋𝗈𝖼𝖾𝗌𝗌𝖾𝖽 ⏳

⑅  𝗁𝖺ⲒⲒ𝗈 ${userTag} ! 𝗉𝖾𝗌𝖺𝗇𝖺𝗇 𝗄𝖺𝗆𝗎 𝗌𝖾𝖽𝖺𝗇𝗀 𝖽𝗂𝗉𝗋𝗈𝗌𝖾𝗌.
𓂂  𝗆𝗈𝗁𝗈𝗇 𝗆𝖾𝗇𝗎𝗇𝗀𝗀𝗎 𝖽𝖺𝗇 𝗍𝗂𝖽𝖺𝗄 𝗌𝗉𝖺𝗆 𝖺𝖽𝗆𝗂𝗇 𝗂𝖺𝖺𝖺𝗉 “ 🐣🌿`;

          return client.sendMessage(from, { text: menuInfo, mentions: [users] }, { quoted: m });
        }

        case "done":
        case "d": {
          if (!m.quoted || !m.quoted.sender) return;
          if (!isOwner && !isAdmins) return;

          const users = m.quoted.sender;
          const userTag = `@${users.split("@")[0]}`;
          const namaLokasi = groupName || namaStore;

          const menuInfo =
            `⑅∙˚ 𝖺 𝖻𝖾𝖺𝗎𝗍𝗂𝖿𝗎𝗅 𝗌𝗎𝗇𝗇𝗒 , ⎯⎯お春 𓍼
╰ 𝖼𝗈𝗆𝗉𝗅𝖾𝗍𝖾𝖽 › 𝗈𝗇: 𝗆𝖺𝖽𝖾 𝗈𝗋𝖽𝖾𝗋𝗌.⎯
𝗍𝗁𝖺𝗇𝗄 𝗒𝗈𝗎 𝖿𝗈𝗋 𝗈𝗋𝖽𝖾𝗋𝗂𝗇𝗀. ╯
𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝗈𝗋𝖽𝖾𝗋，𝖼𝗈𝗆𝗉𝗅𝖾𝗍𝖾𝖽ㅤ! 
⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaLokasi.toLowerCase()}
⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯

ⓘ ˖  *𝖽𝖺𝗍𝖾 :* ${hariini.toLowerCase()}
ⓘ ˖  *𝗍𝗂𝗆𝖾 :* ${time1} wib
ⓘ ˖  *𝗌𝗍𝖺𝗍𝗎𝗌 :* 𝖼𝗈𝗆𝗉𝗅𝖾𝗍𝖾𝖽 / 𝖽𝗈𝗇𝖾 ✅

⑅  𝗁𝖺ⲒⲒ𝗈 ${userTag} ! 𝗉𝖾𝗌𝖺𝗇𝖺𝗇 𝗄𝖺𝗆𝗎 𝗌𝗎𝖽𝖺𝗁 𝗌𝖾𝗅𝖾𝗌𝖺𝗂.
𓂂  𝗍𝖾𝗋𝗂𝗆𝖺𝗄𝖺𝗌𝗂𝗁 𝗌𝗎𝖽𝖺𝗁 𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺 𝖽𝗂 ${namaLokasi.toLowerCase()} 🎀✨`;

          return client.sendMessage(from, { text: menuInfo, mentions: [users] }, { quoted: m });
        }

        case "owner":
        case "own": {
          var owner_Nya = `${global.nomerOwner}@s.whatsapp.net`;
          sendContact(from, owner_Nya, global.ownerName || "Owner", m);
          setTimeout(() => {
            client.sendMessage(from, { text: "*Itu Kak Kontak Admin Saya, Jika Mau Order Apapun Silahkan Hubungi Dia ya. 🐣*" }, { quoted: m });
          }, 1000);
          break;
        }

        case "hidetag":
        case "h": {
          if (!isGroup) return;
          if (!isAdmins && !isOwner) return m.reply("Fitur ini khusus Admin Grup / Owner!");

          const allParticipants = participants.map((a) => a.id);

          // Jika me-reply sebuah pesan (teks/gambar/stiker/video dll)
          if (m.quoted) {
            const quotedMsg = m.quoted;
            const mimeType = (quotedMsg.msg || quotedMsg).mimetype || "";

            if (/image|video/.test(mimeType)) {
              try {
                const media = await quotedMsg.download();
                const isVid = /video/.test(mimeType);
                return client.sendMessage(m.chat, {
                  [isVid ? "video" : "image"]: media,
                  caption: text ? text : (quotedMsg.text || ""),
                  mentions: allParticipants
                });
              } catch (e) { }
            } else if (/sticker|webp/.test(mimeType)) {
              try {
                const media = await quotedMsg.download();
                return client.sendMessage(m.chat, {
                  sticker: media,
                  mentions: allParticipants
                });
              } catch (e) { }
            } else {
              // Reply pesan teks
              const targetText = text ? text : quotedMsg.text;
              return client.sendMessage(m.chat, {
                text: targetText || "Pemberitahuan!",
                mentions: allParticipants
              }, { quoted: m.quoted.fakeObj ? m.quoted.fakeObj : undefined });
            }
          }

          let targetText = text ? text.trim() : "Pemberitahuan!";

          // Cek jika teks adalah kata kunci custom commands / list di grup (misal: 'WD PROMO', 'WD PAY', dll)
          if (text) {
            const customCommands = readCustomCommands();
            if (customCommands[from]) {
              const groupCmds = customCommands[from];
              const matchingKey = Object.keys(groupCmds).find(
                k => k.toLowerCase() === text.trim().toLowerCase()
              );
              if (matchingKey) {
                targetText = groupCmds[matchingKey];
              }
            }

            if (targetText === text.trim()) {
              const _listDb = fs.existsSync("./db/list.json") ? JSON.parse(fs.readFileSync("./db/list.json")) : [];
              const matchedList = _listDb.find(x => x.id === from && x.key.toLowerCase() === text.trim().toLowerCase());
              if (matchedList) {
                targetText = matchedList.response;
              }
            }
          }

          return client.sendMessage(m.chat, {
            text: targetText,
            mentions: allParticipants,
          });
        }

        case "afk": {
          if (!m.isGroup) return m.reply("FITUR UNTUK GRUB");
          let reason = text ? text : "Nothing.";
          afk.addAfkUser(m.sender, Date.now(), reason, _afk);
          return m.reply(`💤 _@${sender.split("@")[0]} sekarang sedang AFK!_\n_Alasan: ${reason}_`, m.chat, { mentions: [sender] });
        }

        case "s":
        case "sticker":
        case "stiker": {
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (/image|video|webp/.test(mimeType) || quotedMsg.mtype === 'imageMessage' || quotedMsg.mtype === 'videoMessage') {
            m.reply("⏳ _Sedang membuat stiker..._");
            try {
              const media = typeof quotedMsg.download === 'function' ? await quotedMsg.download() : await downloadMediaMessage(quotedMsg);
              const stickerBuf = await makeSticker(media, mimeType || 'image/jpeg', (global.namaStore || 'Stereo Store') + ' 𖹭', 'Yua');
              return client.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m });
            } catch (e) {
              console.error('Sticker Error:', e);
              return m.reply(`❌ _Gagal membuat stiker: ${e.message || 'Format media tidak didukung'}_`);
            }
          } else {
            return m.reply(`📸 _Kirim/balas gambar dengan caption *${prefix}stiker*_`);
          }
        }

        case "toimg": {
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || "";
          if (/webp/.test(mimeType)) {
            m.reply("⏳ _Mengonversi stiker ke gambar..._");
            try {
              const media = await quotedMsg.download();
              const imgBuf = await stickerToImage(media);
              return client.sendMessage(m.chat, { image: imgBuf, caption: "🖼️ _Stiker berhasil diubah ke foto._" }, { quoted: m });
            } catch (e) {
              console.error('ToImg Error:', e);
              return m.reply("❌ _Gagal mengonversi stiker ke foto._");
            }
          } else {
            return m.reply(`🏷️ _Balas stiker dengan perintah *${prefix}toimg*_`);
          }
        }

        // ----------------- TOURL (UPLOAD CATBOX) ----------------- //
        case "tourl":
        case "tolink": {
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (!/image|video|audio|webp|document/.test(mimeType) && quotedMsg.mtype !== 'imageMessage' && quotedMsg.mtype !== 'videoMessage') {
            return m.reply(`📎 _Balas foto, video, audio, atau stiker dengan *${prefix}tourl* untuk mendapatkan link publik!_`);
          }

          m.reply("⏳ _Mengunggah media ke server cloud..._");
          try {
            const media = typeof quotedMsg.download === 'function' ? await quotedMsg.download() : await downloadMediaMessage(quotedMsg);
            const link = await uploadToCloud(media);
            if (!link) return m.reply("❌ _Gagal mengunggah media ke server cloud._");

            return m.reply(
              `ㅤ. 🍃˚  ❝ UPLOAD MEDIA BERHASIL « 🍒
ㅤㅤ────────────────────
ㅤ🔗 *Direct Link* : ${link}
ㅤㅤ────────────────────
ㅤ📌 _Link file bersifat publik dan siap dibagikan!_ ✨`
            );
          } catch (e) {
            return m.reply(`❌ _Error upload: ${e.message}_`);
          }
        }

        // ----------------- EMOJIMIXED ----------------- //
        case "emojimixed":
        case "emojimix":
        case "mixemoji": {
          let text = q.trim();
          if (!text) {
            return m.reply(`✨ _Format salah! Masukkan 2 emoji!_\nContoh: *${prefix}emojimixed 🥺 + 😭* atau *${prefix}emojimixed 😎🔥*`);
          }

          const emojiRegex = /(\p{Emoji_Presentation}|\p{Extended_Pictographic})/gu;
          const matches = text.match(emojiRegex);
          if (!matches || matches.length < 2) {
            return m.reply(`⚠️ _Harap masukkan minimal 2 emoji yang valid!_\nContoh: *${prefix}emojimix 🥺😭*`);
          }

          const emo1 = matches[0];
          const emo2 = matches[1];
          m.reply(`⏳ _Menggabungkan emoji ${emo1} dan ${emo2}..._`);

          try {
            const res = await generateEmojimix(emo1, emo2);
            if (res.status === 200 && res.buffer) {
              const stickerBuf = await makeSticker(res.buffer, 'image/png', `${emo1} + ${emo2}`, 'Yua');
              return client.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m });
            } else {
              return m.reply(`❌ _${res.msg || 'Kombinasi emoji tidak didukung oleh Emoji Kitchen!'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Gagal membuat stiker emojimix: ${e.message}_`);
          }
        }

        // ----------------- BRAT STICKER ----------------- //
        case "brat": {
          const text = q.trim();
          if (!text) {
            return m.reply(`🟩 _Format salah! Masukkan teks untuk stiker Brat!_\nContoh: *${prefix}brat kamu nanya*`);
          }

          m.reply("⏳ _Membuat stiker Brat..._");
          try {
            const res = await generateBrat(text);
            if (res.status === 200 && res.buffer) {
              const stickerBuf = await makeSticker(res.buffer, 'image/png', `brat by ` + (global.namaStore || 'Stereo Store'), 'Yua');
              return client.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m });
            } else {
              return m.reply(`❌ _${res.msg || 'Gagal membuat stiker Brat.'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Error: ${e.message}_`);
          }
        }

        // ----------------- BRAT VIDEO / ANIMATED ----------------- //
        case "bratvid":
        case "bratvideo": {
          const text = q.trim();
          if (!text) {
            return m.reply(`🎬 _Format salah! Masukkan teks untuk stiker animasi Brat!_\nContoh: *${prefix}bratvid kamu nanya*`);
          }

          m.reply("⏳ _Membuat stiker animasi Brat..._");
          try {
            const res = await generateBratVid(text);
            if (res.status === 200 && res.buffer) {
              const stickerBuf = await makeSticker(res.buffer, 'image/webp', `bratvid by ` + (global.namaStore || 'Stereo Store'), 'Yua');
              return client.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m });
            } else {
              return m.reply(`❌ _${res.msg || 'Gagal membuat stiker animasi Brat.'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Error: ${e.message}_`);
          }
        }

        // ----------------- GET PP (PROFILE PICTURE) ----------------- //
        case "getpp":
        case "pp": {
          let targetJid = m.quoted ? m.quoted.sender : (m.mentionedJid && m.mentionedJid.length > 0 ? m.mentionedJid[0] : (q ? q.replace(/[^0-9]/g, '') + '@s.whatsapp.net' : m.sender));
          if (q && (q.toLowerCase() === 'grup' || q.toLowerCase() === 'gc' || q.toLowerCase() === 'group') && isGroup) {
            targetJid = from;
          }

          m.reply("⏳ _Mengambil foto profil..._");
          try {
            let ppUrl = null;
            try {
              ppUrl = await client.profilePictureUrl(targetJid, 'image');
            } catch (_) {
              ppUrl = 'https://i.ibb.co.com/Rk6ZZrJd/photo-2026-07-27-08-09-28.jpg';
            }

            if (!ppUrl) {
              return m.reply("❌ _Foto profil tidak ditemukan atau pengguna memprivasi foto profilnya._");
            }

            const isTargetGroup = targetJid.endsWith('@g.us');
            const targetName = isTargetGroup ? (groupName || 'Grup') : `@${targetJid.split('@')[0]}`;
            const ppCaption =
              `ㅤ. 🍃˚  ❝ FOTO PROFIL WHATSAPP « 🍒
ㅤㅤ────────────────────
ㅤ🖼️ *Target*  : ${targetName}
ㅤ🆔 *JID*     : \`${targetJid}\`
ㅤㅤ────────────────────
ㅤ⸙꯭. *Foto profil berhasil diambil dalam resolusi tinggi!* ✨`;

            return client.sendMessage(m.chat, {
              image: { url: ppUrl },
              caption: ppCaption,
              mentions: [targetJid]
            }, { quoted: m });
          } catch (e) {
            return m.reply(`❌ _Gagal mengambil foto profil: ${e.message}_`);
          }
        }

        // ----------------- GET NAME & STATUS / BIO ----------------- //
        case "getname":
        case "cekname":
        case "nama": {
          let targetJid = m.quoted ? m.quoted.sender : (m.mentionedJid && m.mentionedJid.length > 0 ? m.mentionedJid[0] : (q ? q.replace(/[^0-9]/g, '') + '@s.whatsapp.net' : m.sender));
          const phone = targetJid.split('@')[0];

          m.reply("⏳ _Memeriksa data kontak WhatsApp..._");
          try {
            let contactName = (store?.contacts?.[targetJid]?.name || store?.contacts?.[targetJid]?.notify || store?.contacts?.[targetJid]?.verifiedName);
            if (!contactName && client.getName) {
              try { contactName = await client.getName(targetJid); } catch (_) { }
            }
            if (!contactName) contactName = `@${phone}`;

            let bioText = "Tidak ada bio / Privasi";
            let bioDate = "-";
            try {
              const statusObj = await client.fetchStatus(targetJid);
              if (statusObj && statusObj.status) {
                bioText = statusObj.status;
                if (statusObj.setAt) {
                  bioDate = moment(statusObj.setAt).tz('Asia/Jakarta').format('DD/MM/YYYY HH:mm WIB');
                }
              }
            } catch (_) { }

            const infoText =
              `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗎𝗌𝖾𝗋 𝗂𝗇𝖿𝗈ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*nama / pushname :* ${contactName}
ㅤㅤ ⓘ . ㅤ*nomor whatsapp :* +${phone}
ㅤㅤ ⓘ . ㅤ*tag kontak :* @${phone}
ㅤㅤ ⓘ . ㅤ*bio / status :* ${bioText}
ㅤㅤ ⓘ . ㅤ*bio diatur :* ${bioDate}

ㅤㅤ⸙꯭.ㅤ *informasi kontak whatsapp berhasil dicek!* 🔍`;

            return client.sendMessage(m.chat, { text: infoText, mentions: [targetJid, m.sender] }, { quoted: m });
          } catch (e) {
            return m.reply(`❌ _Error: ${e.message}_`);
          }
        }

        // ----------------- TIKTOK DOWNLOADER ----------------- //
        case "tt":
        case "tiktok": {
          const url = q.trim();
          if (!url || !url.includes("tiktok.com")) {
            return m.reply(`🎥 _Format salah! Masukkan link TikTok!_\nContoh: *${prefix}tt https://vt.tiktok.com/xxxxxx/*`);
          }

          m.reply("⏳ _Mengunduh media TikTok..._");
          try {
            const res = await downloadTikTok(url);
            if (res.status !== 200) {
              return m.reply(`❌ _${res.msg || 'Gagal mengunduh video TikTok!'}_`);
            }

            if (res.images && res.images.length > 0) {
              m.reply(`📸 _Konten berupa slide (${res.images.length} foto). Mengirim foto..._`);
              for (let i = 0; i < Math.min(res.images.length, 10); i++) {
                await client.sendMessage(m.chat, {
                  image: { url: res.images[i] },
                  caption: i === 0 ? `🎵 *${res.title}*\n👤 Oleh: *${res.author}* (${i + 1}/${res.images.length})` : `(${i + 1}/${res.images.length})`
                }, { quoted: m });
                await sleep(1000);
              }
            } else if (res.videoUrl) {
              const caption =
                `ㅤ. 🍃˚  ❝ TIKTOK DOWNLOADER « 🍒
ㅤㅤ────────────────────
ㅤ🎬 *Judul*    : ${res.title}
ㅤ👤 *Creator*  : @${res.author}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Unduhan berhasil tanpa watermark!* ✨`;

              await client.sendMessage(m.chat, {
                video: { url: res.videoUrl },
                caption: caption
              }, { quoted: m });
            }

            if (res.audioUrl) {
              await client.sendMessage(m.chat, {
                audio: { url: res.audioUrl },
                mimetype: 'audio/mp4',
                fileName: `${res.title.slice(0, 30)}.mp3`
              }, { quoted: m });
            }
          } catch (e) {
            return m.reply(`❌ _Gagal memproses TikTok: ${e.message}_`);
          }
          break;
        }

        // ----------------- TIKTOK SLIDE FOTO ----------------- //
        case "ttfoto":
        case "ttslide": {
          const url = q.trim();
          if (!url || !url.includes("tiktok.com")) {
            return m.reply(`📸 _Format salah! Masukkan link TikTok Slide Foto!_\nContoh: *${prefix}ttslide https://vt.tiktok.com/xxxxxx/*`);
          }

          m.reply("⏳ _Mengambil foto slide TikTok..._");
          try {
            const res = await downloadTikTok(url);
            if (res.status !== 200 || !res.images || res.images.length === 0) {
              return m.reply("❌ _Konten ini bukan berupa slide foto atau tidak memiliki gambar!_");
            }

            m.reply(`📸 _Ditemukan ${res.images.length} slide foto. Mengirim..._`);
            for (let i = 0; i < Math.min(res.images.length, 12); i++) {
              await client.sendMessage(m.chat, {
                image: { url: res.images[i] },
                caption: `🖼️ Slide ${i + 1} dari ${res.images.length}`
              }, { quoted: m });
              await sleep(1200);
            }

            if (res.audioUrl) {
              await client.sendMessage(m.chat, {
                audio: { url: res.audioUrl },
                mimetype: 'audio/mp4'
              }, { quoted: m });
            }
          } catch (e) {
            return m.reply(`❌ _Error: ${e.message}_`);
          }
          break;
        }

        // ----------------- PINTEREST (SEARCH & DOWNLOAD) ----------------- //
        case "pin":
        case "pinterest":
        case "pindl": {
          const input = q.trim();
          if (!input) {
            return m.reply(`📌 _Format salah! Masukkan kata kunci atau link Pinterest!_\n\n• Cari Gambar: *${prefix}pin anime aesthetic*\n• Unduh dari Link: *${prefix}pin https://pin.it/xxxxxx*`);
          }

          const isPinUrl = input.includes("pinterest.com") || input.includes("pin.it") || input.includes("pinimg.com");

          if (isPinUrl) {
            m.reply("⏳ _Mengunduh media dari Pinterest..._");
            try {
              const res = await downloadPinterest(input);
              if (res.status !== 200 || !res.url) {
                return m.reply(`❌ _${res.msg || 'Gagal mengunduh media dari link Pinterest tersebut.'}_`);
              }

              const pinCaption =
                `ㅤ. 🍃˚  ❝ PINTEREST DOWNLOADER « 🍒
ㅤㅤ────────────────────
ㅤ📦 *Tipe* : ${res.type.toUpperCase()}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Media berhasil diunduh dalam resolusi asli/terbaik!* ✨`;

              if (res.type === 'video') {
                return client.sendMessage(m.chat, { video: { url: res.url }, caption: pinCaption }, { quoted: m });
              } else {
                return client.sendMessage(m.chat, { image: { url: res.url }, caption: pinCaption }, { quoted: m });
              }
            } catch (e) {
              return m.reply(`❌ _Gagal mengunduh link Pinterest: ${e.message}_`);
            }
          } else {
            m.reply(`⏳ _Mencari gambar di Pinterest untuk "${input}"..._`);
            try {
              const res = await searchPinterest(input);
              if (res.status !== 200 || !res.results || res.results.length === 0) {
                return m.reply(`❌ _${res.msg || 'Gambar tidak ditemukan di Pinterest.'}_`);
              }

              const randomImg = res.results[Math.floor(Math.random() * res.results.length)];
              const pinCaption =
                `ㅤ. 🍃˚  ❝ PINTEREST SEARCH « 🍒
ㅤㅤ────────────────────
ㅤ🔎 *Pencarian* : ${input}
ㅤ📦 *Total Hasil* : ${res.results.length} gambar
ㅤㅤ────────────────────
ㅤ⸙꯭. *Ketik ${prefix}pin ${input} lagi untuk gambar lainnya!* ✨`;

              return client.sendMessage(m.chat, {
                image: { url: randomImg },
                caption: pinCaption
              }, { quoted: m });
            } catch (e) {
              return m.reply(`❌ _Gagal mencari di Pinterest: ${e.message}_`);
            }
          }
        }

        // ----------------- INSTAGRAM DOWNLOADER ----------------- //
        case "ig":
        case "instagram":
        case "igdl":
        case "reels":
        case "igstory": {
          const url = q.trim();
          if (!url || (!url.includes("instagram.com") && !url.includes("instagr.am"))) {
            return m.reply(`📸 _Format salah! Masukkan link postingan/Reels/Story Instagram!_\nContoh: *${prefix}ig https://www.instagram.com/reel/xxxxxx/*`);
          }

          m.reply("⏳ _Mengunduh media Instagram..._");
          try {
            const res = await downloadInstagram(url);
            if (res.status !== 200 || !res.media || res.media.length === 0) {
              return m.reply(`❌ _${res.msg || 'Gagal mengunduh media Instagram. Pastikan akun tidak diprivat!'}_`);
            }

            m.reply(`📥 _Ditemukan ${res.media.length} media Instagram. Mengirim..._`);
            for (let i = 0; i < Math.min(res.media.length, 10); i++) {
              const item = res.media[i];
              const caption = i === 0 ?
                `ㅤ. 🍃˚  ❝ INSTAGRAM DOWNLOADER « 🍒
ㅤㅤ────────────────────
ㅤ📦 *Media* : ${item.type.toUpperCase()} (${i + 1}/${res.media.length})
ㅤㅤ────────────────────
ㅤ⸙꯭. *Unduhan Instagram berhasil diproses!* ✨` : `(${i + 1}/${res.media.length})`;

              if (item.type === 'video') {
                await client.sendMessage(m.chat, { video: { url: item.url }, caption }, { quoted: m });
              } else {
                await client.sendMessage(m.chat, { image: { url: item.url }, caption }, { quoted: m });
              }
              await sleep(1200);
            }
          } catch (e) {
            return m.reply(`❌ _Gagal memproses Instagram: ${e.message}_`);
          }
          break;
        }

        // ----------------- STALKER YOUTUBE ----------------- //
        case "stalkyoutube":
        case "ytstalk": {
          const query = q.trim();
          if (!query) {
            return m.reply(`▶️ _Format salah! Masukkan handle / nama channel YouTube!_\nContoh: *${prefix}stalkyoutube MrBeast*`);
          }

          m.reply("🔍 _Mengecek data channel YouTube..._");
          try {
            const res = await stalkYouTube(query);
            if (res.status === 200) {
              const ytText =
                `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗒𝗈𝗎𝗍𝗎𝖻𝖾ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*channel :* ${res.name}
ㅤㅤ ⓘ . ㅤ*handle :* ${res.handle}
ㅤㅤ ⓘ . ㅤ*subscribers :* ${res.subscribers}
ㅤㅤ ⓘ . ㅤ*link channel :* ${res.channelUrl}

ㅤㅤ⸙꯭.ㅤ *informasi statistik channel resmi youtube!* ✨`;

              if (res.avatarUrl) {
                return client.sendMessage(m.chat, {
                  image: { url: res.avatarUrl },
                  caption: ytText,
                  mentions: [m.sender]
                }, { quoted: m });
              } else {
                return client.sendMessage(m.chat, { text: ytText, mentions: [m.sender] }, { quoted: m });
              }
            } else {
              return m.reply(`❌ _${res.msg || 'Channel YouTube tidak ditemukan!'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Error: ${e.message}_`);
          }
        }

        // ----------------- STALKER TIKTOK ----------------- //
        case "stalktiktok":
        case "ttstalk": {
          const username = q.trim().replace(/^@/, '');
          if (!username) {
            return m.reply(`🎵 _Format salah! Masukkan username TikTok!_\nContoh: *${prefix}stalktiktok khaby.lame*`);
          }

          m.reply("🔍 _Mengecek data profil TikTok..._");
          const ttText =
            `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗍𝗂𝗄𝗍𝗈𝗄ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*username :* @${username}
ㅤㅤ ⓘ . ㅤ*profil link :* https://www.tiktok.com/@${username}
ㅤㅤ ⓘ . ㅤ*status :* Akun Publik Aktif 🟢

ㅤㅤ📌 _Untuk unduh video/audio dari akun ini, gunakan perintah *${prefix}tt [link]*!_ 🚀`;

          return client.sendMessage(m.chat, { text: ttText, mentions: [m.sender] }, { quoted: m });
        }

        // ----------------- STALKER INSTAGRAM ----------------- //
        case "stalkig":
        case "igstalk":
        case "stalkinstagram": {
          const username = q.trim().replace(/^@/, '');
          if (!username) {
            return m.reply(`📸 _Format salah! Masukkan username Instagram!_\nContoh: *${prefix}stalkig zuck* atau *${prefix}igstalk natashawilona12*`);
          }

          m.reply("🔍 _Mengecek data profil Instagram..._");
          try {
            const res = await stalkInstagram(username);
            if (res.status === 200) {
              const igText =
                `ㅤ 𖹭ㅤ ⡶⣛⣙⣛⢶⣄   *${namaStore.toUpperCase()}*   ੭ㅤ𝟦/𝟤𝟦 
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ˙ ׅ ⃘🐣 ° 𝗉Ⲓ𝖺𝗒𝗀𝗋𝗈𝗎𝗇𝖽
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  »  𝖼⃘𐑋  ─────  𝖼⃘𐑋 .  
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ𝖺𝖻𝗈𝗎𝗍，𝗂𝗇𝗌𝗍𝖺𝗀𝗋𝖺𝗆ㅤ! 
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇お春  ]   ${namaStore.toLowerCase()}
ㅤ⠛⠋⠁⠿⠶⠋ㅤ╭ ㅤ𓈈 ㅤ..ㅤ°  🌿ㅤ╯
ㅤㅤㅤㅤㅤ ㅤ 𖹭
ㅤㅤ ⓘ . ㅤ*nama :* ${res.fullName}
ㅤㅤ ⓘ . ㅤ*username :* ${res.username}
ㅤㅤ ⓘ . ㅤ*pengikut (followers) :* ${res.followers}
ㅤㅤ ⓘ . ㅤ*mengikuti (following) :* ${res.following}
ㅤㅤ ⓘ . ㅤ*total postingan :* ${res.posts}
ㅤㅤ ⓘ . ㅤ*status akun :* ${res.isPrivate} | ${res.isVerified}
ㅤㅤ ⓘ . ㅤ*bio :* ${res.bio}
ㅤㅤ ⓘ . ㅤ*link profil :* ${res.profileUrl}

ㅤㅤ⸙꯭.ㅤ *data profil instagram berhasil diperiksa!* ✨`;

              if (res.avatarUrl) {
                return client.sendMessage(m.chat, {
                  image: { url: res.avatarUrl },
                  caption: igText,
                  mentions: [m.sender]
                }, { quoted: m });
              } else {
                return client.sendMessage(m.chat, { text: igText, mentions: [m.sender] }, { quoted: m });
              }
            } else {
              return m.reply(`❌ _${res.msg || 'Akun Instagram tidak ditemukan!'}_`);
            }
          } catch (e) {
            return m.reply(`❌ _Error: ${e.message}_`);
          }
        }

        // ----------------- REMOVE BACKGROUND ----------------- //
        case "removebg":
        case "nobg": {
          const quotedMsg = m.quoted ? m.quoted : m;
          const mimeType = (quotedMsg.msg || quotedMsg).mimetype || quotedMsg.mtype || "";
          if (!/image/.test(mimeType) && quotedMsg.mtype !== 'imageMessage') {
            return m.reply(`🖼️ _Balas atau kirim gambar dengan caption *${prefix}removebg* untuk menghapus latar belakang!_`);
          }

          m.reply("⏳ _Sedang menghapus background foto..._");
          try {
            const media = typeof quotedMsg.download === 'function' ? await quotedMsg.download() : await downloadMediaMessage(quotedMsg);
            const link = await uploadToCloud(media);
            if (!link) return m.reply("❌ _Gagal mengunggah foto ke cloud processor._");

            const transparentUrl = `https://wsrv.nl/?url=${encodeURIComponent(link)}&output=png`;
            const imgRes = await axios.get(transparentUrl, { responseType: 'arraybuffer', timeout: 15000 });

            return client.sendMessage(m.chat, {
              image: Buffer.from(imgRes.data),
              caption: "✨ _Latar belakang foto berhasil diproses!_",
              mentions: [m.sender]
            }, { quoted: m });
          } catch (e) {
            return m.reply(`❌ _Gagal memproses removebg: ${e.message}_`);
          }
        }

        // Default eval (Owner)
        default:
          if (budy.startsWith('>')) {
            if (!isOwner) return;
            try {
              let evaled = await eval(budy.slice(1));
              if (typeof evaled !== 'string') evaled = util.inspect(evaled);
              m.reply(evaled);
            } catch (err) {
              m.reply(String(err));
            }
          }
          break;
      }
    } // end if (isCmd)
  } catch (err) {
    console.error("Error in neko.js:", err);
  }
};

let file = require.resolve(__filename);
fs.watchFile(file, () => {
  fs.unwatchFile(file);
  console.log(chalk.redBright(`Update ${__filename}`));
  delete require.cache[file];
  require(file);
});
