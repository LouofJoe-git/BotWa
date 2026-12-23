require('./db/config.js')
const baileys = require('baileys')
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    jidDecode,
    proto,
    getContentType,
    Browsers,
    makeCacheableSignalKeyStore
} = baileys
const pino = require('pino')
const { Boom } = require('@hapi/boom')
const fs = require('fs')
const path = require('path')
const readline = require('readline')
const chalk = require('chalk')
const axios = require('axios')
const crypto = require('crypto')
const moment = require('moment-timezone')
const { color } = require('./lib/color')
const { smsg } = require('./lib/myfunc')
const storeHandler = require('./lib/store')
const midtrans = require('./lib/midtrans')

// Canvas & Font Registration
let createCanvas, loadImage, registerFont
try {
    const canvasPkg = require('canvas')
    createCanvas = canvasPkg.createCanvas
    loadImage = canvasPkg.loadImage
    registerFont = canvasPkg.registerFont
    const fontPath = path.join(__dirname, 'assets/font/Vividly-Regular.ttf')
    if (fs.existsSync(fontPath)) {
        registerFont(fontPath, { family: 'Vividly' })
    }
} catch (e) {
    // Canvas opsional jika modul belum terinstall
}

// WelcomeCard Builder Class
class WelcomeCard {
    constructor() {
        this.name = ''
        this.avatar = ''
        this.message = ''
        this.background = ''
        this.color = '371009'
        this.groupName = ''
        this.namePosition = { x: 264, y: 189 }
        this.messagePosition = { x: 264, y: 228 }
        this.groupNamePosition = { x: 229, y: 127 }
    }

    setName(name) { this.name = name; return this }
    setAvatar(avatar) { this.avatar = avatar; return this }
    setMessage(message) { this.message = message; return this }
    setBackground(background) { this.background = background; return this }
    setColor(color) { this.color = color; return this }
    setGroupName(groupName) { this.groupName = groupName; return this }
    setNamePosition(x, y) { this.namePosition = { x, y }; return this }
    setMessagePosition(x, y) { this.messagePosition = { x, y }; return this }
    setGroupNamePosition(x, y) { this.groupNamePosition = { x, y }; return this }

    async build() {
        if (!createCanvas || !loadImage) {
            throw new Error("Canvas library is not installed")
        }
        const canvas = createCanvas(800, 400)
        const ctx = canvas.getContext('2d')

        let bgImg
        try {
            bgImg = await loadImage(this.background)
        } catch (_) {
            bgImg = await loadImage('https://i.ibb.co.com/Rk6ZZrJd/photo-2026-07-27-08-09-28.jpg')
        }
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height)

        try {
            const avatar = await loadImage(this.avatar)
            ctx.save()
            ctx.beginPath()
            ctx.arc(150, 200, 100, 0, Math.PI * 2, true)
            ctx.closePath()
            ctx.clip()
            ctx.drawImage(avatar, 50, 100, 200, 200)
            ctx.restore()
        } catch (_) {}

        ctx.fillStyle = `#${this.color}`
        ctx.font = 'bold 21px Vividly, sans-serif'
        ctx.fillText(String(this.groupName || '').toLowerCase().slice(0, 28), this.groupNamePosition.x, this.groupNamePosition.y)

        ctx.fillStyle = '#371009'
        ctx.font = 'bold 21px Vividly, sans-serif'
        ctx.fillText(String(this.name || '').toLowerCase().slice(0, 22), this.namePosition.x, this.namePosition.y)

        ctx.fillStyle = '#371009'
        ctx.font = '23px Vividly, sans-serif'
        ctx.fillText(String(this.message || '').toLowerCase().slice(0, 45), this.messagePosition.x, this.messagePosition.y)

        return canvas.toBuffer()
    }
}

// Safe in-memory store builder (kompatibel dengan semua versi Baileys)
const makeInMemoryStore = typeof baileys.makeInMemoryStore === 'function' ? baileys.makeInMemoryStore : (opts) => {
    const chats = {}
    const messages = {}
    const contacts = {}
    const groupMetadata = {}

    return {
        chats,
        messages,
        contacts,
        groupMetadata,
        bind: (ev) => {
            ev.on('contacts.set', ({ contacts: newContacts }) => {
                for (const contact of newContacts || []) {
                    contacts[contact.id] = Object.assign(contacts[contact.id] || {}, contact)
                }
            })
            ev.on('contacts.upsert', (newContacts) => {
                for (const contact of newContacts || []) {
                    contacts[contact.id] = Object.assign(contacts[contact.id] || {}, contact)
                }
            })
            ev.on('messages.upsert', ({ messages: newMessages }) => {
                for (const msg of newMessages || []) {
                    const jid = msg.key?.remoteJid
                    if (jid) {
                        if (!messages[jid]) messages[jid] = []
                        messages[jid].push(msg)
                    }
                }
            })
        },
        loadMessage: async (jid, id) => {
            const list = messages[jid] || []
            return list.find(m => m.key?.id === id) || null
        },
        writeToFile: () => {},
        readFromFile: () => {}
    }
}

