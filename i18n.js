const POPUP_LOCALE_STORAGE_KEY = 'popupLocale';

const POPUP_TRANSLATIONS = {
  en: {
    extensionName: 'RobloxChanger',
    beta: 'Beta',
    langEn: 'EN',
    langRu: 'RU',
    navSections: 'Extension sections',
    navGlobal: 'Global',
    navEconomy: 'Economy',
    navOverview: 'Overview',
    navRobux: 'Robux',
    navPromoCodes: 'Promo Codes',
    navProfile: 'Profile',
    navBadges: 'Badges',
    navVisuals: 'Visuals',
    navFakeBan: 'Fake Ban',
    navMisc: 'Misc',
    navFeedback: 'Feedback',
    footerBy: 'by',
    overviewTitle: 'Overview',
    overviewDesc: 'All changes are local and visible only to you.',
    warningTitle: 'Local changes only',
    warningText: 'Nothing here affects Roblox servers or other players. Use for entertainment purposes only.',
    dismiss: 'Dismiss',
    changelogTitle: 'Changelog',
    changelogVersion: 'v1.0 Beta',
    changelogFeat1: 'Custom Robux balance in the navbar',
    changelogFeat2: 'Promo code simulation on the /redeem page',
    changelogFeat3: 'Verified and Roblox+ badges on profiles',
    changelogFeat4: 'Fake ban screen — temporary ban or account deleted',
    changelogFeat5: 'Custom ban reason, moderator note, and dates',
    robuxTitle: 'Robux Settings',
    robuxDesc: 'Value is always saved. Toggle controls only the navbar display.',
    robuxToggle: 'Show custom Robux in navbar',
    robuxToggleHint: 'When off, your real balance is shown',
    robuxAmount: 'Robux amount',
    robuxPlaceholder: 'e.g. 999999',
    saveRobux: 'Save Robux',
    promoTitle: 'Promo Codes',
    promoDesc: 'Promo simulation requires custom Robux in navbar to be enabled.',
    promoToggle: 'Enable promo simulation',
    promoToggleHint: 'Replaces /redeem page with custom codes',
    promoLockedHint: 'Turn on custom Robux in navbar first',
    addCodeTitle: 'Add new code',
    codeLabel: 'Code',
    robuxLabel: 'Robux',
    addCodeBtn: 'Add Code',
    yourCodes: 'Your codes',
    tableCode: 'Code',
    tableRobux: 'Robux',
    noPromoCodes: 'No promo codes yet',
    deleteBtn: 'Delete',
    profileTitle: 'Profile Badges',
    profileDesc: 'Add Verified or Roblox+ badges to any profile page.',
    userIdLabel: 'User ID',
    userIdPlaceholder: 'Enter Roblox User ID',
    loadBtn: 'Load',
    selectBadge: 'Select badge to display',
    verified: 'Verified',
    robloxPlus: 'Roblox+',
    noBadge: 'No badge',
    saveBadges: 'Save Badges',
    fakeBanTitle: 'Fake Ban',
    fakeBanDesc: 'Show a local ban warning on any Roblox page. For entertainment only.',
    enableFakeBan: 'Enable fake ban screen',
    enableFakeBanHint: 'Blocks page content until dismissed paths',
    banType: 'Ban type',
    temporaryBan: 'Temporary ban',
    accountDeleted: 'Account deleted',
    details: 'Details',
    violationReason: 'Violation reason',
    suspensionDuration: 'Suspension duration',
    moderatorNote: 'Moderator note',
    notePlaceholder: 'Shown in the ban dialog',
    hideReviewed: 'Hide reviewed activity section',
    dates: 'Dates',
    banDate: 'Ban date',
    deletionDate: 'Deletion date',
    unbanDate: 'Unban date',
    reviewDate: 'Review date (evidence)',
    saveApply: 'Save & Apply',
    duration1Day: '1 Day',
    duration3Days: '3 Days',
    duration7Days: '7 Days',
    duration14Days: '14 Days',
    duration6Months: '6 Months',
    duration1Year: '1 Year',
    feedbackTitle: 'Feedback',
    feedbackDesc: "Found a bug or have a suggestion? We'd love to hear from you.",
    feedbackText: 'Report issues, ideas, or general feedback through our Google Form.',
    openForm: 'Open Feedback Form',
    community: 'Community',
    joinDiscord: 'Join the server',
    toastRobuxSaved: 'Robux value saved',
    toastInvalidRobux: 'Enter a valid Robux value',
    toastEnableRobuxFirst: 'Enable custom Robux in navbar first',
    toastEnterPromo: 'Enter a promo code',
    toastInvalidPromoAmount: 'Enter a valid Robux amount',
    toastPromoExists: 'This code already exists',
    toastPromoAdded: 'Promo code added',
    toastPromoRemoved: 'Promo code removed',
    toastSetBanDate: 'Set a ban date',
    toastSetUnbanDate: 'Set an unban date',
    toastFakeBanSaved: 'Fake ban settings saved',
    toastInvalidUserId: 'Enter a valid user ID',
    toastProfileLoaded: 'Profile loaded',
    toastSelectBadge: 'Select a badge',
    toastBadgesSaved: 'Badge settings saved',
    reasonGroupChat: 'Chat & communication',
    reasonGroupSafety: 'Safety & scams',
    reasonGroupContent: 'Content violations',
    reasonGroupPlatform: 'Platform integrity',
    reasonGroupIp: 'Intellectual property',
    reasonGroupAccount: 'Account actions',
  },
  ru: {
    extensionName: 'RobloxChanger',
    beta: 'Бета',
    langEn: 'EN',
    langRu: 'RU',
    navSections: 'Разделы расширения',
    navGlobal: 'Главное',
    navEconomy: 'Экономика',
    navOverview: 'Обзор',
    navRobux: 'Robux',
    navPromoCodes: 'Промокоды',
    navProfile: 'Профиль',
    navBadges: 'Бейджи',
    navVisuals: 'Визуал',
    navFakeBan: 'Фейк-бан',
    navMisc: 'Разное',
    navFeedback: 'Отзывы',
    footerBy: 'от',
    overviewTitle: 'Обзор',
    overviewDesc: 'Все изменения локальные и видны только вам.',
    warningTitle: 'Только локальные изменения',
    warningText: 'Ничего не влияет на серверы Roblox и других игроков. Только для развлечения.',
    dismiss: 'Скрыть',
    changelogTitle: 'Список изменений',
    changelogVersion: 'v1.0 Beta',
    changelogFeat1: 'Кастомный баланс Robux в навбаре',
    changelogFeat2: 'Симуляция промокодов на странице /redeem',
    changelogFeat3: 'Бейджи Verified и Roblox+ на профилях',
    changelogFeat4: 'Экран фейк-бана — временный бан или удаление аккаунта',
    changelogFeat5: 'Настройка причины, заметки модератора и дат',
    robuxTitle: 'Настройки Robux',
    robuxDesc: 'Значение всегда сохраняется. Переключатель управляет только отображением в навбаре.',
    robuxToggle: 'Показывать кастомные Robux в навбаре',
    robuxToggleHint: 'Если выкл. — показывается реальный баланс',
    robuxAmount: 'Сумма Robux',
    robuxPlaceholder: 'напр. 999999',
    saveRobux: 'Сохранить Robux',
    promoTitle: 'Промокоды',
    promoDesc: 'Симуляция промо требует включённых кастомных Robux в навбаре.',
    promoToggle: 'Включить симуляцию промокодов',
    promoToggleHint: 'Заменяет страницу /redeem на свои коды',
    promoLockedHint: 'Сначала включите кастомные Robux в навбаре',
    addCodeTitle: 'Добавить код',
    codeLabel: 'Код',
    robuxLabel: 'Robux',
    addCodeBtn: 'Добавить',
    yourCodes: 'Ваши коды',
    tableCode: 'Код',
    tableRobux: 'Robux',
    noPromoCodes: 'Промокодов пока нет',
    deleteBtn: 'Удалить',
    profileTitle: 'Бейджи профиля',
    profileDesc: 'Добавьте бейджи Verified или Roblox+ на любой профиль.',
    userIdLabel: 'ID пользователя',
    userIdPlaceholder: 'Введите Roblox User ID',
    loadBtn: 'Загрузить',
    selectBadge: 'Выберите бейдж для отображения',
    verified: 'Verified',
    robloxPlus: 'Roblox+',
    noBadge: 'Без бейджа',
    saveBadges: 'Сохранить бейджи',
    fakeBanTitle: 'Фейк-бан',
    fakeBanDesc: 'Показывает локальное предупреждение о бане на любой странице Roblox. Только для развлечения.',
    enableFakeBan: 'Включить экран фейк-бана',
    enableFakeBanHint: 'Блокирует контент страницы',
    banType: 'Тип бана',
    temporaryBan: 'Временный бан',
    accountDeleted: 'Аккаунт удалён',
    details: 'Детали',
    violationReason: 'Причина нарушения',
    suspensionDuration: 'Длительность блокировки',
    moderatorNote: 'Заметка модератора',
    notePlaceholder: 'Отображается в окне бана',
    hideReviewed: 'Скрыть секцию проверенной активности',
    dates: 'Даты',
    banDate: 'Дата бана',
    deletionDate: 'Дата удаления',
    unbanDate: 'Дата разбана',
    reviewDate: 'Дата проверки (доказательства)',
    saveApply: 'Сохранить и применить',
    duration1Day: '1 день',
    duration3Days: '3 дня',
    duration7Days: '7 дней',
    duration14Days: '14 дней',
    duration6Months: '6 месяцев',
    duration1Year: '1 год',
    feedbackTitle: 'Отзывы',
    feedbackDesc: 'Нашли баг или есть идея? Будем рады обратной связи.',
    feedbackText: 'Сообщайте об ошибках и предложениях через Google Form.',
    openForm: 'Открыть форму',
    community: 'Сообщество',
    joinDiscord: 'Присоединиться к серверу',
    toastRobuxSaved: 'Robux сохранены',
    toastInvalidRobux: 'Введите корректную сумму Robux',
    toastEnableRobuxFirst: 'Сначала включите кастомные Robux в навбаре',
    toastEnterPromo: 'Введите промокод',
    toastInvalidPromoAmount: 'Введите корректную сумму Robux',
    toastPromoExists: 'Такой код уже существует',
    toastPromoAdded: 'Промокод добавлен',
    toastPromoRemoved: 'Промокод удалён',
    toastSetBanDate: 'Укажите дату бана',
    toastSetUnbanDate: 'Укажите дату разбана',
    toastFakeBanSaved: 'Настройки фейк-бана сохранены',
    toastInvalidUserId: 'Введите корректный User ID',
    toastProfileLoaded: 'Профиль загружен',
    toastSelectBadge: 'Выберите бейдж',
    toastBadgesSaved: 'Бейджи сохранены',
    reasonGroupChat: 'Чат и общение',
    reasonGroupSafety: 'Безопасность и скам',
    reasonGroupContent: 'Нарушения контента',
    reasonGroupPlatform: 'Целостность платформы',
    reasonGroupIp: 'Интеллектуальная собственность',
    reasonGroupAccount: 'Действия с аккаунтом',
  },
};

