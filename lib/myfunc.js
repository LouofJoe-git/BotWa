const { proto, delay, getContentType, jidDecode, downloadContentFromMessage } = require('baileys')
const chalk = require('chalk')
const fs = require('fs')
const Crypto = require('crypto')
const axios = require('axios')
const moment = require('moment-timezone')
const util = require('util')

const unixTimestampSeconds = (date = new Date()) => Math.floor(date.getTime() / 1000)

const generateMessageTag = (epoch) => {
    let tag = (0, unixTimestampSeconds)().toString()
    if (epoch) tag += '.--' + epoch
    return tag
}

const processTime = (timestamp, now) => {
    return moment.duration(now - moment(timestamp * 1000)).asSeconds()
}

const getBuffer = async (url, options) => {
    try {
        options ? options : {}
        const res = await axios({
            method: "get",
            url,
            headers: {
                'DNT': 1,
                'Upgrade-Insecure-Request': 1
            },
            ...options,
            responseType: 'arraybuffer'
        })
        return res.data
    } catch (err) {
        return err
    }
}

const fetchJson = async (url, options) => {
    try {
        options ? options : {}
        const res = await axios({
            method: 'GET',
            url: url,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.69 Safari/537.36'
            },
            ...options
        })
        return res.data
    } catch (err) {
        return err
    }
}

const connect = async (url, data, options = {}) => {
    try {
        const res = await axios({
            method: 'POST',
            url: url,
            data: data,
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'StereoStore/1.0',
                ...(options.headers || {})
            },
            timeout: options.timeout || 30000
        })
        return res.data
    } catch (err) {
        return err.response ? err.response.data : { status: false, message: err.message }
    }
}

const downloadMediaMessage = async (message) => {
    let msg = message.msg || message
    let mime = msg.mimetype || ''
    let messageType = message.mtype ? message.mtype.replace(/Message/gi, '') : (mime ? mime.split('/')[0] : 'image')
    if (messageType === 'conversation') messageType = 'image'
    const stream = await downloadContentFromMessage(msg, messageType)
    let buffer = Buffer.from([])
    for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk])
    }
    return buffer
}

const generateUniqueRefID = (prefix = "SS") => {
    const randomDigits = Math.floor(10000000 + Math.random() * 90000000).toString()
    return `${prefix}-${randomDigits}`
}

const runtime = function(seconds) {
    seconds = Number(seconds)
    var d = Math.floor(seconds / (3600 * 24))
    var h = Math.floor(seconds % (3600 * 24) / 3600)
    var m = Math.floor(seconds % 3600 / 60)
    var s = Math.floor(seconds % 60)
    var dDisplay = d > 0 ? d + " h, " : ""
    var hDisplay = h > 0 ? h + " j, " : ""
    var mDisplay = m > 0 ? m + " m, " : ""
    var sDisplay = s > 0 ? s + " d" : "0 d"
    return dDisplay + hDisplay + mDisplay + sDisplay
}

const clockString = (ms) => {
    let h = isNaN(ms) ? '--' : Math.floor(ms / 3600000)
    let m = isNaN(ms) ? '--' : Math.floor(ms / 60000) % 60
    let s = isNaN(ms) ? '--' : Math.floor(ms / 1000) % 60
    return [h, m, s].map(v => v.toString().padStart(2, 0)).join(':')
}

const sleep = async (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms))
}

const isUrl = (url) => {
    return url ? url.match(new RegExp(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&/=]*)/, 'gi')) : null
}

const getTime = (format, date) => {
    if (date) {
        return moment(date).locale('id').format(format)
    } else {
        return moment.tz('Asia/Jakarta').locale('id').format(format)
    }
}

const tanggal = (numer) => {
    let myMonths = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"]
    let myDays = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu']
    let tgl = new Date(numer || Date.now())
    let day = tgl.getDate()
    let bulan = tgl.getMonth()
    let thisDay = tgl.getDay()
    let thisDayStr = myDays[thisDay]
    let yy = tgl.getYear()
    let year = (yy < 1000) ? yy + 1900 : yy
    return `${thisDayStr}, ${day} ${myMonths[bulan]} ${year}`
}

