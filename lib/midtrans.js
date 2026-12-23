const axios = require('axios');
const crypto = require('crypto');
const QRCode = require('qrcode');

function getMidtransConfig() {
  const isProd = typeof global.midtransIsProduction !== 'undefined' ? global.midtransIsProduction : true;
  const serverKey = global.midtransServerKey || '';
  const clientKey = global.midtransClientKey || '';
  const merchantId = global.midtransMerchantId || '';
  const baseUrl = isProd ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2';
  return { isProd, serverKey, clientKey, merchantId, baseUrl };
}

/**
 * Request Pembuatan QRIS Dinamis ke Midtrans API
 * @param {string} orderId - ID Transaksi Unik (contoh: SS-12345678)
 * @param {number} amount - Nominal Transaksi dalam Rupiah
 */
async function createQRIS(orderId, amount) {
  const { serverKey, baseUrl } = getMidtransConfig();
  if (!serverKey) {
    return { status: false, message: 'Midtrans Server Key belum diset di db/config.js' };
  }

  const authHeader = 'Basic ' + Buffer.from(serverKey + ':').toString('base64');
  const grossAmount = Math.round(Number(amount));

  try {
    const res = await axios.post(baseUrl + '/charge', {
      payment_type: 'qris',
      transaction_details: {
        order_id: orderId,
        gross_amount: grossAmount
      },
      qris: {
        acquirer: 'gopay'
      }
    }, {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': authHeader
      },
      timeout: 20000
    });

    const data = res.data;
    if (data.status_code === '201' || data.transaction_status === 'pending') {
      const qrString = data.qr_string || '';
      let qrBuffer = null;
      if (qrString) {
        qrBuffer = await QRCode.toBuffer(qrString, { width: 450, margin: 2 });
      }

      const qrAction = Array.isArray(data.actions) ? data.actions.find(a => a.name === 'generate-qr-code') : null;
      const qrUrl = qrAction ? qrAction.url : null;

      return {
        status: true,
        order_id: data.order_id,
        transaction_id: data.transaction_id,
        gross_amount: grossAmount,
        qr_string: qrString,
        qr_buffer: qrBuffer,
        qr_url: qrUrl,
        raw: data
      };
    } else {
      return {
        status: false,
        message: data.status_message || ('Midtrans Error ' + data.status_code),
        status_code: data.status_code,
        raw: data
      };
    }
  } catch (err) {
    const errMsg = err.response && err.response.data && (err.response.data.status_message || err.response.data.message) ? (err.response.data.status_message || err.response.data.message) : err.message;
    return {
      status: false,
      message: errMsg,
      status_code: (err.response && err.response.status) ? err.response.status : 500,
      raw: err.response ? err.response.data : null
    };
  }
}

/**
 * Cek Status Transaksi di Midtrans
 * @param {string} orderId - ID Transaksi
 */
async function checkTransactionStatus(orderId) {
  const { serverKey, baseUrl } = getMidtransConfig();
  if (!serverKey) return null;

  const authHeader = 'Basic ' + Buffer.from(serverKey + ':').toString('base64');
  try {
    const res = await axios.get(baseUrl + '/' + orderId + '/status', {
      headers: {
        'Accept': 'application/json',
        'Authorization': authHeader
      },
      timeout: 15000
    });
    return res.data;
  } catch (e) {
    return null;
  }
}

/**
 * Verifikasi Signature Key Notifikasi Webhook Midtrans
 */
function verifyWebhookSignature(orderId, statusCode, grossAmount, signatureKey) {
  const { serverKey } = getMidtransConfig();
  if (!serverKey) return false;

  const rawString = orderId + statusCode + grossAmount + serverKey;
  const computedSignature = crypto.createHash('sha512').update(rawString).digest('hex');
  return computedSignature === signatureKey;
}

module.exports = {
  createQRIS,
  checkTransactionStatus,
  verifyWebhookSignature,
  getMidtransConfig
};
