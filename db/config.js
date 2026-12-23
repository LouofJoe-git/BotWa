const fs = require('fs')
const chalk = require('chalk')

// OWNER & BOT INFO
global.owner = ['6287883250738', '278795437240552', '087883250738']
global.nomerOwner = '6287883250738'
global.ownerName = 'Lou'

global.usePairingCode = true // Set true untuk Auto Pairing Code (8 Digit), false untuk Scan QR
global.nomerBot = '6285169929502' // Nomor bot WhatsApp untuk pairing
global.botName = 'Assisten Lou - Stereo Store'
global.sessionName = 'session' 

global.namaStore = 'Stereo Store'
namaStore = global.namaStore

// TELEGRAM BOT CONFIG
global.teleToken = process.env.TELEGRAM_BOT_TOKEN || 'MASUKKAN_TOKEN_BOTFATHER_DISINI' // Token dari @BotFather
global.teleOwnerId = ['MASUKKAN_ID_TELEGRAM_OWNER'] // ID Telegram Owner (Dapatkan dari @userinfobot)

// SETTING PAYMENT GATEWAY (PAKASIR, IPAYMU, & MIDTRANS)
global.paymentGateway = "pakasir" // Pilihan: "pakasir", "ipaymu", atau "midtrans"

// PAKASIR CONFIG (https://app.pakasir.com)
global.pakasirSlug = "stereo-store" // Project Slug Pakasir
global.pakasirApiKey = "Oh5R6bF3IMG8MQjYpIKMW8mjJa09frdY" // API Key Pakasir

// IPAYMU CONFIG (https://my.ipaymu.com)
global.ipaymuVa = "" // Nomor Virtual Account / Akun iPaymu kamu (misal: 0000001234567890)
global.ipaymuApiKey = "" // API Key iPaymu kamu
global.ipaymuIsProduction = true // true untuk Live / Production, false untuk Sandbox

// MIDTRANS CONFIG (https://dashboard.midtrans.com)
global.midtransMerchantId = "M491920204"
global.midtransClientKey = "Mid-client-V6mUGxRPLp96zV41"
global.midtransServerKey = "Mid-server-yuzkwqv730vbrMz7LYXX635H"
global.midtransIsProduction = true

// APIGAMES STALKER CONFIG
global.apigamesMerchant = "M260611DVBZ3802IX"
global.apigamesSecret = "133114d9edfd84d30d26136502ecea848327e9a6979cea50d2b01ce8537962a1"

// VIPAYMENT / VIP-RESELLER REGION CHECK CONFIG
global.vipApiId = "284110a35780319092c27bd75f9d35c9"
global.vipApiKey = "7iGtowgmrgg99n8qeHoVU5sCGfOw5QyLFDj2k8iuSZ6GFJWWbl2QHb9SaPkKFDBM"

// DIGIFLAZZ CONFIG
global.username = 'hecamio3NVrg' // USERNAME DIGIFLAZZ
global.apiKey = 'fd56e2fc-53ad-572a-80bb-09cba9c4c0cf' // APIKEY PRODUCTION DIGIFLAZZ
username = global.username
apiKey = global.apiKey

// MARGIN KEUNTUNGAN
global.marginDigi = 0       // 0% (Harga Normal Asli DigiFlazz / Tanpa Margin)
global.marginBronze = 0.017 // 1.7%
global.marginSilver = 0.013 // 1.3%
global.marginGold = 0.01   // 1.0%
global.marginOwner = 0.0175 // 1.75%
global.marginPromo = 0.005 // 0.5% (Margin Khusus Produk Promo / Flash Sale)
marginDigi = global.marginDigi
marginBronze = global.marginBronze
marginSilver = global.marginSilver
marginGold = global.marginGold
marginOwner = global.marginOwner
marginPromo = global.marginPromo