const store = makeInMemoryStore({ logger: pino().child({ level: 'silent', stream: 'store' }) })

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (text) => new Promise((resolve) => rl.question(text, resolve))

let autoGetLayananInterval = null
let autoCheckSewaInterval = null

// Scheduler Auto GetLayanan Digiflazz (Setiap 6 Jam ke Owner)
function initAutoGetLayanan(sock) {
    if (autoGetLayananInterval) clearInterval(autoGetLayananInterval)

    const syncDigi = async () => {
        try {
            if (!global.username || !global.apiKey) return
            const cmd = "prepaid"
            const signature = crypto.createHash("md5").update(global.username + global.apiKey + "pricelist").digest("hex")

            const res = await axios.post("https://api.digiflazz.com/v1/price-list", {
                cmd: cmd,
                username: global.username,
                sign: signature
            }, { timeout: 35000 })

            if (res.data && Array.isArray(res.data.data)) {
                fs.writeFileSync('./db/datadigi.json', JSON.stringify(res.data.data, null, 2))
                const timeNow = moment().tz('Asia/Jakarta').format('HH:mm:ss')
                const dateNow = moment().tz('Asia/Jakarta').locale('id').format('dddd, DD MMMM YYYY')

                const reportMsg = 
`ㅤ. 🍃˚  ❝ AUTO GET LAYANAN SUKSES « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Total Produk* : ${res.data.data.length.toLocaleString('id-ID')} item
ㅤ𖹠‌ *Waktu Sync*   : ${timeNow} WIB | ${dateNow}
ㅤ𖹠‌ *Status File*   : Tersimpan di db/datadigi.json
ㅤㅤ────────────────────
ㅤ⸙꯭. *Katalog harga server pusat berhasil disinkronkan otomatis harian!* 🚀`

                const ownerJid = `${global.nomerOwner.replace(/[^0-9]/g, '')}@s.whatsapp.net`
                await sock.sendMessage(ownerJid, { text: reportMsg })
                console.log(chalk.green(`[AUTO-SYNC] Berhasil update data Digiflazz & mengirim laporan ke Owner.`))
            } else {
                const errMsg = res.data?.data?.message || res.data?.message || "Format data tidak valid dari Digiflazz"
                console.log(chalk.yellow(`[AUTO-SYNC INFO] Digiflazz pending:`), errMsg)
            }
        } catch (err) {
            const errMsg = err.response?.data?.data?.message || err.response?.data?.message || err.message
            console.log(chalk.yellow(`[AUTO-SYNC INFO] Digiflazz pending:`), errMsg)
        }
    }

    autoGetLayananInterval = setInterval(syncDigi, 6 * 60 * 60 * 1000) // 6 Jam
}

// Scheduler Auto Cek Sewa Grup (Cek Setiap 30 Menit)
function initAutoCheckSewa(sock) {
    if (autoCheckSewaInterval) clearInterval(autoCheckSewaInterval)

    const checkSewa = async () => {
        try {
            const sewaPath = './db/sewa.json'
            if (!fs.existsSync(sewaPath)) return
            let sewaList = JSON.parse(fs.readFileSync(sewaPath, 'utf8') || '[]')
            if (!Array.isArray(sewaList) || sewaList.length === 0) return

            const now = Date.now()
            let changed = false
            let remaining = []

            for (const item of sewaList) {
                if (item.expiredAt && now >= item.expiredAt) {
                    changed = true
                    try {
                        const leaveMsg = 
`ㅤ. 🍃˚  ❝ MASA SEWA TELAH HABIS « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Grup*     : ${item.name || item.id}
ㅤ𖹠‌ *Durasi*   : ${item.duration || '-'} Hari
ㅤ𖹠‌ *Status*   : Kadaluarsa ❌
ㅤㅤ────────────────────
ㅤ⚠️ _Masa sewa bot di grup ini telah berakhir. Bot akan otomatis keluar. Terima kasih telah menyewa bot ${global.namaStore}!_
ㅤ📌 _Untuk memperpanjang sewa, silakan hubungi Owner: wa.me/${global.nomerOwner}_ 𖹭`

                        await sock.sendMessage(item.id, { text: leaveMsg })
                        await new Promise(r => setTimeout(r, 4000))
                        await sock.groupLeave(item.id)
                        console.log(chalk.yellow(`[SEWA HABIS] Bot otomatis keluar dari grup: ${item.name || item.id}`))
                    } catch (e) {
                        console.error(`[SEWA LEAVE ERROR] ${item.id}:`, e.message)
                    }
                } else {
                    remaining.push(item)
                }
            }

            if (changed) {
                fs.writeFileSync(sewaPath, JSON.stringify(remaining, null, 2))
            }
        } catch (e) {
            console.error('[AUTO CHECK SEWA ERROR]', e.message)
        }
    }

    // Jalankan sekali saat bot baru connect, lalu jalankan interval setiap 30 menit
    setTimeout(checkSewa, 10000)
    autoCheckSewaInterval = setInterval(checkSewa, 30 * 60 * 1000)
}

