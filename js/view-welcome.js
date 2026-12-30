/* 시작 화면. 고객과 점장이 각자 화면으로 바로 들어간다. 로그인은 없다. */
const LOGO = `<svg class="logo" viewBox="0 0 96 96" aria-hidden="true">
  <path class="ring" d="M14 62A38 38 0 1 1 82 62"/><path class="hand" d="M48 26V48L62 56"/>
  <path class="wave" d="M8 74q10-10 20 0t20 0 20 0 20 0"/><path class="wave low" d="M18 88q10-10 20 0t20 0 20 0"/></svg>`;
const wordmark = `<span class="brand-name" lang="ko"><em>${I18n.brandName.slice(0, 2)}</em>${I18n.brandName.slice(2)}</span>`;

// 넓은 화면 왼쪽에 계속 보이는 소개
const heroView = () => `<div><p class="muted">${I18n.t('heroSmall')}</p>
  <p class="lead">${I18n.t('hero1')}<br><em>${I18n.t('hero2')}</em></p>
  <p class="brand">${LOGO}${wordmark}</p></div>`;

function welcomeView() {
  const { t } = I18n;
  const enter = (tab, cls, icon, label) => `<button class="enter ${cls}" data-tab="${tab}"><span aria-hidden="true">${icon}</span><b>${label}</b><span aria-hidden="true">→</span></button>`;
  return `<div class="welcome"><div class="intro">${LOGO}<h1>${wordmark}</h1><p>${t('tagline')}</p></div>
    <div class="stack">${enter('T', 'primary', '🧳', t('asCustomer'))}${enter('M', '', '🏪', t('asOwner'))}</div>
    <p class="muted">${t('welcomeNote')}</p>
    <p class="muted" id="ai-status">${t('aiNote')}</p>${langBar()}</div>`;
}