let currentPopupLocale = 'en';

function detectPopupLocale() {
  const uiLang = (chrome.i18n && chrome.i18n.getUILanguage ? chrome.i18n.getUILanguage() : navigator.language) || 'en';
  return uiLang.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

function t(key) {
  const dict = POPUP_TRANSLATIONS[currentPopupLocale] || POPUP_TRANSLATIONS.en;
  return dict[key] || POPUP_TRANSLATIONS.en[key] || key;
}

function applyPopupI18n() {
  document.querySelectorAll('[data-i18n]').forEach(function (element) {
    element.textContent = t(element.getAttribute('data-i18n'));
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (element) {
    element.setAttribute('placeholder', t(element.getAttribute('data-i18n-placeholder')));
  });

  document.querySelectorAll('[data-i18n-title]').forEach(function (element) {
    element.setAttribute('title', t(element.getAttribute('data-i18n-title')));
  });

  document.querySelectorAll('[data-i18n-aria]').forEach(function (element) {
    element.setAttribute('aria-label', t(element.getAttribute('data-i18n-aria')));
  });

  document.documentElement.lang = currentPopupLocale;
  document.title = t('extensionName');

  document.querySelectorAll('.lang-btn').forEach(function (button) {
    button.classList.toggle('active', button.getAttribute('data-locale') === currentPopupLocale);
  });
}

function setPopupLocale(locale, callback) {
  if (!POPUP_TRANSLATIONS[locale]) {
    locale = 'en';
  }

  currentPopupLocale = locale;
  chrome.storage.sync.set({ popupLocale: locale }, function () {
    applyPopupI18n();
    if (callback) {
      callback();
    }
  });
}

function initPopupLocale(callback) {
  chrome.storage.sync.get(['popupLocale'], function (data) {
    currentPopupLocale = data.popupLocale || detectPopupLocale();
    applyPopupI18n();
    if (callback) {
      callback();
    }
  });
}
