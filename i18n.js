/* ENG / KOR 전환
   - HTML: 번역할 요소에 data-ko="한국어" 를 적으면 KOR 일 때 그 내용으로 바뀜 (태그 사용 가능, 속성 안의 " 는 &quot;).
     aria-label 은 data-ko-aria, alt 는 data-ko-alt.
   - JS: I18N.t("English", "한국어"). 언어가 바뀌면 document 에 "lang:change" 이벤트.
   - 고른 언어는 브라우저에 저장. 주소 뒤에 ?lang=ko / ?lang=en 을 붙이면 그 언어로 열림. 기본은 영어.
   <head> 에서 바로 실행돼야 처음에 영어가 번쩍이지 않음 (defer 금지) */
(function () {
  const root = document.documentElement, KEY = "lang";
  const FONT = "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400..600&display=swap";
  const valid = v => v === "ko" || v === "en";
  let lang = "en";
  try { const v = localStorage.getItem(KEY); if (valid(v)) lang = v; } catch (e) { /* 저장소 없이도 동작 */ }
  const q = new URLSearchParams(location.search).get("lang");
  if (valid(q)) { lang = q; save(); }

  function save() { try { localStorage.setItem(KEY, lang); } catch (e) { /* 무시 */ } }

  function font() {                       // 한글 글꼴은 한국어를 볼 때만 불러옴
    if (lang !== "ko" || document.getElementById("font-ko")) return;
    const l = document.createElement("link");
    l.id = "font-ko"; l.rel = "stylesheet"; l.href = FONT;
    document.head.appendChild(l);
  }

  const original = new WeakMap();         // 영어 원문 보관
  function swap(el, key, ko, get, set) {
    const o = original.get(el) || {}; original.set(el, o);
    if (!(key in o)) o[key] = get();
    const v = lang === "ko" ? ko : o[key];
    if (get() !== v) set(v);
  }
  function apply() {
    root.lang = lang;
    font();
    document.querySelectorAll("[data-ko]").forEach(el =>
      swap(el, "html", el.dataset.ko, () => el.innerHTML, v => { el.innerHTML = v; }));
    [["data-ko-aria", "aria-label"], ["data-ko-alt", "alt"], ["data-ko-content", "content"]].forEach(([d, a]) =>
      document.querySelectorAll(`[${d}]`).forEach(el =>
        swap(el, a, el.getAttribute(d), () => el.getAttribute(a), v => el.setAttribute(a, v))));
    const sw = document.querySelector(".lang");
    if (sw) sw.setAttribute("aria-checked", String(lang === "ko"));
  }

  window.I18N = {
    get lang() { return lang; },
    t: (en, ko) => (lang === "ko" ? ko : en),
    set(v) {
      if (!valid(v) || v === lang) return;
      lang = v; save(); apply();
      document.dispatchEvent(new Event("lang:change"));
    }
  };

  root.lang = lang; font();
  if (lang === "ko") root.classList.add("i18n-wait");
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    root.classList.remove("i18n-wait");
    const sw = document.querySelector(".lang");
    if (sw) sw.addEventListener("click", () => window.I18N.set(lang === "ko" ? "en" : "ko"));
  });
  // 다른 탭에서 바꿨거나 뒤로 가기로 돌아왔을 때 맞추기
  function sync() { try { window.I18N.set(localStorage.getItem(KEY)); } catch (e) { /* 무시 */ } }
  window.addEventListener("storage", e => { if (e.key === KEY) sync(); });
  window.addEventListener("pageshow", e => { if (e.persisted) sync(); });
})();