// Global client reference untuk Webhook
let clientInstance = null

// Helper Update User Local Saldo
async function addLocalUserSaldo(nomorUser, nominal) {
    let localDepo = fs.existsSync("./db/depo.json") ? JSON.parse(fs.readFileSync("./db/depo.json")) : []
    let idx = localDepo.findIndex(x => x.id === nomorUser || x.nomor === nomorUser)
    let saldoBaru = nominal
    if (idx !== -1) {
        saldoBaru = (localDepo[idx].saldo || 0) + nominal
        localDepo[idx].saldo = saldoBaru
    } else {
        localDepo.push({ id: nomorUser, nomor: nomorUser, role: "BRONZE", saldo: saldoBaru })
    }
    fs.writeFileSync("./db/depo.json", JSON.stringify(localDepo, null, 2))
    return saldoBaru
}

// Helper Canvas Invoice Generator untuk Webhook
function wrapInvoiceText(text, maxLineLength) {
    const lines = [];
    while (text.length > maxLineLength) {
        let spaceIndex = text.lastIndexOf(" ", maxLineLength);
        if (spaceIndex === -1) spaceIndex = maxLineLength;
        lines.push(text.substring(0, spaceIndex));
        text = text.substring(spaceIndex).trim();
    }
    lines.push(text);
    return lines;
}

async function generateInvoiceWithBackground(data, backgroundPath) {
    if (!createCanvas) return null;
    try {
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
        const snLines = wrapInvoiceText(data.sn || "-", 50);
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
    } catch (e) {
        console.error('[INVOICE GEN ERROR]', e.message);
        return null;
    }
}

