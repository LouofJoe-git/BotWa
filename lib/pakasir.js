// lib/pakasir.js
const axios = require('axios');

// URL utama dari dokumentasi Pakasir
const BASE_URL = 'https://app.pakasir.com';

class PakasirQRIS {
  constructor(config = {}) {
    this.slug = config.slug || global.pakasirSlug || '';
    this.apikey = config.apikey || global.pakasirApiKey || '';

    if (!this.slug || !this.apikey) {
      throw new Error('Konfigurasi Pakasir gagal: Slug dan API Key wajib diisi!');
    }
  }

  /**
   * CARA 1: INTEGRASI VIA URL
   */
  generatePaymentUrl(orderId, amount, redirectUrl = '') {
    if (amount < 500) throw new Error('Nominal QRIS minimal Rp500!');
    
    let url = `${BASE_URL}/pay/${this.slug}/${amount}?order_id=${orderId}&qris_only=1`;
    if (redirectUrl) {
      url += `&redirect=${encodeURIComponent(redirectUrl)}`;
    }
    return url;
  }

  /**
   * CARA 2: INTEGRASI VIA API (Ambil string QRIS mentah / payment_number)
   */
  async createAPIQRIS(orderId, amount) {
    if (amount < 500) throw new Error('Nominal QRIS minimal Rp500!');

    try {
      const response = await axios.post(`${BASE_URL}/api/transactioncreate/qris`, {
        project: this.slug,
        order_id: orderId,
        amount: Number(amount),
        api_key: this.apikey
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 15000
      });

      const json = response.data;
      if (!json?.payment) {
        throw new Error(json?.message || 'Gagal membuat pembayaran QRIS via API');
      }

      return json.payment; 
      // Object: { project, order_id, amount, fee, total_payment, payment_number, expired_at }
    } catch (e) {
      throw new Error(e.response?.data?.message || e.message);
    }
  }

  /**
   * CEK STATUS TRANSAKSI
   */
  async checkStatus(orderId, amount) {
    try {
      const url = `${BASE_URL}/api/transactiondetail?project=${this.slug}&amount=${amount}&order_id=${orderId}&api_key=${this.apikey}`;
      const response = await axios.get(url, { timeout: 15000 });
      const json = response.data;

      if (!json?.transaction) {
        throw new Error(json?.message || 'Gagal mengecek detail transaksi');
      }

      return json.transaction; // Object: { amount, order_id, status, payment_method, completed_at }
    } catch (e) {
      throw new Error(e.response?.data?.message || e.message);
    }
  }

  /**
   * SIMULASI PEMBAYARAN (Untuk Testing Mode Sandbox)
   */
  async simulatePayment(orderId, amount) {
    try {
      const response = await axios.post(`${BASE_URL}/api/paymentsimulation`, {
        project: this.slug,
        order_id: orderId,
        amount: Number(amount),
        api_key: this.apikey
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 15000
      });
      return response.data;
    } catch (e) {
      throw new Error(e.response?.data?.message || e.message);
    }
  }
}

module.exports = { PakasirQRIS };