// PAYMENT DISPLAY
global.paymentKamu = `ㅤ𝖼⃘𐑋ㅤ ⡶⣛⣙⣛⢶⣄  𝗍𝗂𝗇ყ  𝗌͟𝗎͟𝗇͟𝗌͟𝗁͟𝗂͟𝗇͟𝖾  ° 🐣.
ㅤㅤ ㅤ⢓⣋⣠⣽⣧⣽⡆ ╰╯  ¿   ꒰‌  お葉  ‌꒱   ?
ㅤ⡏⠻⠶⠾⠉⢳⡄ ㅤ ⢳  ⑅   𝟤/𝟨  ⸼   *𝗉𝖺𝗒𝗆𝖾𝗇𝗍*
 ⢄⡿⣀ ⢀ ⣀ ⠁ ⣠⠄ ⣼ㅤ•  ─────────  •
 ⠛⣿⢬⣅⣨⡭⣤⠞⢿⣴⠇ ˙ ׅ ⃘🌿  𝗌͟𝗍͟𝖾͟𝗋͟𝖾͟𝗈  𝗌𝗍𝗈𝗋𝖾  
ㅤ⠛⠋⠁⠿⠶⠋  𝗄𝖾𝖻𝗎𝗇ㅤ𝖻𝖾𝗋𝗆𝖺𝗂𝗇ㅤ!ㅤ𖹭 .

ㅤㅤ⸦⸧   *𝗊𝗋𝗂𝗌* ㅤ ⦂ㅤzetasspace
ㅤㅤ │ ׄ  𝗌𝖼𝖺𝗇  𝗂𝗇  𝗉𝗂𝖼𝗍   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ⸦⸧   *𝖽𝖺𝗇𝖺* ㅤ ⦂ㅤzahra z s
ㅤㅤ │ ׄ  0812 1646 3462   »  +  1𝟢𝟢𝗉

ㅤㅤ⸦⸧   *𝗀𝗈𝗉𝖺𝗒* ㅤ⦂ㅤzahra z s
ㅤㅤ │ ׄ  0812 1646 3462   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ⸦⸧   *spay* ㅤ⦂ㅤzahra z s
ㅤㅤ │ ׄ  0812 1646 3462   »   𝗇𝗈 𝖿𝖾𝖾

ㅤㅤ ׅ 🚌 𝅄 ׅㅤⲒ𝗂𝗍𝗍Ⲓ𝖾ㅤ╭ㅤ𝖼⃘𐑋ㅤ𝗇𝗈𝗍𝖾’𝗌   𝄒
ㅤㅤ ⓘ ˖  wajib sertakan bukti transfer / screenshot
ㅤㅤ ⓘ ˖  transfer sesuai nominal yang ditentukan
ㅤㅤ ⓘ ˖  salah nominal / admin fee ditanggung pembeli
ㅤㅤ ⓘ ˖  proses transaksi 1-5 menit setelah kirim bukti

ㅤㅤ⸙꯭.ㅤ *𝗌𝖾Ⲓ𝖺𝗆𝖺𝗍ㅤ𝖻𝖾𝗋𝖻𝖾Ⲓ𝖺𝗇𝗃𝖺ㅤ!𝟹*
ㅤ›ㅤ *𝖻𝖾𝗋𝗌𝖺𝗆𝖺ㅤ𝗍𝖺𝗆𝖺ㅤ𝖼𝖾𝗋𝗂𝖺* ㅤ° 🚌̷̵ ִ`
paymentKamu = global.paymentKamu

// ASSETS & LINKS
global.linkLOGO = fs.existsSync('./assets/BG.png') ? './assets/BG.png' : './assets/bg.jpg'
global.linkQRIS = 'https://i.ibb.co/d0xfG6WK/undefined.jpg'
global.linkGC = 'https://chat.whatsapp.com/GnuaOSD5hR878MH8s8r9HS'
global.poster1 = 'https://i.ibb.co/wFY9Jxbr/undefined.jpg'
linkLOGO = global.linkLOGO
linkQRIS = global.linkQRIS
linkGC = global.linkGC
poster1 = global.poster1

// RESPON BOT
global.mess = {
  wait: "⏳ _Loading, mohon tunggu sebentar..._",
  owner: "⚠️ _Maaf bub, fitur ini khusus Owner!_",
  waitdata: "🔍 _Melihat data terkini..._",
  admin: "⚠️ _Fitur khusus Admin Group!_",
  group: "⚠️ _Fitur khusus di dalam Group!_",
  private: "⚠️ _Silahkan gunakan fitur ini di Private Chat!_",
  botAdmin: "⚠️ _Bot harus menjadi Admin terlebih dahulu!_",
  error: "❌ _Terjadi kesalahan pada sistem, coba lagi nanti!_"
}

let file = require.resolve(__filename)
fs.watchFile(file, () => {
  fs.unwatchFile(file)
  console.log(chalk.yellowBright(`Update File Terbaru ${__filename}`))
  delete require.cache[file]
  require(file)
})