const formatDate = (n, locale = 'id') => {
    let d = new Date(n)
    return d.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric'
    })
}

const parseMention = (text = '') => {
    return [...text.matchAll(/@([0-9]{5,16}|0)/g)].map(v => v[1] + '@s.whatsapp.net')
}

const getRandom = (ext) => {
    return `${Math.floor(Math.random() * 10000)}${ext || ''}`
}

let formatp = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
try {
    const { sizeFormatter } = require('human-readable');
    formatp = sizeFormatter({
        std: 'JEDEC',
        decimalPlaces: 2,
        keepTrailingZeroes: false,
        render: (literal, symbol) => `${literal} ${symbol}B`,
    });
} catch (e) {}

const jsonformat = (string) => {
    return JSON.stringify(string, null, 2)
}

const bytesToSize = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

const getGroupAdmins = (participants = []) => {
    let admins = []
    for (let i of participants) {
        if (i.admin === "superadmin" || i.admin === "admin") {
            admins.push(i.id)
        }
    }
    return admins || []
}

/**
 * Serialize Baileys Message
 */
const smsg = (conn, m, store) => {
    if (!m) return m
    let M = proto.WebMessageInfo
    if (m.key) {
        m.id = m.key.id
        m.isBaileys = m.id.startsWith('BAE5') && m.id.length === 16
        m.chat = m.key.remoteJid
        m.fromMe = m.key.fromMe
        m.isGroup = m.chat.endsWith('@g.us')

        if (m.fromMe) {
            m.sender = conn.decodeJid(conn.user.id)
        } else if (!m.isGroup) {
            // Di Private Chat, m.chat selalu merupakan nomor asli WhatsApp
            m.sender = conn.decodeJid(m.chat)
        } else {
            // Di Group Chat
            let senderJid = m.key.participant || m.participant || m.chat || ''
            if (senderJid.endsWith('@lid') && store?.contacts?.[senderJid]?.id) {
                senderJid = store.contacts[senderJid].id
            }
            m.sender = conn.decodeJid(senderJid)
        }

        if (m.sender && m.sender.endsWith('@lid') && store?.contacts?.[m.sender]?.id) {
            m.sender = conn.decodeJid(store.contacts[m.sender].id)
        }

        if (m.isGroup) m.participant = conn.decodeJid(m.key.participant) || ''
    }
    if (m.message) {
        m.mtype = getContentType(m.message)
        m.msg = (m.mtype == 'viewOnceMessage' && m.message[m.mtype]?.message 
            ? m.message[m.mtype].message[getContentType(m.message[m.mtype].message)] 
            : (m.mtype ? m.message[m.mtype] : null))
        
        m.body = m.message.conversation || 
                 m.msg?.caption || 
                 m.msg?.text || 
                 (m.mtype == 'listResponseMessage' && m.msg?.singleSelectReply?.selectedRowId) || 
                 (m.mtype == 'buttonsResponseMessage' && m.msg?.selectedButtonId) || 
                 (m.mtype == 'templateButtonReplyMessage' && m.msg?.selectedId) ||
                 (m.mtype == 'viewOnceMessage' && m.msg?.caption) || 
                 m.text || ''
        
        let contextInfo = m.msg?.contextInfo || m.message?.contextInfo || null
        let quoted = m.quoted = contextInfo ? contextInfo.quotedMessage : null
        m.mentionedJid = contextInfo ? (contextInfo.mentionedJid || []) : []
        if (m.quoted) {
            let type = Object.keys(m.quoted)[0]
            m.quoted = type ? m.quoted[type] : null
            if (m.quoted && ['productMessage'].includes(type)) {
                type = Object.keys(m.quoted)[0]
                m.quoted = type ? m.quoted[type] : null
            }
            if (typeof m.quoted === 'string') m.quoted = {
                text: m.quoted
            }
            if (m.quoted) {
                m.quoted.mtype = type || ''
                m.quoted.id = contextInfo?.stanzaId || ''
                m.quoted.chat = contextInfo?.remoteJid || m.chat
                m.quoted.isBaileys = m.quoted.id ? m.quoted.id.startsWith('BAE5') && m.quoted.id.length === 16 : false
                m.quoted.sender = conn.decodeJid(contextInfo?.participant || '')
                m.quoted.fromMe = m.quoted.sender === (conn.user && conn.user.id)
                m.quoted.text = m.quoted.text || m.quoted.caption || m.quoted.conversation || m.quoted.contentText || m.quoted.selectedDisplayText || m.quoted.title || ''
                m.quoted.mentionedJid = contextInfo?.mentionedJid || []
                m.getQuotedObj = m.getQuotedMessage = async () => {
                    if (!m.quoted.id) return false
                    let q = await store.loadMessage(m.chat, m.quoted.id, conn)
                    return exports.smsg(conn, q, store)
                }
                let vM = m.quoted.fakeObj = M.fromObject({
                    key: {
                        remoteJid: m.quoted.chat,
                        fromMe: m.quoted.fromMe,
                        id: m.quoted.id,
                        participant: m.quoted.sender
                    },
                    message: quoted
                })

                m.quoted.delete = () => conn.sendMessage(m.quoted.chat, { delete: vM.key })
                m.quoted.copyNForward = (jid, forceForward = false, options = {}) => conn.copyNForward(jid, vM, forceForward, options)
                m.quoted.download = () => downloadMediaMessage(m.quoted)
            }
        }
    }
    if (!conn.downloadMediaMessage) conn.downloadMediaMessage = downloadMediaMessage
    m.download = () => downloadMediaMessage(m)
    m.text = m.msg?.text || m.msg?.caption || m.message?.conversation || m.msg?.contentText || m.msg?.selectedDisplayText || m.msg?.title || ''
    
    m.reply = (text, chatId = m.chat, options = {}) => Buffer.isBuffer(text) ? conn.sendMessage(chatId, { image: text, ...options }, { quoted: m }) : conn.sendMessage(chatId, { text: text, ...options }, { quoted: m })
    
    m.copy = () => exports.smsg(conn, M.fromObject(M.toObject(m)))
    m.copyNForward = (jid = m.chat, forceForward = false, options = {}) => conn.copyNForward(jid, m, forceForward, options)

    return m
}