// Webhook Payload Processor
async function processWebhookPayload(body) {
    const { amount, order_id, status, payment_method } = body
    console.log(chalk.cyan(`[WEBHOOK MASUK] ID: ${order_id} | Status: ${status} | Nominal: Rp ${Number(amount).toLocaleString('id-ID')}`))

    if (status === 'completed' || status === 'SUCCESS') {
        const botClient = clientInstance
        if (!botClient) return

        // 1. JALUR TRANSAKSI DIRECT (SS- ATAU TPO-)
        if (order_id && (order_id.startsWith('SS-') || order_id.startsWith('TPO-'))) {
            let trx = null
            // Cari dari pending in-memory (utamakan cek order_id langsung)
            if (global.pendingQRISTransactions && global.pendingQRISTransactions.has(order_id)) {
                trx = global.pendingQRISTransactions.get(order_id)
                global.pendingQRISTransactions.delete(order_id)
            } else {
                for (const [key, pending] of (global.pendingQRISTransactions || new Map()).entries()) {
                    if (pending.ref_id === order_id || Math.abs(pending.adjustedPrice - amount) <= 100) {
                        trx = pending
                        global.pendingQRISTransactions.delete(key)
                        break
                    }
                }
            }

            let nomorUser = trx?.sender?.split('@')[0]
            let buyer_sku_code = trx?.buyer_sku_code
            let customer_no = trx?.customer_no
            let chatId = trx?.chatId || (nomorUser ? `${nomorUser}@s.whatsapp.net` : null)
            let productName = trx?.product_name || buyer_sku_code

            if (!buyer_sku_code && order_id.includes('-')) {
                const parts = order_id.split('-')
                if (parts.length >= 4) {
                    nomorUser = parts[1]
                    buyer_sku_code = parts[2]
                    customer_no = parts[3]
                    chatId = `${nomorUser}@s.whatsapp.net`
                }
            }

            if (!buyer_sku_code || !customer_no) {
                console.error(`[WEBHOOK ERROR] Data transaksi tidak lengkap untuk ID ${order_id}`)
                return
            }

            // Hapus pesan QRIS sebelumnya jika ada
            if (trx?.qrMessageKey && chatId) {
                try { await botClient.sendMessage(chatId, { delete: trx.qrMessageKey }) } catch (_) {}
            }

            if (chatId) {
                await botClient.sendMessage(chatId, {
                    text: `⚡ *PEMBAYARAN QRIS TERKONFIRMASI*\n\nPembayaran sebesar *Rp ${parseInt(amount).toLocaleString('id-ID')}* telah diterima.\nPesanan \`${productName}\` ke \`${customer_no}\` sedang diproses otomatis ke server provider... 🚀`
                })
            }

            // Tembak ke Digiflazz
            const sign = crypto.createHash("md5").update(global.username + global.apiKey + order_id).digest("hex")
            try {
                const digiRes = await axios.post("https://api.digiflazz.com/v1/transaction", {
                    username: global.username,
                    buyer_sku_code: buyer_sku_code,
                    customer_no: customer_no,
                    ref_id: order_id,
                    sign: sign
                }, { timeout: 35000 })

                const dt = digiRes.data?.data
                const statusDigi = dt?.status || "Pending"
                const sn = dt?.sn || "-"

                // Catat ke db/trx.json
                let transactions = fs.existsSync("./db/trx.json") ? JSON.parse(fs.readFileSync("./db/trx.json", "utf8")) : []
                transactions.unshift({
                    nomor: nomorUser,
                    status: statusDigi === "Gagal" ? "Gagal" : "Sukses",
                    invoice: order_id,
                    item: productName,
                    rc: dt?.rc || "00",
                    tujuan: customer_no,
                    harga: amount,
                    sn: sn,
                    waktu: `${moment().tz('Asia/Jakarta').format('HH:mm:ss')} | ${moment().tz('Asia/Jakarta').locale('id').format('dddd, DD MMMM YYYY')}`
                })
                fs.writeFileSync("./db/trx.json", JSON.stringify(transactions, null, 2))

                if (chatId) {
                    if (statusDigi === "Gagal") {
                        const failMsg = 
`ㅤ. 🍃˚  ❝ TRANSAKSI GAGAL « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Produk*    : ${productName}
ㅤ𖹠‌ *Invoice*   : ${order_id}
ㅤ𖹠‌ *Tujuan*    : ${customer_no}
ㅤ𖹠‌ *Alasan*    : ${dt?.message || 'Gangguan dari provider'}
ㅤㅤ────────────────────
ㅤ⚠️ _Pembayaran QRIS Anda telah diterima, namun server provider sedang gangguan. Silakan hubungi Owner untuk proses manual/refund._ 𖹭`;

                        await botClient.sendMessage(chatId, { text: failMsg })
                    } else {
                        const invoiceData = {
                            invoice: order_id,
                            product: productName,
                            tujuan: customer_no,
                            nickname: trx?.nickname || 'Valid',
                            harga: amount,
                            waktu: `${moment().tz('Asia/Jakarta').locale('id').format('dddd, DD MMMM YYYY')}`,
                            sn: sn || "Sedang diproses oleh provider"
                        };

                        const backgroundPath = path.join(__dirname, "assets", "BG.png");
                        const invoicePath = await generateInvoiceWithBackground(invoiceData, backgroundPath);

                        const successMsg = 
`ㅤ. 🍃˚  ❝ TRANSAKSI SUKSES « 🍒
ㅤㅤ────────────────────
ㅤ𖹠‌ *Invoice*   : \`${order_id}\`
ㅤ𖹠‌ *Produk*    : ${productName}
ㅤ𖹠‌ *Tujuan*    : \`${customer_no}\`
ㅤ𖹠‌ *Nickname*  : ${trx?.nickname || 'Valid'}
ㅤ𖹠‌ *Harga*     : Rp ${parseInt(amount).toLocaleString('id-ID')}
ㅤ𖹠‌ *SN / Token*: \`${sn || '-'}\`
ㅤ𖹠‌ *Waktu*     : ${moment().tz('Asia/Jakarta').format('HH:mm:ss')} WIB | ${moment().tz('Asia/Jakarta').locale('id').format('dddd, DD MMMM YYYY')}
ㅤㅤ────────────────────
ㅤ⸙꯭. *Terima kasih telah berbelanja di ${global.namaStore}!* 𖹭`;

                        if (invoicePath && fs.existsSync(invoicePath)) {
                            await botClient.sendMessage(chatId, {
                                image: fs.readFileSync(invoicePath),
                                caption: successMsg
                            });
                            try { fs.unlinkSync(invoicePath); } catch (e) {}
                        } else {
                            await botClient.sendMessage(chatId, { text: successMsg });
                        }
                    }
                }
            } catch (errDigi) {
                console.error(`[WEBHOOK DIGIFLAZZ ERROR]`, errDigi.response?.data || errDigi.message)
            }
        }

        // 2. JALUR DEPOSIT SALDO (DEP-)
        if (order_id && order_id.startsWith('DEP-')) {
            const splitDepo = order_id.split('-')
            const nomorUser = splitDepo[1]
            const nominalMasuk = parseInt(amount)

            if (nomorUser) {
                const cleanUserNo = nomorUser.replace(/[^0-9]/g, '')
                const saldoBaru = await addLocalUserSaldo(cleanUserNo, nominalMasuk)
                const userJid = `${cleanUserNo}@s.whatsapp.net`
                if (botClient) {
                    try {
                        await botClient.sendMessage(userJid, {
                            text: `✅ *DEPOSIT OTOMATIS BERHASIL!*\n\nSaldo sebesar *Rp ${nominalMasuk.toLocaleString('id-ID')}* telah ditambahkan ke akun kamu.\n💵 *Total Saldo Sekarang:* Rp ${saldoBaru.toLocaleString('id-ID')}\n\n_Ketik *.saldo* untuk cek akun kamu._ ✨`
                        })
                    } catch (e) {
                        console.error(`[DEPOSIT NOTIF ERROR] Gagal kirim pesan ke ${userJid}:`, e.message)
                    }
                }
            }
        }
    }
}

