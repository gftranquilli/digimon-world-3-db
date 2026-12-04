// Tela de senha: os dados do app ficam cifrados (AES-GCM) em payload.js e só são abertos no navegador com a senha.
(() => {
  const enc = window.__ENC, $ = s => document.querySelector(s);
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const store = {
    get() { try { return sessionStorage.getItem('dw3.pw') || localStorage.getItem('dw3.pw'); } catch (e) { return null; } },
    set(pw, remember) { try { sessionStorage.setItem('dw3.pw', pw); if (remember) localStorage.setItem('dw3.pw', pw); } catch (e) { } },
    clear() { try { sessionStorage.removeItem('dw3.pw'); localStorage.removeItem('dw3.pw'); } catch (e) { } },
  };
  async function open(pw) {
    if (!(window.crypto && crypto.subtle)) throw new Error('nocrypto');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(enc.salt), iterations: enc.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(enc.iv) }, key, b64(enc.ct));
    new Function(new TextDecoder().decode(buf))();
    delete window.__ENC;
    document.documentElement.classList.remove('locked');
    const g = $('#gate'); if (g) g.remove();
    const s = document.createElement('script'); s.src = 'app.js?v=7'; document.body.appendChild(s);
  }
  const form = $('#gate-form'), input = $('#gate-pw'), msg = $('#gate-msg'), btn = $('#gate-btn');
  async function submit(pw, remember, silent) {
    btn.disabled = true; msg.textContent = '';
    try { await open(pw); store.set(pw, remember); }
    catch (e) {
      btn.disabled = false;
      if (silent) { store.clear(); return; }
      msg.textContent = e.message === 'nocrypto' ? 'Este navegador não permite a verificação (abra o site por https).' : 'Senha incorreta.';
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); input.select();
    }
  }
  form.addEventListener('submit', e => { e.preventDefault(); if (input.value) submit(input.value, $('#gate-remember').checked, false); });
  const saved = store.get(); if (saved) submit(saved, false, true); else input.focus();
})();
