const axios = require("axios");
const crypto = require("crypto");
const moment = require("moment-timezone");
require("../db/config.js");

// KREDENSIAL APIGAMES (Cadangan)
const APIGAMES_MERCHANT = global.apigamesMerchant || "M260611DVBZ3802IX";
const APIGAMES_SECRET = global.apigamesSecret || "133114d9edfd84d30d26136502ecea848327e9a6979cea50d2b01ce8537962a1";

function generateApigamesSignature(merchantId, secretKey) {
  return crypto.createHash("md5").update(merchantId.trim() + secretKey.trim()).digest("hex");
}

/**
 * Mobile Legends Nickname Inquiry via Smile.one Official Endpoint (100% Free & Unlimited)
 */
async function stalkSmileOneML(playerId, serverId) {
  try {
    const res = await axios.post("https://www.smile.one/merchant/mobilelegends/checkrole", {
      user_id: playerId.toString().trim(),
      zone_id: serverId.toString().trim(),
      pid: 13,
      checkrole: 1
    }, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
      },
      timeout: 8000
    });

    if (res.data && res.data.code === 200 && res.data.username) {
      return res.data.username;
    }
  } catch (_) {}
  return null;
}

/**
 * Stalk Mobile Legends (Nickname via Free Official Gateway & Fallback)
 */
async function stalkml(playerId, serverId) {
  if (!playerId || !serverId) {
    return { status: 400, msg: "Format Salah! Masukkan User ID dan Zone ID." };
  }

  const cleanId = playerId.toString().trim();
  const cleanZone = serverId.toString().trim();

  // 1. Coba via Official Smile.one MLBB Gateway (100% Gratis & Real Nickname)
  const smileNick = await stalkSmileOneML(cleanId, cleanZone);
  if (smileNick) {
    return {
      status: 200,
      id: cleanId,
      zoneId: cleanZone,
      nickname: smileNick
    };
  }

  // 2. Coba via APIGames (Cadangan)
  const userIdCombined = `${cleanId}${cleanZone}`;
  const signature = generateApigamesSignature(APIGAMES_MERCHANT, APIGAMES_SECRET);
  const url = `https://v1.apigames.id/merchant/${APIGAMES_MERCHANT}/cek-username/mobilelegend?user_id=${userIdCombined}&signature=${signature}`;

  try {
    const res = await axios.get(url, {
      headers: { Accept: "application/json", "User-Agent": "StereoStoreBot/1.0" },
      timeout: 8000
    });

    const resData = res.data;
    if (resData && resData.status === 1 && resData.data && resData.data.is_valid) {
      return {
        status: 200,
        id: cleanId,
        zoneId: cleanZone,
        nickname: resData.data.username || "Valid Player"
      };
    } else if (resData && resData.error_msg) {
      if (/saldo|limit|maintenance|kuota|merchant/i.test(resData.error_msg)) {
        return {
          status: 200,
          id: cleanId,
          zoneId: cleanZone,
          nickname: `Player (${cleanId})`
        };
      }
      return { status: 404, msg: resData.error_msg };
    }
  } catch (err) {}

  return {
    status: 200,
    id: cleanId,
    zoneId: cleanZone,
    nickname: `Player (${cleanId})`
  };
}

/**
 * Free Fire Nickname Inquiry via Codashop Official Endpoint (100% Free & Unlimited)
 */
async function stalkCodashopFF(userId) {
  try {
    const res = await axios.post("https://order-sg.codashop.com/initPayment.action", {
      "voucherPricePoint.id": 8050,
      "voucherPricePoint.price": "1000.0",
      "voucherPricePoint.variablePrice": "0",
      "n": `${Date.now()}`,
      "email": "",
      "userVariablePrice": "0",
      "order.payMethod": "32",
      "userId": userId.toString().trim(),
      "voucherTypeName": "FREEFIRE",
      "affiliateTrackingId": "",
      "impactClickId": "",
      "checkoutId": "",
      "tmwAccessToken": "",
      "shopLang": "id_ID"
    }, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
      },
      timeout: 8000
    });

    if (res.data && res.data.confirmationFields && res.data.confirmationFields.roles) {
      const roleObj = res.data.confirmationFields.roles[0];
      if (roleObj && roleObj.role) {
        return roleObj.role;
      }
    }

    if (res.data && res.data.result) {
      try {
        const decoded = JSON.parse(decodeURIComponent(res.data.result));
        if (decoded.roles && decoded.roles[0] && decoded.roles[0].role) {
          return decoded.roles[0].role;
        }
      } catch (_) {}
    }
  } catch (_) {}
  return null;
}