// Inisialisasi Server Webhook
function startWebhookServer() {
    const port = process.env.PORT || 3000
    try {
        const express = require('express')
        const app = express()
        app.use(express.json())
        app.use(express.urlencoded({ extended: true }))

        app.all('/', (req, res) => res.send(`🤖 Bot ${global.namaStore} Webhook Server is Online!`))
        app.post('/webhook-midtrans', async (req, res) => {
            res.json({ success: true })
            try {
                const body = req.body || {}

                // Verifikasi Signature Key dari Midtrans (anti-spoofing)
                const signatureKey = body.signature_key
                const isValidSignature = midtrans.verifyWebhookSignature(
                    body.order_id,
                    body.status_code,
                    body.gross_amount,
                    signatureKey
                )
                if (!isValidSignature) {
                    console.error(chalk.red(`[MIDTRANS WEBHOOK] ⚠️ Signature TIDAK VALID! Request ditolak. Order: ${body.order_id}`))
                    return
                }

                const status = body.transaction_status
                const isSuccess = status === 'settlement' || status === 'capture'
                if (isSuccess) {
                    await processWebhookPayload({
                        amount: parseFloat(body.gross_amount || 0),
                        order_id: body.order_id,
                        status: 'SUCCESS',
                        payment_method: body.payment_type || 'qris'
                    })
                }
            } catch (e) {
                console.error("[MIDTRANS WEBHOOK ERROR]", e)
            }
        })

        app.post('/webhook-pakasir', async (req, res) => {
            res.json({ success: true })
            try {
                const body = req.body || {}
                const status = (body.status || '').toLowerCase()
                const isSuccess = status === 'completed' || status === 'success'
                if (isSuccess && body.order_id) {
                    await processWebhookPayload({
                        amount: parseFloat(body.amount || 0),
                        order_id: body.order_id,
                        status: 'SUCCESS',
                        payment_method: 'qris'
                    })
                }
            } catch (e) {
                console.error("[PAKASIR WEBHOOK ERROR]", e)
            }
        })

        app.post('/webhook-ipaymu', async (req, res) => {
            res.json({ success: true })
            try {
                const body = req.body || {}
                const status = (body.status || '').toLowerCase()
                const order_id = body.reference_id || body.order_id || body.sid
                const isSuccess = status === 'berhasil' || status === 'settlement' || status === 'success'
                if (isSuccess && order_id) {
                    await processWebhookPayload({
                        amount: parseFloat(body.total || body.amount || 0),
                        order_id: order_id,
                        status: 'SUCCESS',
                        payment_method: 'qris'
                    })
                }
            } catch (e) {
                console.error("[IPAYMU WEBHOOK ERROR]", e)
            }
        })

        app.listen(port, () => {
            console.log(chalk.bold.cyan(`🌐 [WEBHOOK SERVER] Midtrans aktif di port ${port}`))
        })
    } catch (e) {
        // Fallback HTTP Server
        const http = require('http')
        const server = http.createServer(async (req, res) => {
            if (req.url === '/webhook-midtrans' && req.method === 'POST') {
                let bodyStr = ''
                req.on('data', chunk => bodyStr += chunk)
                req.on('end', async () => {
                    res.writeHead(200, { 'Content-Type': 'application/json' })
                    res.end(JSON.stringify({ success: true }))
                    try {
                        const parsed = JSON.parse(bodyStr)
                        if (req.url === '/webhook-midtrans') {
                            // Verifikasi Signature Key dari Midtrans (anti-spoofing)
                            const isValidSignature = midtrans.verifyWebhookSignature(
                                parsed.order_id,
                                parsed.status_code,
                                parsed.gross_amount,
                                parsed.signature_key
                            )
                            if (!isValidSignature) {
                                console.error(chalk.red(`[MIDTRANS HTTP WEBHOOK] ⚠️ Signature TIDAK VALID! Request ditolak. Order: ${parsed.order_id}`))
                                return
                            }

                            const isSuccess = parsed.transaction_status === 'settlement' || parsed.transaction_status === 'capture'
                            if (isSuccess) {
                                await processWebhookPayload({
                                    amount: parseFloat(parsed.gross_amount || 0),
                                    order_id: parsed.order_id,
                                    status: 'SUCCESS',
                                    payment_method: parsed.payment_type || 'qris'
                                })
                            }
                        } else {
                            await processWebhookPayload(parsed)
                        }
                    } catch (_) {}
                })
            } else {
                res.writeHead(200, { 'Content-Type': 'text/plain' })
                res.end(`🤖 Bot ${global.namaStore} Webhook Server is Online!`)
            }
        })
        server.listen(port, () => {
            console.log(chalk.bold.cyan(`🌐 [WEBHOOK HTTP] Server aktif di port ${port}`))
        })
    }
}

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState(`./${global.sessionName}`)
    const { version, isLatest } = await fetchLatestBaileysVersion()

    console.log(chalk.bold.green(`\n🌱 [${global.namaStore}] Memulai Bot WhatsApp...`))
    console.log(chalk.cyan(`Baileys Version: ${version.join('.')} (Latest: ${isLatest})`))

    const isPairing = global.usePairingCode !== false

    const authKeys = makeCacheableSignalKeyStore ? makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) : state.keys
    const browserTuple = Browsers ? Browsers.ubuntu('Chrome') : ['Ubuntu', 'Chrome', '20.0.04']

    const alpha = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: !isPairing,
        auth: {
            creds: state.creds,
            keys: authKeys
        },
        browser: browserTuple,
        syncFullHistory: false,
        markOnlineOnConnect: true
    })

    clientInstance = alpha

    // Fitur Auto Pairing Code (8 Digit)
    if (isPairing && !alpha.authState.creds.registered) {
        let phoneNumber = global.nomerBot ? global.nomerBot.replace(/[^0-9]/g, '') : ''

        if (!phoneNumber) {
            phoneNumber = await question(chalk.bgBlack(chalk.greenBright(`\nSilakan masukkan nomor WhatsApp bot Anda (contoh: 6285169929502) :\n> `)))
            phoneNumber = phoneNumber.replace(/[^0-9]/g, '')
        }

        setTimeout(async () => {
            try {
                let code = await alpha.requestPairingCode(phoneNumber)
                code = code?.match(/.{1,4}/g)?.join("-") || code
                console.log(chalk.bold.green(`\n========================================`))
                console.log(chalk.bold.white(`  🔑 KODE PAIRING WHATSAPP KAMU : `))
                console.log(chalk.bold.yellowBright(`          ${code}          `))
                console.log(chalk.bold.white(`  Nomor Bot : +${phoneNumber}`))
                console.log(chalk.bold.cyan(`  Cara Tautkan di WhatsApp:`))
                console.log(chalk.bold.cyan(`  1. Buka WhatsApp di HP Anda`))
                console.log(chalk.bold.cyan(`  2. Klik Opsi / Titik Tiga > Perangkat Tertaut`))
                console.log(chalk.bold.cyan(`  3. Pilih "Tautkan dengan nomor telepon saja"`))
                console.log(chalk.bold.cyan(`  4. Masukkan kode 8 digit di atas: ${code}`))
                console.log(chalk.bold.green(`========================================\n`))
            } catch (err) {
                console.error(chalk.red(`[PAIRING ERROR] Gagal meminta kode pairing:`), err.message)
            }
        }, 3000)
    }

    store.bind(alpha.ev)

    // Creds Update
    alpha.ev.on('creds.update', saveCreds)

    // Connection Update
    alpha.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update
        if (connection === 'close') {
            let reason = new Boom(lastDisconnect?.error)?.output.statusCode
            if (reason === DisconnectReason.badSession) {
                console.log(chalk.red(`Bad Session File, Please Delete Session and Scan Again`))
                process.exit()
            } else if (reason === DisconnectReason.connectionClosed) {
                console.log(chalk.yellow(`Connection closed, reconnecting in 3s...`))
                setTimeout(startBot, 3000)
            } else if (reason === DisconnectReason.connectionLost) {
                console.log(chalk.yellow(`Connection Lost from Server, reconnecting in 3s...`))
                setTimeout(startBot, 3000)
            } else if (reason === DisconnectReason.connectionReplaced) {
                console.log(chalk.red(`Connection Replaced, Another New Session Opened, Please Close Current Session First`))
                process.exit()
            } else if (reason === DisconnectReason.loggedOut) {
                console.log(chalk.red(`Device Logged Out, Please Scan Again And Run.`))
                process.exit()
            } else if (reason === DisconnectReason.restartRequired) {
                console.log(chalk.yellow(`Restart Required, Restarting in 2s...`))
                setTimeout(startBot, 2000)
            } else if (reason === DisconnectReason.timedOut) {
                console.log(chalk.yellow(`Connection TimedOut, Reconnecting in 3s...`))
                setTimeout(startBot, 3000)
            } else {
                console.log(chalk.yellow(`DisconnectReason: ${reason || 'Unknown'} (${connection}), Reconnecting in 3s...`))
                setTimeout(startBot, 3000)
            }
        } else if (connection === 'open') {
            console.log(chalk.bold.green(`\n========================================`))
            console.log(chalk.bold.cyan(`  🎉 BOT BERHASIL TERHUBUNG KE WHATSAPP! `))
            console.log(chalk.bold.white(`  Store Name : ${global.namaStore}`))
            console.log(chalk.bold.white(`  Bot Name   : ${global.botName}`))
            console.log(chalk.bold.white(`  Owner      : ${global.nomerOwner}`))
            console.log(chalk.bold.green(`========================================\n`))

            // Jalankan Auto GetLayanan ke Owner
            initAutoGetLayanan(alpha)

            // Jalankan Auto Check Sewa Grup
            initAutoCheckSewa(alpha)
        }
    })

    // Decode JID helper
    alpha.decodeJid = (jid) => {
        if (!jid) return jid
        if (/:\d+@/gi.test(jid)) {
            let decode = jidDecode(jid) || {}
            return decode.user && decode.server && decode.user + '@' + decode.server || jid
        } else return jid
    }

    // Get Name helper
    alpha.getName = (jid, withoutContact = false) => {
        id = alpha.decodeJid(jid)
        withoutContact = alpha.withoutContact || withoutContact
        let v
        if (id.endsWith("@g.us")) return new Promise(async (resolve) => {
            v = store.contacts[id] || {}
            if (!(v.name || v.subject)) v = alpha.groupMetadata(id) || {}
            resolve(v.name || v.subject || (id.split('@')[0]))
        })
        else v = id === '0@s.whatsapp.net' ? {
            id,
            name: 'WhatsApp'
        } : id === alpha.decodeJid(alpha.user.id) ?
            alpha.user :
            (store.contacts[id] || {})
        return (withoutContact ? '' : v.name) || v.subject || v.verifiedName || (id.split('@')[0])
    }

    // Send Text helper
    alpha.sendText = (jid, text, quoted = '', options) => alpha.sendMessage(jid, { text: text, ...options }, { quoted })

    // Messages Upsert Handler
    alpha.ev.on('messages.upsert', async (chatUpdate) => {
        try {
            if (!chatUpdate.messages) return
            let mek = chatUpdate.messages[0]
            if (!mek.message) return
            mek.message = (Object.keys(mek.message)[0] === 'ephemeralMessage') ? mek.message.ephemeralMessage.message : mek.message
            if (mek.key && mek.key.remoteJid === 'status@broadcast') return
            let m = smsg(alpha, mek, store)
            require('./neko')(alpha, m, chatUpdate, store)
        } catch (err) {
            console.error('Error in messages.upsert:', err)
        }
    })

    // Group Participants Update (Welcome & Goodbye Cards)
    alpha.ev.on('group-participants.update', async (anu) => {
        try {
            const _welcome = fs.existsSync('./db/welcome.json') ? JSON.parse(fs.readFileSync('./db/welcome.json')) : []
            const _left = fs.existsSync('./db/left.json') ? JSON.parse(fs.readFileSync('./db/left.json')) : []
            const _setWelcome = fs.existsSync('./db/set_welcome.json') ? JSON.parse(fs.readFileSync('./db/set_welcome.json')) : []
            const _setLeft = fs.existsSync('./db/set_left.json') ? JSON.parse(fs.readFileSync('./db/set_left.json')) : []

            const isWelcomeOn = _welcome.includes(anu.id) || (typeof global.welcomeEnabled !== 'undefined' && global.welcomeEnabled)
            const isGoodbyeOn = _left.includes(anu.id) || (typeof global.goodbyeEnabled !== 'undefined' && global.goodbyeEnabled)

            if ((anu.action === 'add' && !isWelcomeOn) || (anu.action === 'remove' && !isGoodbyeOn)) {
                return
            }

            const metadata = await alpha.groupMetadata(anu.id)
            const participants = anu.participants || []

            for (const num of participants) {
                let ppuser
                try {
                    ppuser = await alpha.profilePictureUrl(num, 'image')
                } catch {
                    ppuser = 'https://i.ibb.co.com/Gv9gfXqh/photo-2026-07-08-12-19-25.jpg'
                }

                const customWel = _setWelcome.find(x => x.id === anu.id)?.text
                const customLeft = _setLeft.find(x => x.id === anu.id)?.text

                if (anu.action === 'add' && isWelcomeOn) {
                    const welCaption = customWel 
                        ? customWel.replace(/@user/g, `@${String(num).split("@")[0]}`).replace(/@group/g, metadata.subject).replace(/@desc/g, metadata.desc || '-')
                        : `✦ ﹒ **WELCOME TO ${metadata.subject.toUpperCase()}** ✨\n  panduan member baru\n\n┌ ✦ ﹒ **\`quick guide :\`**\n┊ \n┊ ✦ **Tag** 𓂂 @user\n┊ ✦ **Status** 𓂂 \`Active\`\n┊\n├ ✦ ﹒ **\`fitur bantuan :\`**\n┊ 𓂂 Ketik \`.list\` — list layanan manual\n┊ 𓂂 Ketik \`.produk\` — list katalog produk auto\n┊ 𓂂 Ketik \`.daftar\` — pendaftaran member baru\n┊ 𓂂 Ketik \`.owner\` — hubungi admin / bantuan\n┊\n└ 🗂 *baca rules grup di deskripsi sebelum melakukan transaksi ya!*`.replace(/@user/g, `@${String(num).split("@")[0]}`)

                    try {
                        const bgImgPath = fs.existsSync('./assets/BG.png') ? './assets/BG.png' : 'https://i.ibb.co.com/Rk6ZZrJd/photo-2026-07-27-08-09-28.jpg'
                        const card = new WelcomeCard()
                            .setName(`${String(num).split("@")[0]}`)
                            .setAvatar(ppuser)
                            .setMessage(`KAMU ADALAH MEMBER KE #${metadata.participants.length}`)
                            .setBackground(bgImgPath)
                            .setColor("371009")
                            .setGroupName(metadata.subject)
                            .setNamePosition(264, 189)
                            .setMessagePosition(264, 228)
                            .setGroupNamePosition(229, 127)

                        const output = await card.build()
                        await alpha.sendMessage(anu.id, { image: output, mentions: [num], caption: welCaption })
                    } catch (errCard) {
                        await alpha.sendMessage(anu.id, { text: welCaption, mentions: [num] })
                    }
                } else if (anu.action === 'remove' && isGoodbyeOn) {
                    const leftCaption = customLeft
                        ? customLeft.replace(/@user/g, `@${String(num).split("@")[0]}`).replace(/@group/g, metadata.subject)
                        : `✦ ﹒ **GOODBYE FROM ${metadata.subject.toUpperCase()}** ✨\n  pemberitahuan member keluar\n\n┌ ✦ ﹒ **\`leave info :\`**\n┊ \n┊ ✦ **User** 𓂂 @user\n┊ ✦ **Status** 𓂂 \`Ex-Member\`\n┊\n└ 🗂 *terima kasih pernah menjadi bagian dari toko kami!*`.replace(/@user/g, `@${String(num).split("@")[0]}`)

                    try {
                        const bgImgPath = fs.existsSync('./assets/BG.png') ? './assets/BG.png' : 'https://i.ibb.co.com/Rk6ZZrJd/photo-2026-07-27-08-09-28.jpg'
                        const card = new WelcomeCard()
                            .setName(`${String(num).split("@")[0]}`)
                            .setAvatar(ppuser)
                            .setMessage(`Ditinggal Lagi :(`)
                            .setBackground(bgImgPath)
                            .setColor("371009")
                            .setGroupName(metadata.subject)
                            .setNamePosition(264, 189)
                            .setMessagePosition(264, 228)
                            .setGroupNamePosition(229, 127)

                        const output = await card.build()
                        await alpha.sendMessage(anu.id, { image: output, mentions: [num], caption: leftCaption })
                    } catch (errCard) {
                        await alpha.sendMessage(anu.id, { text: leftCaption, mentions: [num] })
                    }
                }
            }
        } catch (err) {}
    })

    return alpha
}

// Jalankan Webhook Server & WhatsApp Bot
startWebhookServer()
startBot().catch(console.error)
