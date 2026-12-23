const axios = require('axios');
const crypto = require('crypto');
const QRCode = require('qrcode');

function getIpaymuConfig() {
  const isProd = typeof global.ipaymuIsProduction !== 'undefined' ? global.ipaymuIsProduction : true;
  const apiKey = global.ipaymuApiKey || '';
  const va = global.ipaymuVa || '';
  const baseUrl = isProd ? 'https://my.ipaymu.com/api/v2' : 'https://sandbox.ipaymu.com/api/v2';
  return { isProd, apiKey, va, baseUrl };
}

function generateSignature(bodyString, method = 'POST') {
  const { apiKey, va } = getIpaymuConfig();
  const bodyHash = crypto.createHash('sha256').update(bodyString || '').digest('hex').toLowerCase();
  const stringToSign = `${method.toUpperCase()}:${va}:${bodyHash}:${apiKey}`;
  return crypto.createHmac('sha256', apiKey).update(stringToSign).digest('hex');
}

/**
 * Request Pembuatan QRIS Dinamis ke iPaymu API v2
 * @param {string} orderId - ID Transaksi Unik (contoh: SS-12345678)
 * @param {number} amount - Nominal Transaksi dalam Rupiah
 * @param {string} buyerName - Nama Pembeli (opsional)
 * @param {string} buyerPhone - Nomor HP Pembeli (opsional)
 */
async function createQRIS(orderId, amount, buyerName = 'Customer', buyerPhone = '08123456789') {
  const { apiKey, va, baseUrl } = getIpaymuConfig();
  if (!apiKey || !va) {
    return { status: false, message: 'iPaymu API Key atau Virtual Account belum diset di db/config.js' };
  }

  const grossAmount = Math.round(Number(amount));
  const payload = {
    name: buyerName || 'Customer',
    phone: buyerPhone || '08123456789',
    email: 'customer@gmail.com',
    amount: grossAmount,
    notifyUrl: `${global.appUrl || 'http://localhost:3000'}/webhook-ipaymu`,
    paymentMethod: 'qris',
    paymentChannel: 'mpm',
    referenceId: orderId,
    description: `Pembelian ${orderId}`
  };

  const bodyString = JSON.stringify(payload);
  const signature = generateSignature(bodyString, 'POST');

  try {
    const res = await axios.post(`${baseUrl}/payment/direct`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'va': va,
        'signature': signature,
        'timestamp': new Date().toISOString()
      },
      timeout: 20000
    });

    const data = res.data;
    if (data && (data.Status === 200 || data.Success)) {
      const dt = data.Data || {};
      const qrString = dt.QrString || dt.PaymentNo || '';
      let qrBuffer = null;
      if (qrString) {
        qrBuffer = await QRCode.toBuffer(qrString, { width: 450, margin: 2 });
      }

      return {
        status: true,
        order_id: dt.ReferenceId || orderId,
        transaction_id: dt.TransactionId,
        gross_amount: dt.Total || grossAmount,
        qr_string: qrString,
        qr_buffer: qrBuffer,
        qr_url: dt.QrImage || null,
        raw: data
      };
    } else {
      return {
        status: false,
        message: data?.Message || 'Gagal membuat QRIS di iPaymu',
        raw: data
      };
    }
  } catch (err) {
    const errMsg = err.response?.data?.Message || err.response?.data?.message || err.message;
    return {
      status: false,
      message: errMsg,
      raw: err.response?.data || null
    };
  }
}

/**
 * Cek Status Transaksi di iPaymu
 * @param {string} orderId - ID Transaksi (referenceId) atau TransactionId
 */
async function checkTransactionStatus(orderId) {
  const { apiKey, va, baseUrl } = getIpaymuConfig();
  if (!apiKey || !va) return null;

  const payload = {
    referenceId: orderId
  };

  const bodyString = JSON.stringify(payload);
  const signature = generateSignature(bodyString, 'POST');

  try {
    const res = await axios.post(`${baseUrl}/transaction`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'va': va,
        'signature': signature
      },
      timeout: 15000
    });

    const data = res.data;
    if (data && data.Data) {
      const dt = data.Data;
      // Status iPaymu: 1 = Berhasil / Paid, 0 = Pending, -1 = Expired / Batal
      const statusCode = Number(dt.Status);
      const isPaid = statusCode === 1;
      return {
        status: isPaid ? 'settlement' : (statusCode === 0 ? 'pending' : 'cancel'),
        is_paid: isPaid,
        amount: dt.Amount || dt.Total,
        transaction_id: dt.TransactionId,
        order_id: dt.ReferenceId || orderId,
        raw: data
      };
    }
    return null;
  } catch (err) {
    return null;
  }
}

module.exports = {
  createQRIS,
  checkTransactionStatus,
  generateSignature,
  getIpaymuConfig
};