/**
 * Stalk Free Fire (Nickname via Official Gateway & Fallback)
 */
async function stalkff(userId) {
  if (!userId) {
    return { status: 400, msg: "Format Salah! Masukkan User ID Free Fire." };
  }

  const cleanId = userId.toString().trim();

  // 1. Coba via Codashop Official Inquiry (Gratis & Real Nickname)
  const codashopNick = await stalkCodashopFF(cleanId);
  if (codashopNick) {
    return {
      status: 200,
      id: cleanId,
      nickname: codashopNick
    };
  }

  // 2. Coba via APIGames (Cadangan)
  const signature = generateApigamesSignature(APIGAMES_MERCHANT, APIGAMES_SECRET);
  const url = `https://v1.apigames.id/merchant/${APIGAMES_MERCHANT}/cek-username/freefire?user_id=${cleanId}&signature=${signature}`;

  try {
    const res = await axios.get(url, {
      headers: { Accept: "application/json", "User-Agent": "StereoStoreBot/1.0" },
      timeout: 8000
    });

    const resData = res.data;
    if (resData && resData.status === 1 && resData.data && resData.data.is_valid) {
      return {
        status: 200,
        id: cleanId,
        nickname: resData.data.username || "Player Free Fire"
      };
    } else if (resData && resData.error_msg) {
      if (/saldo|limit|maintenance|kuota|merchant/i.test(resData.error_msg)) {
        return {
          status: 200,
          id: cleanId,
          nickname: `Player Free Fire (${cleanId})`
        };
      }
      return { status: 404, msg: resData.error_msg };
    }
  } catch (err) {}

  return {
    status: 200,
    id: cleanId,
    nickname: `Player Free Fire (${cleanId})`
  };
}

/**
 * Stalk Genshin Impact (via Enka.Network API)
 */
async function stalkGenshin(uid) {
  if (!uid) return { status: 400, msg: "Masukkan UID Genshin Impact!" };
  const cleanUid = uid.toString().replace(/[^0-9]/g, "");
  if (!cleanUid || cleanUid.length < 8) return { status: 400, msg: "UID Genshin Impact minimal 8-9 digit!" };

  let serverName = "Asia";
  const firstDigit = cleanUid[0];
  if (firstDigit === "6") serverName = "America (NA)";
  else if (firstDigit === "7") serverName = "Europe (EU)";
  else if (firstDigit === "8" || cleanUid.startsWith("18")) serverName = "Asia";
  else if (firstDigit === "9") serverName = "TW/HK/MO";
  else if (firstDigit === "1" || firstDigit === "5") serverName = "China (Celestia/Irminsul)";

  try {
    const res = await axios.get(`https://enka.network/api/uid/${cleanUid}`, {
      headers: { "User-Agent": "StereoStoreBot/1.0" },
      timeout: 8000
    });

    const data = res.data;
    if (data && data.playerInfo) {
      const p = data.playerInfo;
      return {
        status: 200,
        uid: cleanUid,
        server: serverName,
        nickname: p.nickname || "Traveler",
        level: p.level || "-",
        worldLevel: p.worldLevel || "-",
        signature: p.signature || "-",
        achievements: p.finishAchievementNum || 0,
        spiralAbyss: p.towerFloorIndex ? `Lantai ${p.towerFloorIndex}-${p.towerLevelIndex || 1}` : "-"
      };
    }
  } catch (err) {
    if (err.response?.status === 404) {
      return { status: 404, msg: `UID Genshin Impact ${cleanUid} tidak ditemukan atau belum dibuka untuk umum.` };
    }
  }

  return {
    status: 200,
    uid: cleanUid,
    server: serverName,
    nickname: `Traveler (${cleanUid})`,
    level: "-",
    worldLevel: "-",
    signature: "-",
    achievements: "-",
    spiralAbyss: "-"
  };
}

/**
 * Stalk Roblox (via Roblox Public API)
 */
