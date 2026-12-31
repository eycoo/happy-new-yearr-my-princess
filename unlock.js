const fragment = () => location.hash.slice(1).split('/')[0];
const token = fragment();
const status = document.querySelector('#opening p');
const retry = document.querySelector('#opening button');
const missing = 'Link hadiah belum lengkap. Buka lagi link asli yang dikirim ke kamu, termasuk bagian setelah tanda #.';

window.addEventListener('hashchange', () => {
  if (fragment() !== token) location.reload();
});

async function openGift() {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    status.textContent = missing;
    return;
  }
  const raw = atob(token.replaceAll('-', '+').replaceAll('_', '/') + '=');
  const key = await crypto.subtle.importKey('raw', Uint8Array.from(raw, c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
  async function unlock(path) {
    const response = await fetch(`${path}.bin`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = new Uint8Array(await response.arrayBuffer());
    return crypto.subtle.decrypt({
      name: 'AES-GCM', iv: data.subarray(0, 12), additionalData: new TextEncoder().encode(path)
    }, key, data.subarray(12));
  }

  const html = new TextDecoder().decode(await unlock('index.html'));
  const gift = new DOMParser().parseFromString(html, 'text/html');
  gift.querySelector('.open').setAttribute('href', `#${token}/kita`);
  const photos = new Map();
  window.unlockPhoto = path => {
    if (!photos.has(path)) {
      photos.set(path, unlock(path).then(bytes => URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))).catch(error => {
        photos.delete(path);
        throw error;
      }));
    }
    return photos.get(path);
  };

  document.body.replaceChildren(...gift.body.childNodes);
  await Promise.all(Array.from(gift.querySelectorAll('script[src]'), source => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = false;
    script.src = source.getAttribute('src');
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  })));
}

openGift().catch(error => {
  if (!status.isConnected) document.body.replaceChildren(status.parentElement);
  if (error.name === 'OperationError') {
    status.textContent = missing;
  } else {
    status.textContent = 'Hadiah belum bisa dibuka. Periksa koneksi atau coba buka di browser lain.';
    retry.hidden = false;
    retry.onclick = () => location.reload();
  }
});