const createQRISDynamic = (qrisStatic, amount) => {
    if (!qrisStatic) return null
    let qris = qrisStatic.trim()
    if (qris.length > 4) qris = qris.slice(0, -4)

    let step1 = qris.replace('010211', '010212')
    let parts = step1.split('5802ID')
    if (parts.length < 2) return null

    let amountStr = String(Math.floor(amount))
    let amountTag = '54' + ('0' + amountStr.length).slice(-2) + amountStr
    let finalWithoutCRC = parts[0] + amountTag + '5802ID' + parts[1]

    let crc = 0xFFFF
    for (let i = 0; i < finalWithoutCRC.length; i++) {
        crc ^= finalWithoutCRC.charCodeAt(i) << 8
        for (let j = 0; j < 8; j++) {
            if ((crc & 0x8000) !== 0) {
                crc = ((crc << 1) ^ 0x1021) & 0xFFFF
            } else {
                crc = (crc << 1) & 0xFFFF
            }
        }
    }
    let crcHex = crc.toString(16).toUpperCase().padStart(4, '0')
    return finalWithoutCRC + crcHex
}

module.exports = {
    unixTimestampSeconds,
    generateMessageTag,
    processTime,
    getBuffer,
    fetchJson,
    connect,
    generateUniqueRefID,
    createQRISDynamic,
    runtime,
    clockString,
    sleep,
    isUrl,
    getTime,
    tanggal,
    formatDate,
    parseMention,
    getRandom,
    formatp,
    jsonformat,
    bytesToSize,
    getGroupAdmins,
    downloadMediaMessage,
    smsg
}
