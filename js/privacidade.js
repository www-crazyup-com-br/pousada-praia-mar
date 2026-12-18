/* =====================================================================
   POUSADA PRAIA MAR — Aviso de cookies e Google Analytics
   O Analytics só é carregado depois que o visitante aceita.
   O booking.js tira do endereço os dados da volta do Mercado Pago antes deste
   arquivo rodar: manter a ordem no index.html (este por último, com defer).
   A escolha fica no navegador dele e pode ser trocada em aviso-de-privacidade.html.
   ===================================================================== */
(() => {
  const ID = "G-MCTRBCPWTE"; // conta Google "sa…", propriedade "Site Pousada Praia Mar"
  const CHAVE = "pm_cookies"; // "sim" ou "nao"
  const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
  const salvar = (v) => { try { localStorage.setItem(CHAVE, v); } catch {} };

  let ligado = false;
  function ligar() {
    window[`ga-disable-${ID}`] = false;
    if (ligado) return;
    ligado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.gtag("js", new Date());
    window.gtag("config", ID, { allow_google_signals: false });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.append(s);
  }
  function desligar() {
    window[`ga-disable-${ID}`] = true;
    const dominio = location.hostname.replace(/^www\./, "");
    document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      for (const d of ["", `;domain=${dominio}`, `;domain=.${dominio}`]) document.cookie = `${n}=;path=/;max-age=0${d}`;
    });
  }

  function perguntar() {
    document.getElementById("avisoCookies")?.remove();
    const el = document.createElement("section");
    el.id = "avisoCookies";
    el.setAttribute("aria-label", "Aviso de cookies");
    el.innerHTML = `
      <style>
        #avisoCookies { position: fixed; left: 16px; bottom: 16px; z-index: 95; width: min(400px, calc(100vw - 32px)); padding: 18px 20px; border-radius: 18px; background: var(--white); color: var(--ink); border: 1px solid var(--border); box-shadow: var(--shadow); font-family: var(--font-body); font-size: 14px; line-height: 1.5; }
        #avisoCookies p { margin: 0 0 14px; }
        #avisoCookies a { color: var(--anil); }
        #avisoCookies div { display: flex; gap: 10px; }
        #avisoCookies button { flex: 1; min-height: 44px; border-radius: 999px; border: 1.5px solid var(--anil); background: transparent; color: var(--anil); font: 500 14px var(--font-body); cursor: pointer; }
        #avisoCookies button:hover { background: var(--areia); }
      </style>
      <p>Podemos usar cookies do Google Analytics para contar as visitas e melhorar o site? Veja o <a href="/aviso-de-privacidade.html">aviso de privacidade</a>.</p>
      <div><button type="button" data-cookies="nao">Recusar</button><button type="button" data-cookies="sim">Aceitar</button></div>`;
    el.addEventListener("click", (e) => {
      const v = e.target.closest("[data-cookies]")?.dataset.cookies;
      if (!v) return;
      salvar(v);
      el.remove();
      v === "sim" ? ligar() : desligar();
    });
    document.body.append(el);
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-mudar-cookies]")) { e.preventDefault(); perguntar(); }
  });

  const escolha = ler();
  if (escolha === "sim") ligar();
  else if (escolha !== "nao") perguntar();
})();