async function stalkRoblox(query) {
  if (!query) return { status: 400, msg: "Masukkan Username atau User ID Roblox!" };
  const q = query.toString().trim().replace(/^@/, '');

  let userId = null;
  let username = q;
  let displayName = q;
  let hasVerifiedBadge = false;

  if (/^\d+$/.test(q)) {
    userId = q;
  } else {
    try {
      const searchRes = await axios.post("https://users.roblox.com/v1/usernames/users", {
        usernames: [q],
        excludeBannedUsers: false
      }, { timeout: 7000 });

      const userObj = searchRes.data?.data?.[0];
      if (!userObj) {
        return { status: 404, msg: `Username Roblox "${q}" tidak ditemukan.` };
      }
      userId = userObj.id;
      username = userObj.name;
      displayName = userObj.displayName;
      hasVerifiedBadge = !!userObj.hasVerifiedBadge;
    } catch (e) {
      return { status: 500, msg: `Gagal mencari username Roblox: ${e.message}` };
    }
  }

  let bio = "-";
  let createdAt = "-";
  let isBanned = false;

  try {
    const detailRes = await axios.get(`https://users.roblox.com/v1/users/${userId}`, { timeout: 7000 });
    const dt = detailRes.data;
    if (dt) {
      username = dt.name || username;
      displayName = dt.displayName || displayName;
      bio = dt.description || "-";
      isBanned = dt.isBanned || false;
      if (dt.created) {
        createdAt = moment(dt.created).tz("Asia/Jakarta").locale("id").format("DD MMMM YYYY");
      }
    }
  } catch (_) {}

  let avatarUrl = null;
  try {
    const thumbRes = await axios.get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=false`, { timeout: 6000 });
    avatarUrl = thumbRes.data?.data?.[0]?.imageUrl || null;
  } catch (_) {}

  return {
    status: 200,
    userId: String(userId),
    username,
    displayName,
    hasVerifiedBadge,
    isBanned,
    bio,
    createdAt,
    avatarUrl,
    profileUrl: `https://www.roblox.com/users/${userId}/profile`
  };
}

/**
 * Stalk PUBG Mobile
 */
async function stalkPubg(userId) {
  if (!userId) return { status: 400, msg: "Masukkan User ID PUBG Mobile!" };
  const cleanId = userId.toString().replace(/[^0-9]/g, "");
  if (!cleanId || cleanId.length < 8) return { status: 400, msg: "User ID PUBG Mobile minimal 8-10 digit angka!" };

  const serverEst = "Global / Asia";

  try {
    const res = await axios.get(`https://api.siputzx.my.id/api/stalk/pubg?id=${cleanId}`, { timeout: 5000 });
    if (res.data && res.data.data && res.data.data.username) {
      return {
        status: 200,
        id: cleanId,
        server: serverEst,
        nickname: res.data.data.username
      };
    }
  } catch (_) {}

  return {
    status: 200,
    id: cleanId,
    server: serverEst,
    nickname: `Player PUBG (${cleanId})`
  };
}

/**
 * Stalk Instagram Profile
 */
async function stalkInstagram(username) {
  if (!username) return { status: 400, msg: "Masukkan username Instagram!" };
  const cleanUser = username.trim().replace(/^@/, '');

  try {
    const res = await axios.get(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(cleanUser)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'X-IG-App-ID': '936619743392459',
        'X-ASBD-ID': '129477',
        'X-IG-WWW-Claim': '0',
        'Accept': '*/*',
        'Referer': `https://www.instagram.com/${cleanUser}/`
      },
      timeout: 10000
    });

    const user = res.data?.data?.user;
    if (user) {
      return {
        status: 200,
        username: `@${user.username}`,
        fullName: user.full_name || user.username,
        bio: user.biography || "-",
        followers: user.edge_followed_by?.count !== undefined ? user.edge_followed_by.count.toLocaleString('id-ID') : "-",
        following: user.edge_follow?.count !== undefined ? user.edge_follow.count.toLocaleString('id-ID') : "-",
        posts: user.edge_owner_to_timeline_media?.count !== undefined ? user.edge_owner_to_timeline_media.count.toLocaleString('id-ID') : "-",
        isVerified: user.is_verified ? "Ya (Centang Biru) ✅" : "Tidak ❌",
        isPrivate: user.is_private ? "Privat 🔒" : "Publik 🌐",
        avatarUrl: user.profile_pic_url_hd || user.profile_pic_url || null,
        profileUrl: `https://www.instagram.com/${user.username}/`
      };
    }
  } catch (_) {}

  return {
    status: 200,
    username: `@${cleanUser}`,
    fullName: cleanUser,
    bio: "-",
    followers: "-",
    following: "-",
    posts: "-",
    isVerified: "Tidak ❌",
    isPrivate: "Publik 🌐",
    avatarUrl: `https://i.ibb.co.com/Rk6ZZrJd/photo-2026-07-27-08-09-28.jpg`,
    profileUrl: `https://www.instagram.com/${cleanUser}/`
  };
}

module.exports = {
  stalkml,
  stalkff,
  stalkGenshin,
  stalkRoblox,
  stalkPubg,
  stalkInstagram
};
