function formatRobux(robuxValue) {
  const numericValue = Number(robuxValue) || 0;
  let formattedValue;

  // Преобразование чисел в формат с сокращениями
  if (numericValue >= 1000000000000) {
    formattedValue = (numericValue / 1000000000000).toFixed(1).replace(/\.0$/, "") + "T"; // Триллионы
  } else if (numericValue >= 1000000000) {
    formattedValue = (numericValue / 1000000000).toFixed(1).replace(/\.0$/, "") + "B"; // Миллиарды
  } else if (numericValue >= 1000000) {
    formattedValue = (numericValue / 1000000).toFixed(1).replace(/\.0$/, "") + "M"; // Миллионы
  } else if (numericValue >= 10000) {
    const valueInK = numericValue / 1000;
    formattedValue = valueInK.toFixed(valueInK % 1 === 0 ? 0 : 1) + "K";
  } else {
    formattedValue = addComma(String(numericValue));
  }

  // Добавление знака '+' после каждой буквы
  let result = '';
  for (let i = 0; i < formattedValue.length; i++) {
    result += formattedValue[i];
    if (/[a-zA-Z]/.test(formattedValue[i])) { // Если это буква (K, M, B, T)
      result += "+"; // Добавляем знак "+"
    }
  }

  return result;
}

  // Функция для перезагрузки активной вкладки
  function reloadActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.reload(tabs[0].id);
      }
    });
  }

// Функция для добавления запятой после каждых трех цифр
function addComma(numberString) {
  let result = '';
  let count = 0;

  // Идем с конца строки и добавляем запятую через каждые 3 цифры
  for (let i = numberString.length - 1; i >= 0; i--) {
    result = numberString[i] + result;
    count++;

    // Если прошло 3 цифры и мы не на самом начале, добавляем запятую
    if (count % 3 === 0 && i !== 0) {
      result = ',' + result;
    }
  }

  return result;
}

(function injectRobuxMaskStyles() {
  if (document.getElementById("rbx-changer-robux-mask")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "rbx-changer-robux-mask";
  style.textContent =
    "html.rbx-changer-has-custom-robux:not(.rbx-changer-robux-ready) #nav-robux-amount," +
    "html.rbx-changer-has-custom-robux:not(.rbx-changer-robux-ready) #nav-robux-balance {" +
    "visibility: hidden !important;" +
    "}";
  (document.head || document.documentElement).appendChild(style);
})();


let badgeUpdateTimer = null;
let robuxUpdateTimer = null;
let extensionBootstrapped = false;
let lastPathname = "";
let cachedRobuxFormatted = null;
let customRobuxDisplayEnabled = true;
let promoSimulationEnabled = false;
let cachedProfileBadges = {};
let profileBadgesCacheLoaded = false;
let profileNameObserver = null;
let observedNameContainer = null;
let fakeBanUpdateTimer = null;
let cachedFakeBanSettings = null;
let fakeBanEnabled = false;
let fakeBanNavigationGuardInstalled = false;
let fakeBanOverlayDelegationInstalled = false;
let fakeBanMutationTimer = null;
let cachedLoggedInUsername = null;
let promoPageCheckTimer = null;
let cachedFakeBanRenderKey = "";
const FAKE_BAN_APPEALS_PATH = "/violations-and-appeals";
const FAKE_BAN_ALLOWED_PATHS = [
  /^\/violations-and-appeals(?:\/|$)/i,
  /^\/report-appeals(?:\/|$)/i,
];
const FAKE_BAN_CONTENT_SELECTORS = [
  "#content",
  '[data-testid="page-content"]',
  '[data-testid="homepage-logged-in"]',
  ".game-home-page-container",
  ".profile-platform-container",
  "#groups-root",
  "footer",
  '[data-testid="footer"]',
];
const FAKE_BAN_TOP_BAR_SELECTORS = [
  '[data-testid="navigation-container"]',
  '[data-testid="header"]',
  "#header",
  "#chrome-header",
  ".rbx-navbar",
  "#navigation",
];
const FAKE_BAN_SIDEBAR_SELECTORS = [
  '[data-testid="navigation-menu"]',
  '[data-testid="left-navigation"]',
  '[data-testid="nav-sidebar"]',
  "#nav-sidebar",
  "aside",
  "#navigation",
  "nav",
];

const DEFAULT_FAKE_BAN_REVIEW_DATE = "April 21, 2022 at 3:26 PM";
const DEFAULT_FAKE_BAN_EVIDENCE_ID = "6e34684c-cb91-5bd4-beb6-c391d0da6098";
const FAKE_BAN_DELETED_USERNAME_TEXT = "Account Deleted";
const FAKE_BAN_USERNAME_SELECTORS = [
  '[data-testid="navigation-user-display-name"]',
  '[data-testid="account-switcher-text"]',
  "#navigation-user-name",
  "#nav-username",
];
let extensionShutdown = false;
let extensionIntervalId = null;
let domMutationObserver = null;

function isExtensionContextValid() {
  try {
    return !extensionShutdown && Boolean(chrome.runtime && chrome.runtime.id);
  } catch (error) {
    return false;
  }
}

function shutdownExtension() {
  if (extensionShutdown) {
    return;
  }

  extensionShutdown = true;
  clearTimeout(robuxUpdateTimer);
  clearTimeout(badgeUpdateTimer);
  clearTimeout(fakeBanUpdateTimer);
  clearTimeout(fakeBanMutationTimer);
  clearTimeout(promoPageCheckTimer);
  robuxUpdateTimer = null;
  badgeUpdateTimer = null;
  fakeBanUpdateTimer = null;
  fakeBanMutationTimer = null;
  promoPageCheckTimer = null;

  if (extensionIntervalId != null) {
    clearInterval(extensionIntervalId);
    extensionIntervalId = null;
  }

  if (domMutationObserver) {
    domMutationObserver.disconnect();
    domMutationObserver = null;
  }

  if (profileNameObserver) {
    profileNameObserver.disconnect();
    profileNameObserver = null;
  }
}

function handleExtensionError(error) {
  const message = error && error.message ? error.message : String(error || "");
  if (message.includes("Extension context invalidated")) {
    shutdownExtension();
    return true;
  }

  return false;
}

function safeStorageGet(area, keys, callback) {
  if (!isExtensionContextValid()) {
    shutdownExtension();
    return;
  }

  try {
    const storage = area === "local" ? chrome.storage.local : chrome.storage.sync;
    storage.get(keys, function (result) {
      if (!isExtensionContextValid()) {
        shutdownExtension();
        return;
      }

      if (chrome.runtime.lastError && handleExtensionError(chrome.runtime.lastError)) {
        return;
      }

      callback(result);
    });
  } catch (error) {
    handleExtensionError(error);
  }
}

function safeStorageSet(area, items, callback) {
  if (!isExtensionContextValid()) {
    shutdownExtension();
    return;
  }

  try {
    const storage = area === "local" ? chrome.storage.local : chrome.storage.sync;
    storage.set(items, function () {
      if (!isExtensionContextValid()) {
        shutdownExtension();
        return;
      }

      if (chrome.runtime.lastError && handleExtensionError(chrome.runtime.lastError)) {
        return;
      }

      if (callback) {
        callback();
      }
    });
  } catch (error) {
    handleExtensionError(error);
  }
}

function safeRuntimeGetURL(path) {
  try {
    if (!isExtensionContextValid()) {
      return "";
    }

    return chrome.runtime.getURL(path);
  } catch (error) {
    handleExtensionError(error);
    return "";
  }
}

function isTopFrame() {
  try {
    return window.self === window.top;
  } catch (error) {
    return false;
  }
}

function getLocationPathname() {
  try {
    return window.location && window.location.pathname != null
      ? String(window.location.pathname)
      : "";
  } catch (error) {
    return "";
  }
}

function getLocationSearch() {
  try {
    return window.location && window.location.search != null
      ? String(window.location.search)
      : "";
  } catch (error) {
    return "";
  }
}

function getLocationHref() {
  try {
    return window.location && window.location.href != null
      ? String(window.location.href)
      : "";
  } catch (error) {
    return "";
  }
}

lastPathname = getLocationPathname();

function isUserProfilePage() {
  return !!(
    document.querySelector('.profile-platform-container[data-profile-type="User"]') ||
    document.querySelector(".user-profile-header-info") ||
    document.getElementById("profile-header-title-container-name") ||
    /\/users\/\d+/.test(getLocationPathname())
  );
}

function getProfileUserId() {
  const profileContainer = document.querySelector(
    '.profile-platform-container[data-profile-type="User"]'
  );

  if (profileContainer) {
    const profileId = profileContainer.getAttribute("data-profile-id");
    if (profileId) {
      return profileId.trim();
    }
  }

  const pathMatch = getLocationPathname().match(/\/users\/(\d+)/);
  if (pathMatch) {
    return pathMatch[1];
  }

  const queryMatch = getLocationSearch().match(/[?&]userId=(\d+)/i);
  if (queryMatch) {
    return queryMatch[1];
  }

  return null;
}

function isElementVisible(element) {
  if (!element) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function getProfileNameElement() {
  const selectors = [
    "#profile-header-title-container-name",
    ".user-profile-header-info #profile-header-title-container-name",
    ".user-profile-header-info span.text-heading-large",
    ".user-profile-header span.text-heading-large",
  ];

  const seen = new Set();

  for (let i = 0; i < selectors.length; i += 1) {
    const matches = document.querySelectorAll(selectors[i]);

    for (let j = 0; j < matches.length; j += 1) {
      const element = matches[j];
      if (seen.has(element)) {
        continue;
      }

      seen.add(element);

      if (isElementVisible(element)) {
        return element;
      }
    }
  }

  return document.getElementById("profile-header-title-container-name") ||
    document.querySelector(".user-profile-header-info span.text-heading-large");
}

function getProfileNameRow(nameElement) {
  if (!nameElement) {
    return null;
  }

  return nameElement.parentElement;
}

function markRobuxReady() {
  document.documentElement.classList.add("rbx-changer-robux-ready");
}

function setCustomRobuxMode(enabled) {
  if (enabled) {
    document.documentElement.classList.add("rbx-changer-has-custom-robux");
    return;
  }

  document.documentElement.classList.remove("rbx-changer-has-custom-robux");
  markRobuxReady();
}

function persistRobuxCache(robuxValue, formattedValue) {
  cachedRobuxFormatted = formattedValue;
  safeStorageSet("local", {
    robuxValue: robuxValue,
    robuxFormatted: formattedValue,
  });
}

function refreshRobuxCacheFromStorage(syncData, callback) {
  const syncValue = syncData && syncData.robuxValue != null && syncData.robuxValue !== ""
    ? syncData.robuxValue
    : null;

  safeStorageGet("local", ["robuxFormatted", "robuxValue"], function (localData) {
    if (localData.robuxFormatted != null && localData.robuxFormatted !== "") {
      cachedRobuxFormatted = localData.robuxFormatted;
      if (callback) {
        callback(cachedRobuxFormatted, localData.robuxValue || syncValue);
      }
      return;
    }

    if (localData.robuxValue != null && localData.robuxValue !== "") {
      cachedRobuxFormatted = formatRobux(localData.robuxValue);
      if (callback) {
        callback(cachedRobuxFormatted, localData.robuxValue);
      }
      return;
    }

    if (syncValue != null) {
      cachedRobuxFormatted = formatRobux(syncValue);
      if (callback) {
        callback(cachedRobuxFormatted, syncValue);
      }
      return;
    }

    if (callback) {
      callback(null, null);
    }
  });
}

function applyRobuxToNavbar() {
  if (!customRobuxDisplayEnabled || fakeBanEnabled || !cachedRobuxFormatted) {
    return;
  }

  setCustomRobuxMode(true);
  syncRobuxFromCache();
  markRobuxReady();
}

function syncRobuxFromCache() {
  if (fakeBanEnabled) {
    applyFakeBanNavbar();
    return;
  }

  if (!customRobuxDisplayEnabled || !cachedRobuxFormatted) {
    return;
  }

  try {
    const amountElement = document.getElementById("nav-robux-amount");
    if (amountElement && amountElement.isConnected) {
      if (amountElement.textContent !== cachedRobuxFormatted) {
        amountElement.textContent = cachedRobuxFormatted;
      }
    }

    const balanceElement = document.getElementById("nav-robux-balance");
    if (balanceElement && balanceElement.isConnected) {
      const balanceText = cachedRobuxFormatted + " Robux";
      if (balanceElement.textContent !== balanceText) {
        balanceElement.textContent = balanceText;
      }
    }
  } catch (error) {
    // Ignore transient DOM errors while Roblox re-renders the navbar.
  }
}

function applyRobuxToDom(formattedValue) {
  cachedRobuxFormatted = formattedValue;
  applyRobuxToNavbar();
}

function updateRobuxDisplay() {
  if (!isExtensionContextValid()) {
    shutdownExtension();
    return;
  }

  if (fakeBanEnabled) {
    applyFakeBanNavbar();
    return;
  }

  safeStorageGet("sync", ["robuxValue", "customRobuxEnabled"], function (syncData) {
    customRobuxDisplayEnabled = syncData.customRobuxEnabled !== false;

    refreshRobuxCacheFromStorage(syncData, function (formattedValue) {
      if (!customRobuxDisplayEnabled) {
        setCustomRobuxMode(false);
        return;
      }

      if (!formattedValue) {
        setCustomRobuxMode(false);
        return;
      }

      applyRobuxToNavbar();
    });
  });
}

function scheduleRobuxUpdate(delay) {
  if (extensionShutdown) {
    return;
  }

  if (
    customRobuxDisplayEnabled &&
    cachedRobuxFormatted &&
    document.documentElement.classList.contains("rbx-changer-has-custom-robux")
  ) {
    syncRobuxFromCache();
  }

  clearTimeout(robuxUpdateTimer);
  robuxUpdateTimer = setTimeout(updateRobuxDisplay, delay || 100);
}

function ensureProfileBadgeStyles() {
  if (document.getElementById("rbx-changer-badge-styles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "rbx-changer-badge-styles";
  style.textContent = `
    .user-profile-header-info .items-center.gap-xsmall.flex,
    .user-profile-header .items-center.gap-xsmall.flex {
      overflow: visible !important;
    }

    #profile-header-title-container-name + .rbx-changer-badge,
    .items-center.gap-xsmall.flex .rbx-changer-badge,
    .user-profile-header-info .rbx-changer-badge {
      flex-shrink: 0 !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      visibility: visible !important;
      opacity: 1 !important;
      pointer-events: auto;
    }

    .rbx-changer-badge.rbx-changer-badge-verified,
    .rbx-changer-badge.profile-verified-badge-icon {
      width: 28px;
      height: 28px;
      min-width: 28px;
      margin: 0;
    }

    .rbx-changer-badge.rbx-changer-badge-verified svg,
    .rbx-changer-badge.profile-verified-badge-icon {
      width: 28px;
      height: 28px;
      display: block;
    }

    .rbx-changer-badge.icon-regular-roblox-plus {
      width: 28px;
      height: 28px;
      min-width: 28px;
    }
  `;
  document.head.appendChild(style);
}

function getExpectedBadgeTypeFromLegacy(settings) {
  if (!settings || settings.noBadges) {
    return null;
  }

  if (settings.verified) {
    return "verified";
  }

  if (settings.robloxPlus) {
    return "robloxPlus";
  }

  return null;
}

function refreshProfileBadgesCache(callback) {
  safeStorageGet("sync", null, function (data) {
    const merged = Object.assign({}, data.profileBadges || {});

    Object.keys(data).forEach(function (key) {
      if (!/^\d+$/.test(key)) {
        return;
      }

      const legacyType = getExpectedBadgeTypeFromLegacy(data[key]);
      if (legacyType && !merged[key]) {
        merged[key] = legacyType;
      }
    });

    cachedProfileBadges = merged;
    profileBadgesCacheLoaded = true;

    if (callback) {
      callback();
    }
  });
}

function getCachedProfileBadgeType(userId) {
  if (!userId) {
    return null;
  }

  const storedType = cachedProfileBadges[userId];

  if (storedType === "none" || storedType === "noBadges" || storedType === "premium") {
    return null;
  }

  if (storedType === "verified" || storedType === "robloxPlus") {
    return storedType;
  }

  return null;
}

function readProfileBadgeType(userId, callback) {
  if (profileBadgesCacheLoaded) {
    callback(getCachedProfileBadgeType(userId));
    return;
  }

  refreshProfileBadgesCache(function () {
    callback(getCachedProfileBadgeType(userId));
  });
}

function getBadgeNextToName(nameElement) {
  if (!nameElement) {
    return null;
  }

  const next = nameElement.nextElementSibling;
  if (next && next.hasAttribute("data-rbx-changer-badge")) {
    return next;
  }

  return null;
}

function removeCustomBadges(nameElement) {
  if (!nameElement || !nameElement.parentElement) {
    return;
  }

  nameElement.parentElement.querySelectorAll("[data-rbx-changer-badge]").forEach(function (badge) {
    badge.remove();
  });
}

function createBadgeElement(badgeType) {
  if (badgeType === "verified") {
    return createVerifiedBadge();
  }

  if (badgeType === "robloxPlus") {
    return createRobloxPlusBadge();
  }

  return null;
}

function applyProfileBadge(nameElement, badgeType) {
  const nameRow = getProfileNameRow(nameElement);
  removeCustomBadges(nameElement);

  if (!badgeType || !nameRow) {
    return;
  }

  const badge = createBadgeElement(badgeType);
  if (badge) {
    nameElement.insertAdjacentElement("afterend", badge);
  }
}

function attachProfileNameObserver(nameElement) {
  const container =
    getProfileNameRow(nameElement) ||
    document.querySelector(".user-profile-header-info") ||
    document.querySelector(".user-profile-header");

  if (!container) {
    return;
  }

  if (container === observedNameContainer && profileNameObserver) {
    return;
  }

  if (profileNameObserver) {
    profileNameObserver.disconnect();
  }

  observedNameContainer = container;
  profileNameObserver = new MutationObserver(function () {
    scheduleProfileBadgeUpdate(30);
  });

  profileNameObserver.observe(container, {
    childList: true,
    subtree: true,
  });
}

function resetProfileNameObserver() {
  if (profileNameObserver) {
    profileNameObserver.disconnect();
  }

  profileNameObserver = null;
  observedNameContainer = null;
}

function syncProfileBadge() {
  if (!isUserProfilePage()) {
    return;
  }

  const userId = getProfileUserId();
  const nameElement = getProfileNameElement();

  if (!userId || !nameElement) {
    return;
  }

  ensureProfileBadgeStyles();
  attachProfileNameObserver(nameElement);

  const applyBadgeForType = function (badgeType) {
    const currentName = getProfileNameElement();
    const currentUserId = getProfileUserId();

    if (!currentName || currentUserId !== userId) {
      return;
    }

    const existingBadge = getBadgeNextToName(currentName);
    const existingType = existingBadge
      ? existingBadge.getAttribute("data-rbx-changer-badge")
      : null;

    if (!badgeType) {
      if (existingBadge) {
        existingBadge.remove();
      }
      return;
    }

    if (
      existingType === badgeType &&
      existingBadge &&
      existingBadge.isConnected &&
      !(badgeType === "robloxPlus" && existingBadge.tagName !== "SPAN")
    ) {
      return;
    }

    applyProfileBadge(currentName, badgeType);
  };

  if (profileBadgesCacheLoaded) {
    applyBadgeForType(getCachedProfileBadgeType(userId));
    return;
  }

  readProfileBadgeType(userId, applyBadgeForType);
}

function createVerifiedBadge() {
  const verifiedIcon = document.createElement("span");
  verifiedIcon.className = "rbx-changer-badge rbx-changer-badge-verified";
  verifiedIcon.setAttribute("data-rbx-changer-badge", "verified");
  verifiedIcon.setAttribute("role", "presentation");
  verifiedIcon.title = "Verified";
  verifiedIcon.setAttribute("aria-label", "Verified");
  verifiedIcon.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">' +
    '<g clip-path="url(#rbx-verified-clip)">' +
    '<rect x="5.88818" width="22.89" height="22.89" transform="rotate(15 5.88818 0)" fill="#0066FF"></rect>' +
    '<path fill-rule="evenodd" clip-rule="evenodd" d="M20.543 8.7508L20.549 8.7568C21.15 9.3578 21.15 10.3318 20.549 10.9328L11.817 19.6648L7.45 15.2968C6.85 14.6958 6.85 13.7218 7.45 13.1218L7.457 13.1148C8.058 12.5138 9.031 12.5138 9.633 13.1148L11.817 15.2998L18.367 8.7508C18.968 8.1498 19.942 8.1498 20.543 8.7508Z" fill="white"></path>' +
    "</g>" +
    '<defs><clipPath id="rbx-verified-clip"><rect width="28" height="28" fill="white"></rect></clipPath></defs>' +
    "</svg>";
  return verifiedIcon;
}

function createRobloxPlusBadge() {
  const robloxPlusIcon = document.createElement("span");
  robloxPlusIcon.className =
    "rbx-changer-badge grow-0 shrink-0 basis-auto icon icon-regular-roblox-plus size-[var(--icon-size-large)] content-system-contrast";
  robloxPlusIcon.setAttribute("data-rbx-changer-badge", "robloxPlus");
  robloxPlusIcon.setAttribute("role", "presentation");
  robloxPlusIcon.setAttribute("aria-label", "Roblox Plus subscriber");
  robloxPlusIcon.title = "Roblox Plus subscriber";
  return robloxPlusIcon;
}

function scheduleProfileBadgeUpdate(delay) {
  if (extensionShutdown) {
    return;
  }

  clearTimeout(badgeUpdateTimer);
  badgeUpdateTimer = setTimeout(syncProfileBadge, delay || 150);
}

function waitForProfileHeaderAndUpdate(attemptsLeft) {
  if (getProfileNameElement()) {
    syncProfileBadge();
    return;
  }

  if (attemptsLeft <= 0) {
    return;
  }

  setTimeout(function () {
    waitForProfileHeaderAndUpdate(attemptsLeft - 1);
  }, 250);
}

function escapeFakeBanHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatFakeBanDisplayDate(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "string" && /[a-zA-Z]/.test(value) && !value.includes("T")) {
    return value;
  }

  const date = new Date(value);
  if (isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getFakeBanDurationLabel(days) {
  const duration = Number(days) || 0;
  const labels = {
    1: "1 Day Ban",
    3: "3 Day Ban",
    7: "7 Day Ban",
    14: "14 Day Ban",
    183: "6 Month Ban",
    365: "1 Year Ban",
  };

  return labels[duration] || duration + " Day Ban";
}

function buildFakeBanDialogHtml(settings) {
  const isDeleted = settings.type === "deleted";
  const title = "Banned";
  const iconClass = "icon-regular-circle-slash";
  const intro = isDeleted
    ? "Your account has been permanently deleted."
    : "We banned your account because of repeated or serious rule-breaking.";
  const reason = escapeFakeBanHtml(settings.reason || "Other");
  const moderatorNote = escapeFakeBanHtml(settings.moderatorNote || "");
  const banDate = escapeFakeBanHtml(formatFakeBanDisplayDate(settings.banDate));
  const unbanDate = escapeFakeBanHtml(formatFakeBanDisplayDate(settings.unbanDate));
  const reviewDate = escapeFakeBanHtml(
    formatFakeBanDisplayDate(settings.reviewDate || settings.banDate)
  );
  const durationLabel = escapeFakeBanHtml(getFakeBanDurationLabel(settings.duration));
  const evidenceId = escapeFakeBanHtml(settings.evidenceId || DEFAULT_FAKE_BAN_EVIDENCE_ID);
  const hideReviewedActivity = !!settings.hideReviewedActivity;
  const banDatesBlock = isDeleted
    ? '<div class="flex flex-col"><span class="text-title-medium">Ban date:</span>' +
      '<p class="text-body-medium" style="word-break:break-word;white-space:normal;">' +
      banDate +
      "</p></div>"
    : '<div class="flex flex-col"><span class="text-title-medium">Ban started:</span>' +
      '<p class="text-body-medium" style="word-break:break-word;white-space:normal;">' +
      banDate +
      "</p></div>" +
      '<div class="flex flex-col"><span class="text-title-medium">Ban ends:</span>' +
      '<p class="text-body-medium" style="word-break:break-word;white-space:normal;">' +
      unbanDate +
      "</p></div>";

  const reviewedEvidenceBlock = hideReviewedActivity
    ? ""
    : '<div><div class="flex flex-col gap-medium" data-testid="reviewed-evidence-container">' +
      '<span class="text-title-large">Latest activity we reviewed</span>' +
      '<div class="flex flex-col gap-xsmall">' +
      '<div class="padding-large bg-shift-200 radius-medium">' +
      '<div><div class="flex flex-col gap-small" data-testid="simple-evidence">' +
      '<div class="flex flex-col"><span class="text-title-medium">Review date:</span>' +
      '<p class="text-body-medium" style="word-break:break-word;white-space:normal;">' +
      reviewDate +
      "</p></div>" +
      '<div class="rbx-changer-fake-ban-more-content flex flex-col gap-small" data-testid="expanded-evidence" hidden>' +
      '<div class="flex flex-col"><span class="text-title-medium">Ban date:</span>' +
      '<p class="text-body-medium">' +
      banDate +
      "</p></div>" +
      (!isDeleted
        ? '<div class="flex flex-col"><span class="text-title-medium">Ban ends:</span>' +
          '<p class="text-body-medium">' +
          unbanDate +
          "</p></div>" +
          '<div class="flex flex-col"><span class="text-title-medium">Duration:</span>' +
          '<p class="text-body-medium">' +
          durationLabel +
          "</p></div>"
        : "") +
      '<div class="flex flex-col"><span class="text-title-medium">Reason:</span>' +
      '<p class="text-body-medium">' +
      reason +
      "</p></div>" +
      '<div class="flex flex-col"><span class="text-title-medium">Moderator note:</span>' +
      '<p class="text-body-medium" style="white-space:pre-line;">' +
      moderatorNote +
      "</p></div>" +
      "</div>" +
      '<button type="button" data-testid="view-more-button" class="rbx-changer-fake-ban-btn rbx-changer-fake-ban-btn-secondary rbx-changer-fake-ban-view-more">' +
      '<span class="rbx-changer-fake-ban-view-more-label">View more</span>' +
      "</button>" +
      "</div></div></div>" +
      '<span class="text-caption-medium content-muted">' +
      evidenceId +
      "</span>" +
      "</div></div></div>";

  return (
    '<div role="dialog" aria-labelledby="rbx-changer-fake-ban-title" data-state="open" class="relative radius-large bg-surface-100 stroke-muted stroke-standard foundation-web-dialog-content shadow-transient-high width-full rbx-changer-fake-ban-dialog [&amp;_p]:margin-none [&amp;_h2]:margin-none" data-size="Large" tabindex="-1" style="pointer-events:auto;">' +
    '<div class="padding-x-xlarge padding-top-xlarge padding-bottom-xlarge flex flex-col gap-large rbx-changer-fake-ban-dialog-body">' +
    '<h2 id="rbx-changer-fake-ban-title" class="shrink-0">' +
    '<div data-testid="not-approved-dialog-header">' +
    '<div class="flex justify-between items-center gap-medium">' +
    '<div class="flex gap-small items-center padding-y-medium">' +
    '<span role="presentation" class="grow-0 shrink-0 basis-auto icon ' +
    iconClass +
    ' size-[var(--icon-size-large)] content-system-alert"></span>' +
    '<span class="text-heading-small">' +
    title +
    "</span>" +
    "</div>" +
    '<div class="rbx-changer-fake-ban-menu-wrap">' +
    '<button type="button" class="rbx-changer-fake-ban-menu-btn" data-testid="fake-ban-menu-button" aria-label="Open menu" aria-haspopup="menu" aria-expanded="false">' +
    '<svg class="rbx-changer-fake-ban-menu-icon" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">' +
    '<circle cx="10" cy="4.5" r="1.6"></circle><circle cx="10" cy="10" r="1.6"></circle><circle cx="10" cy="15.5" r="1.6"></circle>' +
    "</svg></button>" +
    '<div class="rbx-changer-fake-ban-menu-dropdown" data-testid="fake-ban-menu-dropdown" role="menu" hidden>' +
    '<button type="button" class="rbx-changer-fake-ban-menu-item" data-testid="fake-ban-logout-button" role="menuitem">Log Out</button>' +
    "</div></div>" +
    "</div>" +
    "</div>" +
    "</h2>" +
    '<div class="grow-1 scroll-y">' +
    '<div class="flex flex-col gap-xlarge">' +
    "<div><span class=\"text-body-medium\">" +
    intro +
    "</span></div>" +
    '<div><div class="flex flex-col gap-medium" data-testid="what-happened">' +
    '<span class="text-title-large">What happened</span>' +
    '<div class="padding-large bg-shift-200 radius-medium flex flex-col gap-small">' +
    banDatesBlock +
    '<div class="flex flex-col"><span class="text-title-medium">Reason:</span>' +
    '<p class="text-body-medium" style="word-break:break-word;white-space:normal;">' +
    reason +
    "</p></div>" +
    '<div class="flex flex-col"><span class="text-title-medium">Moderator note:</span>' +
    '<p class="text-body-medium" style="word-break:break-word;white-space:pre-line;">' +
    moderatorNote +
    "</p></div>" +
    "</div></div></div>" +
    reviewedEvidenceBlock +
    "</div>" +
    '<div style="position:sticky;bottom:-1px;left:0;height:40px;background:linear-gradient(transparent 0%,rgb(25,26,31) 100%);"></div>' +
    "</div>" +
    '<div class="shrink-0 rbx-changer-fake-ban-footer">' +
    '<div class="flex w-full justify-end items-center">' +
    '<button type="button" data-testid="appeals-button" class="rbx-changer-fake-ban-btn rbx-changer-fake-ban-btn-primary">' +
    "Report a mistake" +
    "</button>" +
    "</div></div>" +
    "</div></div>"
  );
}

function buildFakeBanOverlayHtml(settings) {
  return (
    '<div class="rbx-changer-fake-ban-backdrop" aria-hidden="true"></div>' +
    '<div class="rbx-changer-fake-ban-modal-shell">' +
    buildFakeBanDialogHtml(settings) +
    "</div>"
  );
}

function ensureFakeBanStyles() {
  let style = document.getElementById("rbx-changer-fake-ban-styles");
  if (!style) {
    style = document.createElement("style");
    style.id = "rbx-changer-fake-ban-styles";
    (document.head || document.documentElement).appendChild(style);
  }

  style.textContent =
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content body{" +
    "overflow:hidden!important;}" +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content #content," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content [data-testid='page-content']," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content [data-testid='homepage-logged-in']," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content .game-home-page-container," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content .profile-platform-container," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content #groups-root," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content footer," +
    "html.rbx-changer-fake-ban-active.rbx-changer-fake-ban-block-content [data-testid='footer']{" +
    "display:none!important;visibility:hidden!important;pointer-events:none!important;}" +
    ".rbx-changer-fake-ban-hidden-content{display:none!important;}" +
    "#rbx-changer-fake-ban-overlay{position:fixed!important;inset:0!important;" +
    "z-index:2147483647!important;display:flex!important;align-items:center!important;" +
    "justify-content:center!important;padding:24px 16px!important;box-sizing:border-box!important;" +
    "overflow-y:auto!important;pointer-events:auto!important;margin:0!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-backdrop{position:absolute!important;" +
    "inset:0!important;background:rgba(0,0,0,.72)!important;pointer-events:none!important;" +
    "z-index:0!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-modal-shell{width:100%!important;" +
    "max-width:720px!important;margin:0 auto!important;position:relative!important;" +
    "z-index:1!important;pointer-events:auto!important;display:block!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-dialog," +
    "#rbx-changer-fake-ban-overlay .foundation-web-dialog-content{max-width:720px!important;" +
    "width:100%!important;max-height:min(85vh,calc(100vh - 48px))!important;" +
    "height:auto!important;margin:0 auto!important;background:#191a1f!important;" +
    "border:1px solid #2b2c31!important;box-shadow:0 16px 48px rgba(0,0,0,.55)!important;" +
    "position:relative!important;inset:auto!important;transform:none!important;" +
    "pointer-events:auto!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-dialog-body{" +
    "height:auto!important;max-height:none!important;display:flex!important;" +
    "flex-direction:column!important;gap:24px!important;}" +
    "#rbx-changer-fake-ban-overlay .bg-shift-200{background:#232428!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-footer{display:flex;width:100%;justify-content:flex-end;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-btn{border:none;border-radius:8px;cursor:pointer;" +
    "font-family:inherit;font-size:14px;line-height:1.2;position:relative;z-index:1;pointer-events:auto;" +
    "transition:background-color .15s ease,color .15s ease;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-btn-secondary{width:100%;margin-top:4px;" +
    "padding:10px 16px;background:#3a3b3f!important;color:#fff!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-btn-secondary:hover{background:#4a4b50!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-btn-primary{padding:10px 20px;" +
    "background:#3d6fee!important;color:#fff!important;font-size:15px;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-btn-primary:hover{background:#355fc9!important;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-wrap{position:relative;flex-shrink:0;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-btn{width:36px;height:36px;border:none;" +
    "border-radius:8px;background:#2c2c2c;color:#fff;display:flex;align-items:center;" +
    "justify-content:center;cursor:pointer;padding:0;transition:background-color .15s ease;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-btn:hover{background:#3a3a3a;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-btn[aria-expanded='true']{background:#3a3a3a;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-dropdown{position:absolute;top:calc(100% + 6px);right:0;" +
    "min-width:168px;background:#272729;border:1px solid #3d3d42;border-radius:8px;padding:6px 0;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.45);z-index:20;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-item{width:100%;text-align:left;" +
    "padding:10px 16px;border:none;background:transparent;color:#fff;font-size:14px;" +
    "cursor:pointer;font-family:inherit;}" +
    "#rbx-changer-fake-ban-overlay .rbx-changer-fake-ban-menu-item:hover{background:#333437;}" +
    "#rbx-changer-fake-ban-overlay [role='presentation'].absolute{display:none!important;}" +
    ".rbx-changer-fake-avatar-slot{background:#fff!important;border-radius:50%!important;" +
    "overflow:hidden!important;position:relative!important;}" +
    ".rbx-changer-fake-avatar-slot.thumbnail-2d,.thumbnail-2d.rbx-changer-fake-avatar-slot{" +
    "display:inline-block!important;}" +
    ".rbx-changer-fake-avatar-slot-injected{display:inline-block!important;width:36px!important;" +
    "height:36px!important;flex:0 0 36px!important;vertical-align:middle!important;}" +
    "a.rbx-changer-fake-avatar-slot{display:inline-flex!important;align-items:center!important;" +
    "justify-content:center!important;width:36px!important;height:36px!important;" +
    "flex:0 0 36px!important;}" +
    ".rbx-changer-fake-avatar-slot img,.rbx-changer-fake-avatar-slot canvas," +
    ".rbx-changer-fake-avatar-slot .thumbnail-2d,.rbx-changer-fake-avatar-slot span{" +
    "opacity:0!important;visibility:hidden!important;}" +
    "img.rbx-changer-fake-avatar-img{object-fit:cover!important;background:#fff!important;" +
    "border-radius:50%!important;opacity:1!important;visibility:visible!important;}" +
    ".rbx-changer-fake-ban-hidden-badge{display:none!important;visibility:hidden!important;}" +
    ".rbx-changer-lang-spinner,.rbx-changer-nav-spinner{display:inline-block;width:18px;height:18px;" +
    "border:2px solid transparent;border-top-color:#fff;border-radius:50%;" +
    "animation:rbx-changer-spin .8s linear infinite;vertical-align:middle;}" +
    ".rbx-changer-lang-spinner{border-top-color:currentColor;}" +
    "@keyframes rbx-changer-spin{to{transform:rotate(360deg);}}";
}

function isFakeBanAllowedPath(pathname) {
  const path = pathname || getLocationPathname();
  return FAKE_BAN_ALLOWED_PATHS.some(function (pattern) {
    return pattern.test(path);
  });
}

function isVerticalSidebarRect(rect) {
  return (
    rect.width >= 40 &&
    rect.width <= 360 &&
    rect.height > 180 &&
    rect.left <= 32 &&
    rect.height > rect.width * 1.1
  );
}

function isHorizontalTopBarRect(rect) {
  return rect.height > 0 && rect.height <= 140 && rect.top <= 12 && rect.width >= rect.height * 1.5;
}

function findFakeBanTopBar() {
  for (let i = 0; i < FAKE_BAN_TOP_BAR_SELECTORS.length; i += 1) {
    const element = document.querySelector(FAKE_BAN_TOP_BAR_SELECTORS[i]);
    if (!element) {
      continue;
    }

    const rect = element.getBoundingClientRect();
    if (isVerticalSidebarRect(rect)) {
      continue;
    }

    if (isHorizontalTopBarRect(rect)) {
      return element;
    }
  }

  return null;
}

function findFakeBanSidebar() {
  for (let i = 0; i < FAKE_BAN_SIDEBAR_SELECTORS.length; i += 1) {
    const element = document.querySelector(FAKE_BAN_SIDEBAR_SELECTORS[i]);
    if (!element) {
      continue;
    }

    if (isVerticalSidebarRect(element.getBoundingClientRect())) {
      return element;
    }
  }

  return null;
}

function getFakeBanNavOffset() {
  const topBar = findFakeBanTopBar();
  if (!topBar) {
    return 56;
  }

  return Math.max(56, Math.round(topBar.getBoundingClientRect().bottom));
}

function isFakeBanProtectedElement(element) {
  if (!element) {
    return true;
  }

  if (element.closest("#rbx-changer-fake-ban-overlay")) {
    return true;
  }

  const topBar = findFakeBanTopBar();
  const sidebar = findFakeBanSidebar();

  if (topBar && topBar.contains(element)) {
    return true;
  }

  if (sidebar && sidebar.contains(element)) {
    return true;
  }

  return false;
}

function getFakeBanSidebarOffset() {
  const sidebar = findFakeBanSidebar();
  if (!sidebar) {
    return 0;
  }

  return Math.round(sidebar.getBoundingClientRect().right);
}

function blockFakeBanPageContent() {
  document.querySelectorAll(".rbx-changer-fake-ban-hidden-content").forEach(function (element) {
    if (isFakeBanProtectedElement(element)) {
      element.classList.remove("rbx-changer-fake-ban-hidden-content");
    }
  });

  FAKE_BAN_CONTENT_SELECTORS.forEach(function (selector) {
    document.querySelectorAll(selector).forEach(function (element) {
      if (element.closest("#rbx-changer-fake-ban-overlay") || isFakeBanProtectedElement(element)) {
        return;
      }

      element.classList.add("rbx-changer-fake-ban-hidden-content");
    });
  });
}

function restoreFakeBanPageContent() {
  document.querySelectorAll(".rbx-changer-fake-ban-hidden-content").forEach(function (element) {
    element.classList.remove("rbx-changer-fake-ban-hidden-content");
  });
}

function updateFakeBanOverlayPosition() {
  // Full-screen overlay; no positional offsets required.
}

function getFakeBanRenderKey(settings) {
  if (!settings) {
    return "";
  }

  return [
    settings.type,
    settings.reason,
    settings.duration,
    settings.moderatorNote,
    settings.banDate,
    settings.unbanDate,
    settings.reviewDate,
    settings.evidenceId,
    settings.hideReviewedActivity ? "1" : "0",
  ].join("|");
}

function installFakeBanOverlayDelegation() {
  if (fakeBanOverlayDelegationInstalled) {
    return;
  }

  fakeBanOverlayDelegationInstalled = true;

  document.addEventListener(
    "click",
    function (event) {
      if (!fakeBanEnabled || extensionShutdown) {
        return;
      }

      const overlay = document.getElementById("rbx-changer-fake-ban-overlay");
      if (!overlay || !overlay.contains(event.target)) {
        return;
      }

      if (event.target.closest('[data-testid="appeals-button"]')) {
        event.preventDefault();
        event.stopPropagation();
        window.location.assign(FAKE_BAN_APPEALS_PATH);
        return;
      }

      if (event.target.closest('[data-testid="view-more-button"]')) {
        event.preventDefault();
        event.stopPropagation();

        const expandedEvidence = overlay.querySelector('[data-testid="expanded-evidence"]');
        const viewMoreLabel = overlay.querySelector(".rbx-changer-fake-ban-view-more-label");
        if (!expandedEvidence) {
          return;
        }

        const isExpanded = !expandedEvidence.hasAttribute("hidden");
        if (isExpanded) {
          expandedEvidence.setAttribute("hidden", "hidden");
          if (viewMoreLabel) {
            viewMoreLabel.textContent = "View more";
          }
          return;
        }

        expandedEvidence.removeAttribute("hidden");
        if (viewMoreLabel) {
          viewMoreLabel.textContent = "View less";
        }
        return;
      }

      if (event.target.closest('[data-testid="fake-ban-menu-button"]')) {
        event.preventDefault();
        event.stopPropagation();

        const menuDropdown = overlay.querySelector('[data-testid="fake-ban-menu-dropdown"]');
        const menuButton = overlay.querySelector('[data-testid="fake-ban-menu-button"]');
        if (!menuDropdown || !menuButton) {
          return;
        }

        if (!menuDropdown.hasAttribute("hidden")) {
          closeFakeBanMenuDropdown(overlay);
          return;
        }

        menuDropdown.removeAttribute("hidden");
        menuButton.setAttribute("aria-expanded", "true");
        return;
      }

      if (event.target.closest('[data-testid="fake-ban-logout-button"]')) {
        event.preventDefault();
        event.stopPropagation();
        closeFakeBanMenuDropdown(overlay);
        window.location.assign("https://www.roblox.com/Logout.aspx");
        return;
      }

      if (
        !event.target.closest(
          '[data-testid="fake-ban-menu-button"], [data-testid="fake-ban-menu-dropdown"]'
        )
      ) {
        closeFakeBanMenuDropdown(overlay);
      }
    },
    true
  );
}

function closeFakeBanMenuDropdown(overlay) {
  if (!overlay) {
    return;
  }

  const menuButton = overlay.querySelector('[data-testid="fake-ban-menu-button"]');
  const menuDropdown = overlay.querySelector('[data-testid="fake-ban-menu-dropdown"]');
  if (!menuButton || !menuDropdown) {
    return;
  }

  menuDropdown.setAttribute("hidden", "hidden");
  menuButton.setAttribute("aria-expanded", "false");
}

function renderFakeBanDialog(forceRender) {
  if (!fakeBanEnabled || !cachedFakeBanSettings || isFakeBanAllowedPath()) {
    return;
  }

  ensureFakeBanStyles();
  installFakeBanOverlayDelegation();

  const renderKey = getFakeBanRenderKey(cachedFakeBanSettings);
  let overlay = document.getElementById("rbx-changer-fake-ban-overlay");

  if (
    overlay &&
    !forceRender &&
    overlay.dataset.rbxChangerRenderKey === renderKey &&
    overlay.isConnected
  ) {
    overlay.style.display = "flex";
    overlay.style.visibility = "visible";
    overlay.style.opacity = "1";
    return;
  }

  const dialogHtml = buildFakeBanOverlayHtml(cachedFakeBanSettings);

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "rbx-changer-fake-ban-overlay";
  }

  if (overlay.parentNode !== document.documentElement) {
    document.documentElement.appendChild(overlay);
  }

  overlay.innerHTML = dialogHtml;
  overlay.dataset.rbxChangerRenderKey = renderKey;
  cachedFakeBanRenderKey = renderKey;
  overlay.style.display = "flex";
  overlay.style.visibility = "visible";
  overlay.style.opacity = "1";
}

function ensureFakeBanOverlayVisible() {
  if (!fakeBanEnabled || !cachedFakeBanSettings || isFakeBanAllowedPath()) {
    return;
  }

  const overlay = document.getElementById("rbx-changer-fake-ban-overlay");
  const renderKey = getFakeBanRenderKey(cachedFakeBanSettings);

  if (!overlay || overlay.dataset.rbxChangerRenderKey !== renderKey) {
    renderFakeBanDialog(false);
    return;
  }

  overlay.style.display = "flex";
  overlay.style.visibility = "visible";
  overlay.style.opacity = "1";
}

function installFakeBanNavigationGuard() {
  if (fakeBanNavigationGuardInstalled) {
    return;
  }

  fakeBanNavigationGuardInstalled = true;

  document.addEventListener(
    "click",
    function (event) {
      if (!fakeBanEnabled || extensionShutdown || isFakeBanAllowedPath()) {
        return;
      }

      if (event.target.closest("#rbx-changer-fake-ban-overlay")) {
        return;
      }

      const link = event.target.closest("a[href]");
      if (!link) {
        return;
      }

      const href = link.getAttribute("href");
      if (!href || href.charAt(0) === "#") {
        return;
      }

      let targetUrl;
      try {
        targetUrl = new URL(href, window.location.origin);
      } catch (error) {
        return;
      }

      if (targetUrl.origin !== window.location.origin) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (!isFakeBanAllowedPath(targetUrl.pathname)) {
        event.preventDefault();
        event.stopPropagation();
        scheduleFakeBanUpdate(0);
      }
    },
    true
  );
}

function installFakeBanHistoryHooks() {
  if (window.__rbxChangerFakeBanHistoryHooked) {
    return;
  }

  window.__rbxChangerFakeBanHistoryHooked = true;

  const originalPushState = history.pushState.bind(history);
  const originalReplaceState = history.replaceState.bind(history);

  history.pushState = function () {
    originalPushState.apply(history, arguments);
    if (fakeBanEnabled) {
      scheduleFakeBanUpdate(0);
    }
  };

  history.replaceState = function () {
    originalReplaceState.apply(history, arguments);
    if (fakeBanEnabled) {
      scheduleFakeBanUpdate(0);
    }
  };
}

function removeFakeBan() {
  document.documentElement.classList.remove(
    "rbx-changer-fake-ban-active",
    "rbx-changer-fake-ban-block-content"
  );

  const overlay = document.getElementById("rbx-changer-fake-ban-overlay");
  if (overlay) {
    overlay.remove();
  }

  cachedFakeBanRenderKey = "";
  restoreFakeBanPageContent();
  restoreFakeBanNavbar();
}

function applyFakeBanRobux() {
  try {
    const amountElement = document.getElementById("nav-robux-amount");
    if (amountElement && amountElement.isConnected && amountElement.textContent !== "?") {
      amountElement.textContent = "?";
    }

    const balanceElement = document.getElementById("nav-robux-balance");
    if (balanceElement && balanceElement.isConnected) {
      const balanceText = "?";
      if (balanceElement.textContent !== balanceText) {
        balanceElement.textContent = balanceText;
      }
    }
  } catch (error) {
    // Ignore transient DOM errors while Roblox re-renders the navbar.
  }
}

function getLoggedInRobloxUserId() {
  const meta = document.querySelector('meta[name="bootstrap-service-userid"]');
  if (meta && meta.content) {
    return String(meta.content).trim();
  }

  const switcherLink = document.querySelector(
    '[data-testid="navigation-account-switcher"] a[href*="/users/"], ' +
      '[data-testid="navigation-account"] a[href*="/users/"], ' +
      '[data-testid="account-switcher"] a[href*="/users/"]'
  );

  if (switcherLink) {
    const match = (switcherLink.getAttribute("href") || "").match(/\/users\/(\d+)/);
    if (match) {
      return match[1];
    }
  }

  const sidebarLink = findSidebarOwnAccountLink();
  if (sidebarLink) {
    const match = (sidebarLink.getAttribute("href") || "").match(/\/users\/(\d+)/);
    if (match) {
      return match[1];
    }
  }

  return null;
}

function getFakeBanSidebarRoot() {
  return (
    findFakeBanSidebar() ||
    document.getElementById("nav-sidebar") ||
    document.querySelector(
      '[data-testid="nav-sidebar"], [data-testid="left-navigation"], [data-testid="navigation-menu"]'
    )
  );
}

function findSidebarOwnAccountLink(sidebar) {
  const sidebarRoot = sidebar || getFakeBanSidebarRoot();

  if (!sidebarRoot) {
    return null;
  }

  const userId = (function () {
    const meta = document.querySelector('meta[name="bootstrap-service-userid"]');
    if (meta && meta.content) {
      return String(meta.content).trim();
    }

    const switcherLink = document.querySelector(
      '[data-testid="navigation-account-switcher"] a[href*="/users/"], ' +
        '[data-testid="navigation-account"] a[href*="/users/"]'
    );

    if (switcherLink) {
      const match = (switcherLink.getAttribute("href") || "").match(/\/users\/(\d+)/);
      if (match) {
        return match[1];
      }
    }

    return null;
  })();

  if (userId) {
    const ownLinks = sidebarRoot.querySelectorAll('a[href*="/users/' + userId + '"]');
    for (let i = 0; i < ownLinks.length; i += 1) {
      if (!isFakeBanExcludedUserLink(ownLinks[i])) {
        return ownLinks[i];
      }
    }
  }

  const homeLink = sidebarRoot.querySelector(
    'a[href="/home"], a[href*="/home"], [data-testid*="home"] a, a[data-testid*="home"]'
  );

  const userLinks = sidebarRoot.querySelectorAll('a[href*="/users/"]');
  for (let i = 0; i < userLinks.length; i += 1) {
    const link = userLinks[i];
    if (isFakeBanExcludedUserLink(link)) {
      continue;
    }

    if (!homeLink) {
      return link;
    }

    if (link.compareDocumentPosition(homeLink) & Node.DOCUMENT_POSITION_FOLLOWING) {
      return link;
    }
  }

  return null;
}

function findSidebarOwnAccountRow() {
  const sidebarLink = findSidebarOwnAccountLink();
  if (!sidebarLink) {
    return null;
  }

  return (
    sidebarLink.closest(
      '[data-testid*="account"], [class*="account-container"], [class*="account-switcher"]'
    ) ||
    sidebarLink.parentElement ||
    sidebarLink
  );
}

function isFakeBanExcludedUserLink(link) {
  if (!link) {
    return true;
  }

  return Boolean(
    link.closest(
      '[data-testid*="friend"], [href*="/friends"], [href*="/users/friends"], ' +
        '[class*="friend"], [data-testid*="people-list"], [data-testid*="recommendation"]'
    )
  );
}

function isFakeBanOwnAccountLink(link) {
  if (!link || !link.isConnected || link.closest("#rbx-changer-fake-ban-overlay")) {
    return false;
  }

  if (isFakeBanExcludedUserLink(link)) {
    return false;
  }

  if (
    link.closest(
      '[data-testid*="account-switcher"], [data-testid="navigation-account"], [data-testid="account-switcher"]'
    )
  ) {
    return true;
  }

  const userId = getLoggedInRobloxUserId();
  if (!userId) {
    return false;
  }

  const href = link.getAttribute("href") || "";
  if (!new RegExp("/users/" + userId + "(?:/|$)").test(href)) {
    return false;
  }

  const sidebar = link.closest(
    "#nav-sidebar, [data-testid='nav-sidebar'], [data-testid='left-navigation'], " +
      "[data-testid='navigation-menu']"
  ) || (getFakeBanSidebarRoot() && getFakeBanSidebarRoot().contains(link) ? getFakeBanSidebarRoot() : null);
  if (sidebar) {
    const sidebarOwnLink = findSidebarOwnAccountLink(sidebar);
    if (sidebarOwnLink && (link === sidebarOwnLink || sidebarOwnLink.contains(link))) {
      return true;
    }

    const homeLink = sidebar.querySelector(
      'a[href="/home"], a[href*="/home"], [data-testid*="home"] a, a[data-testid*="home"]'
    );
    if (homeLink && link.compareDocumentPosition(homeLink) & Node.DOCUMENT_POSITION_PRECEDING) {
      return false;
    }

    return true;
  }

  return Boolean(
    link.closest(
      "#navigation, #header, #chrome-header, [data-testid='header'], " +
        "[data-testid='navigation-container'], nav"
    )
  );
}

function isFakeBanOwnAccountElement(element) {
  if (!element || !element.isConnected) {
    return false;
  }

  if (
    element.closest(
      '[data-testid*="account-switcher"], [data-testid="navigation-account"], [data-testid="account-switcher"]'
    )
  ) {
    return true;
  }

  const sidebarRow = findSidebarOwnAccountRow();
  if (sidebarRow && sidebarRow.contains(element)) {
    return true;
  }

  const link = element.closest('a[href*="/users/"]');
  if (link) {
    return isFakeBanOwnAccountLink(link);
  }

  return false;
}

function findFakeBanOwnAccountNodes() {
  const nodes = [];
  const seen = new Set();

  function add(node) {
    if (!node || !node.isConnected || seen.has(node)) {
      return;
    }

    seen.add(node);
    nodes.push(node);
  }

  document
    .querySelectorAll(
      '[data-testid="navigation-account-switcher"], [data-testid="navigation-account"], ' +
        '[data-testid="account-switcher"], [data-testid*="navigation-user"]'
    )
    .forEach(add);

  const sidebarRow = findSidebarOwnAccountRow();
  if (sidebarRow) {
    add(sidebarRow);
  }

  const sidebarLink = findSidebarOwnAccountLink();
  if (sidebarLink) {
    add(sidebarLink);
  }

  const userId = getLoggedInRobloxUserId();
  if (userId) {
    document.querySelectorAll('a[href*="/users/' + userId + '"]').forEach(function (link) {
      if (isFakeBanOwnAccountLink(link)) {
        add(link);
      }
    });
  }

  return nodes;
}

function isFakeBanAvatarImage(img) {
  if (!img || !isFakeBanOwnAccountElement(img)) {
    return false;
  }

  if (img.closest("#nav-robux, #nav-robux-balance, [href*='robux']")) {
    return false;
  }

  if (img.closest('[href="/home"], [href="/"], .nav-logo, [data-testid*="logo"]')) {
    return false;
  }

  const src = (img.getAttribute("src") || "").toLowerCase();
  if (img.closest(".thumbnail-2d-container")) {
    return true;
  }

  return src.includes("avatarheadshot") || src.includes("/avatar/");
}

function getLoggedInRobloxUsername() {
  if (cachedLoggedInUsername) {
    return cachedLoggedInUsername;
  }

  const deletedElement = document.querySelector("[data-rbx-changer-original-username]");
  if (deletedElement && deletedElement.dataset.rbxChangerOriginalUsername) {
    cachedLoggedInUsername = deletedElement.dataset.rbxChangerOriginalUsername;
    return cachedLoggedInUsername;
  }

  const displayName = document.querySelector('[data-testid="navigation-user-display-name"]');
  if (displayName) {
    const text = (displayName.textContent || "").trim();
    if (text && text !== FAKE_BAN_DELETED_USERNAME_TEXT) {
      cachedLoggedInUsername = text;
      return text;
    }
  }

  const sidebarLink = findSidebarOwnAccountLink();
  if (sidebarLink) {
    const text = (sidebarLink.textContent || "").trim();
    if (text && text !== FAKE_BAN_DELETED_USERNAME_TEXT) {
      cachedLoggedInUsername = text;
      return text;
    }
  }

  for (let i = 0; i < FAKE_BAN_USERNAME_SELECTORS.length; i += 1) {
    const element = document.querySelector(FAKE_BAN_USERNAME_SELECTORS[i]);
    if (!element) {
      continue;
    }

    const text = (element.textContent || "").trim();
    if (text && text !== FAKE_BAN_DELETED_USERNAME_TEXT) {
      cachedLoggedInUsername = text;
      return text;
    }
  }

  return null;
}

function markFakeBanAvatarTarget(target) {
  if (!target || !target.isConnected) {
    return;
  }

  const slot =
    target.closest(".thumbnail-2d-container") ||
    (target.matches && target.matches(".thumbnail-2d") ? target : null) ||
    (target.tagName === "IMG" || target.tagName === "CANVAS" ? target.parentElement : target);

  if (slot) {
    markFakeBanAvatarSlot(slot, true);
  }
}

function applyFakeBanAvatarNearUsername(username) {
  if (!username) {
    return;
  }

  collectFakeBanNavRoots().forEach(function (root) {
    root.querySelectorAll("span, div, a, p").forEach(function (element) {
      if (element.children.length > 0) {
        return;
      }

      if ((element.textContent || "").trim() !== username) {
        return;
      }

      if (!isFakeBanUsernameCandidate(element)) {
        return;
      }

      let searchRoot = element.closest("a, button, [role='button'], li, div") || element.parentElement;
      for (let depth = 0; depth < 6 && searchRoot; depth += 1) {
        searchRoot
          .querySelectorAll(
            ".thumbnail-2d-container, .thumbnail-2d, img[src*='Avatar'], img[src*='avatar'], canvas"
          )
          .forEach(markFakeBanAvatarTarget);
        searchRoot = searchRoot.parentElement;
      }
    });
  });
}

function applyFakeBanDeletedUsernameByText(username) {
  if (!username) {
    return;
  }

  collectFakeBanNavRoots().forEach(function (root) {
    root.querySelectorAll("span, div, a, p").forEach(function (element) {
      if (element.children.length > 0) {
        return;
      }

      if ((element.textContent || "").trim() === username) {
        setFakeBanDeletedUsername(element);
      }
    });
  });
}
function ensureOwnAccountAvatarPlaceholder(accountNode) {
  if (
    accountNode.querySelector(
      ".rbx-changer-fake-avatar-slot, .rbx-changer-fake-avatar-img, .thumbnail-2d-container"
    )
  ) {
    return;
  }

  if (accountNode.querySelector(".rbx-changer-fake-avatar-slot-injected")) {
    return;
  }

  const placeholder = document.createElement("span");
  placeholder.className = "rbx-changer-fake-avatar-slot rbx-changer-fake-avatar-slot-injected";
  placeholder.setAttribute("aria-hidden", "true");
  accountNode.insertBefore(placeholder, accountNode.firstChild);
}

function findSidebarAccountThumbnail() {
  const sidebar = getFakeBanSidebarRoot();
  if (!sidebar) {
    return null;
  }

  const homeLink = sidebar.querySelector('a[href="/home"], a[href*="/home"]');
  const thumbnails = sidebar.querySelectorAll(".thumbnail-2d-container, .thumbnail-2d");

  for (let i = 0; i < thumbnails.length; i += 1) {
    const thumbnail = thumbnails[i];
    const ownerLink = thumbnail.closest("a[href]");

    if (ownerLink && isFakeBanExcludedUserLink(ownerLink)) {
      continue;
    }

    if (homeLink && !(thumbnail.compareDocumentPosition(homeLink) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      continue;
    }

    return thumbnail;
  }

  return thumbnails[0] || sidebar.querySelector('img[src*="Avatar"], img[src*="avatar"]') || null;
}

function getFakeBanHeaderRoot() {
  return (
    findFakeBanTopBar() ||
    document.getElementById("chrome-header") ||
    document.querySelector('[data-testid="header"], [data-testid="navigation-container"]')
  );
}

function applyFakeBanAvatarNearElement(anchor, maxDepth) {
  if (!anchor || !anchor.isConnected) {
    return;
  }

  let searchRoot = anchor.closest("a, button, [role='button'], div") || anchor.parentElement;

  for (let depth = 0; depth < (maxDepth || 8) && searchRoot; depth += 1) {
    searchRoot
      .querySelectorAll(
        ".thumbnail-2d-container, .thumbnail-2d, img[src*='Avatar'], img[src*='avatar'], canvas, img"
      )
      .forEach(function (element) {
        if (
          element.closest(
            "#nav-robux, #nav-robux-balance, [href*='robux'], .nav-logo, [data-testid*='logo'], [href='/']"
          )
        ) {
          return;
        }
        markFakeBanAvatarTarget(element);
      });

    if (searchRoot.parentElement) {
      searchRoot.parentElement
        .querySelectorAll(
          ".thumbnail-2d-container, .thumbnail-2d, img[src*='Avatar'], img[src*='avatar'], canvas, img"
        )
        .forEach(function (element) {
          if (anchor.contains(element)) {
            return;
          }
          if (
            element.closest(
              "#nav-robux, #nav-robux-balance, [href*='robux'], .nav-logo, [data-testid*='logo'], [href='/']"
            )
          ) {
            return;
          }
          markFakeBanAvatarTarget(element);
        });
    }

    searchRoot = searchRoot.parentElement;
  }
}

function applyFakeBanHeaderAvatar() {
  const header = getFakeBanHeaderRoot();
  if (!header) {
    return;
  }

  const displayName = document.querySelector('[data-testid="navigation-user-display-name"]');
  if (displayName) {
    applyFakeBanAvatarNearElement(displayName, 10);
  }

  document
    .querySelectorAll(
      '[data-testid="navigation-account-switcher"], [data-testid="navigation-account"], [data-testid="account-switcher"]'
    )
    .forEach(function (area) {
      area
        .querySelectorAll(
          ".thumbnail-2d-container, .thumbnail-2d, img[src*='Avatar'], img[src*='avatar'], canvas, img"
        )
        .forEach(markFakeBanAvatarTarget);
    });

  const thumbnails = header.querySelectorAll(".thumbnail-2d-container, .thumbnail-2d");
  let rightMost = null;
  let maxRight = 0;

  thumbnails.forEach(function (thumbnail) {
    if (thumbnail.closest('[href*="/friends"], [data-testid*="friend"]')) {
      return;
    }

    const rect = thumbnail.getBoundingClientRect();
    if (rect.width > 0 && rect.right > maxRight) {
      maxRight = rect.right;
      rightMost = thumbnail;
    }
  });

  if (rightMost) {
    markFakeBanAvatarTarget(rightMost);
  }

  const accountArea =
    document.querySelector('[data-testid="navigation-account-switcher"]') ||
    document.querySelector('[data-testid="navigation-account"]') ||
    (displayName && displayName.closest("a, button, [role='button']"));

  if (accountArea && !accountArea.querySelector(".rbx-changer-fake-avatar-slot, .rbx-changer-fake-avatar-img")) {
    ensureOwnAccountAvatarPlaceholder(accountArea);
  }
}

function findTopNavAccountThumbnails() {
  const thumbnails = [];
  const seen = new Set();

  function addThumbnail(thumbnail) {
    if (!thumbnail || !thumbnail.isConnected || seen.has(thumbnail)) {
      return;
    }

    if (thumbnail.closest('[href*="/friends"], [data-testid*="friend"]')) {
      return;
    }

    seen.add(thumbnail);
    thumbnails.push(thumbnail);
  }

  document
    .querySelectorAll(
      '[data-testid="navigation-account-switcher"] .thumbnail-2d-container, ' +
        '[data-testid="navigation-account-switcher"] .thumbnail-2d, ' +
        '[data-testid="navigation-account"] .thumbnail-2d-container, ' +
        '[data-testid="navigation-account"] .thumbnail-2d, ' +
        '[data-testid="account-switcher"] .thumbnail-2d-container, ' +
        '[data-testid="account-switcher"] .thumbnail-2d'
    )
    .forEach(addThumbnail);

  const header = getFakeBanHeaderRoot();
  if (header) {
    header
      .querySelectorAll(
        '[data-testid="navigation-account-switcher"] .thumbnail-2d-container, ' +
          '[data-testid="navigation-account-switcher"] .thumbnail-2d, ' +
          '[data-testid="navigation-account"] .thumbnail-2d-container, ' +
          '[data-testid="navigation-account"] .thumbnail-2d'
      )
      .forEach(addThumbnail);
  }

  const displayName = document.querySelector('[data-testid="navigation-user-display-name"]');
  if (displayName) {
    let parent = displayName.parentElement;
    for (let depth = 0; depth < 8 && parent; depth += 1) {
      parent.querySelectorAll(".thumbnail-2d-container, .thumbnail-2d").forEach(addThumbnail);
      parent = parent.parentElement;
    }
  }

  const userId = getLoggedInRobloxUserId();
  if (userId) {
    document.querySelectorAll('a[href*="/users/' + userId + '"] .thumbnail-2d-container').forEach(function (thumbnail) {
      const link = thumbnail.closest('a[href*="/users/"]');
      if (link && isFakeBanOwnAccountLink(link)) {
        addThumbnail(thumbnail);
      }
    });
  }

  return thumbnails;
}

function processFakeBanAvatarImage(img, force) {
  if (!img || !img.isConnected) {
    return;
  }

  if (!force && !isFakeBanAvatarImage(img)) {
    return;
  }

  if (img.closest("#nav-robux, #nav-robux-balance, [href*='robux']")) {
    return;
  }

  if (img.closest('[href="/home"], [href="/"], .nav-logo, [data-testid*="logo"]')) {
    return;
  }

  const container = img.closest(".thumbnail-2d-container");
  if (container) {
    markFakeBanAvatarSlot(container, true);
    return;
  }

  img.classList.add("rbx-changer-fake-avatar-img");
  if (!img.dataset.rbxChangerAvatarSrc) {
    img.dataset.rbxChangerAvatarSrc = img.getAttribute("src") || "";
  }
  img.setAttribute(
    "src",
    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
  );
}

function applyAvatarToAccountNode(accountNode) {
  accountNode.querySelectorAll("img").forEach(function (img) {
    processFakeBanAvatarImage(img, false);
  });

  accountNode.querySelectorAll(".thumbnail-2d-container").forEach(function (container) {
    markFakeBanAvatarSlot(container, false);
  });
}

function markFakeBanAvatarSlot(container, force) {
  if (!container || !container.isConnected) {
    return;
  }

  if (!force && !isFakeBanOwnAccountElement(container)) {
    return;
  }

  if (
    (container.tagName === "A" || container.matches('a[href*="/users/"]')) &&
    !container.matches(".thumbnail-2d-container, .thumbnail-2d")
  ) {
    const innerSlot = container.querySelector(".thumbnail-2d-container, .thumbnail-2d, img, canvas");
    if (innerSlot) {
      markFakeBanAvatarSlot(innerSlot, force);
      return;
    }

    container.classList.add("rbx-changer-fake-avatar-slot");
    return;
  }

  container.classList.add("rbx-changer-fake-avatar-slot");
}

function applyFakeBanAvatarPlaceholder() {
  const username = getLoggedInRobloxUsername();

  findFakeBanOwnAccountNodes().forEach(function (accountNode) {
    applyAvatarToAccountNode(accountNode);
  });

  findTopNavAccountThumbnails().forEach(function (thumbnail) {
    markFakeBanAvatarSlot(thumbnail, true);
  });

  const sidebarThumbnail = findSidebarAccountThumbnail();
  if (sidebarThumbnail) {
    markFakeBanAvatarTarget(sidebarThumbnail);
  }

  document
    .querySelectorAll(
      '[data-testid="navigation-account-switcher"] img, ' +
        '[data-testid="navigation-account"] img, ' +
        '[data-testid="account-switcher"] img, ' +
        '[data-testid="navigation-user-display-name"]'
    )
    .forEach(function (element) {
      if (element.matches('[data-testid="navigation-user-display-name"]')) {
        return;
      }
      processFakeBanAvatarImage(element, true);
    });

  applyFakeBanAvatarNearUsername(username);
  applyFakeBanHeaderAvatar();

  const sidebarLink = findSidebarOwnAccountLink();
  if (sidebarLink) {
    ensureOwnAccountAvatarPlaceholder(sidebarLink);
  } else if (sidebarThumbnail) {
    const row = sidebarThumbnail.closest("a, button, [role='link']") || sidebarThumbnail.parentElement;
    if (row) {
      ensureOwnAccountAvatarPlaceholder(row);
    }
  }
}

function restoreFakeBanAvatarPlaceholder() {
  document.querySelectorAll(".rbx-changer-fake-avatar-slot-injected").forEach(function (element) {
    element.remove();
  });

  document.querySelectorAll(".rbx-changer-fake-avatar-slot").forEach(function (container) {
    container.classList.remove("rbx-changer-fake-avatar-slot");
  });

  document.querySelectorAll("img.rbx-changer-fake-avatar-img").forEach(function (img) {
    if (img.dataset.rbxChangerAvatarSrc) {
      img.setAttribute("src", img.dataset.rbxChangerAvatarSrc);
      delete img.dataset.rbxChangerAvatarSrc;
    }
    img.classList.remove("rbx-changer-fake-avatar-img");
  });
}

const FAKE_BAN_NAV_BADGE_SELECTORS = [
  '[data-testid*="friend-request"]',
  '[data-testid*="friend-requests"]',
  '[data-testid*="navigation-friend"]',
  'a[href*="/friends"] [class*="badge"]',
  'a[href*="/friends"] [class*="notification"]',
  'a[href*="/friends"] [class*="indicator"]',
  'a[href*="/users/friends"] [class*="badge"]',
  'a[href*="/users/friends"] [class*="notification"]',
];

function hideFakeBanNavBadges() {
  const nav =
    document.getElementById("navigation") ||
    document.querySelector("nav") ||
    document.getElementById("header");

  if (!nav) {
    return;
  }

  FAKE_BAN_NAV_BADGE_SELECTORS.forEach(function (selector) {
    nav.querySelectorAll(selector).forEach(function (element) {
      if (element.closest("#rbx-changer-fake-ban-overlay")) {
        return;
      }
      element.classList.add("rbx-changer-fake-ban-hidden-badge");
    });
  });

  nav.querySelectorAll('a[href*="/friends"], [data-testid*="friend"]').forEach(function (link) {
    link.querySelectorAll("span, div").forEach(function (child) {
      const text = (child.textContent || "").trim();
      if (/^\d{1,3}\+?$/.test(text) && child.children.length === 0) {
        child.classList.add("rbx-changer-fake-ban-hidden-badge");
      }
    });
  });
}

function restoreFakeBanNavBadges() {
  document.querySelectorAll(".rbx-changer-fake-ban-hidden-badge").forEach(function (element) {
    element.classList.remove("rbx-changer-fake-ban-hidden-badge");
  });
}

const FAKE_BAN_LANGUAGE_SELECTORS = [
  "#settings-language-code",
  '[data-testid="language-switcher"]',
  '[data-testid="locale-switcher"]',
  'button[aria-label="Language"]',
  'button[aria-label*="language" i]',
  'button[aria-label*="Locale" i]',
];

function applyLanguageSpinner() {
  FAKE_BAN_LANGUAGE_SELECTORS.forEach(function (selector) {
    document.querySelectorAll(selector).forEach(function (element) {
      if (!element.isConnected || element.closest("#rbx-changer-fake-ban-overlay")) {
        return;
      }

      if (!element.dataset.rbxChangerLangSpinner) {
        element.dataset.rbxChangerLangSpinner = "1";
        element.dataset.rbxChangerLangOriginal = element.innerHTML;
      }

      if (!element.querySelector(".rbx-changer-lang-spinner")) {
        element.innerHTML = '<span class="rbx-changer-lang-spinner" aria-hidden="true"></span>';
      }

      element.style.pointerEvents = "none";
    });
  });
}

function removeLanguageSpinners() {
  document.querySelectorAll("[data-rbx-changer-lang-spinner='1']").forEach(function (element) {
    if (element.dataset.rbxChangerLangOriginal) {
      element.innerHTML = element.dataset.rbxChangerLangOriginal;
    }

    element.style.pointerEvents = "";
    delete element.dataset.rbxChangerLangSpinner;
    delete element.dataset.rbxChangerLangOriginal;
  });
}

function isFakeBanUsernameCandidate(element) {
  if (!element || !element.isConnected || element.closest("#rbx-changer-fake-ban-overlay")) {
    return false;
  }

  if (
    element.closest(
      "#nav-robux, #nav-robux-balance, [href*='robux'], [href*='/friends'], [href*='/users/friends'], " +
        'a[href="/home"], a[href*="/home"], a[href*="/messages"], a[href*="/catalog"], a[href*="/trades"]'
    )
  ) {
    return false;
  }

  const text = (element.textContent || "").trim();
  if (!text || text === "?" || text === FAKE_BAN_DELETED_USERNAME_TEXT) {
    return false;
  }

  const normalized = text.toLowerCase();
  if (
    normalized === "home" ||
    normalized === "messages" ||
    normalized === "avatar" ||
    normalized === "friends" ||
    normalized === "trade" ||
    normalized === "create" ||
    normalized === "charts" ||
    normalized === "premium"
  ) {
    return false;
  }

  if (/^[\d,.\s]+(\+)?$/.test(text)) {
    return false;
  }

  if (/robux/i.test(text)) {
    return false;
  }

  return text.length <= 64;
}

function setFakeBanDeletedUsername(element) {
  if (!isFakeBanUsernameCandidate(element)) {
    return;
  }

  if (element.classList.contains("rbx-changer-fake-deleted-username")) {
    if (element.textContent !== FAKE_BAN_DELETED_USERNAME_TEXT) {
      element.textContent = FAKE_BAN_DELETED_USERNAME_TEXT;
    }
    return;
  }

  element.dataset.rbxChangerOriginalUsername = element.textContent;
  element.textContent = FAKE_BAN_DELETED_USERNAME_TEXT;
  element.classList.add("rbx-changer-fake-deleted-username");
}

function collectFakeBanNavRoots() {
  const roots = [
    document.getElementById("navigation"),
    document.getElementById("nav-sidebar"),
    document.getElementById("chrome-header"),
    document.querySelector('[data-testid="nav-sidebar"]'),
    document.querySelector('[data-testid="left-navigation"]'),
    document.querySelector('[data-testid="navigation-menu"]'),
    document.querySelector('[data-testid="navigation-container"]'),
    document.querySelector('[data-testid="navigation-account-switcher"]'),
    getFakeBanSidebarRoot(),
    findFakeBanTopBar(),
    findFakeBanSidebar(),
    document.querySelector("nav"),
    document.getElementById("header"),
  ].filter(Boolean);

  return roots.filter(function (root, index) {
    return roots.indexOf(root) === index;
  });
}

function applyFakeBanDeletedUsername() {
  if (
    !fakeBanEnabled ||
    !cachedFakeBanSettings ||
    cachedFakeBanSettings.type !== "deleted"
  ) {
    restoreFakeBanDeletedUsername();
    return;
  }

  FAKE_BAN_USERNAME_SELECTORS.forEach(function (selector) {
    document.querySelectorAll(selector).forEach(function (element) {
      setFakeBanDeletedUsername(element);
    });
  });

  document
    .querySelectorAll('[data-testid="navigation-user-display-name"], [data-testid="account-switcher-text"]')
    .forEach(function (element) {
      setFakeBanDeletedUsername(element);
    });

  findFakeBanOwnAccountNodes().forEach(function (accountNode) {
    accountNode.querySelectorAll('[data-testid*="display-name"], [data-testid*="account-name"]').forEach(
      function (element) {
        setFakeBanDeletedUsername(element);
      }
    );

    accountNode.querySelectorAll("span, div, p").forEach(function (element) {
      if (element.children.length === 0) {
        setFakeBanDeletedUsername(element);
      }
    });
  });

  const userId = getLoggedInRobloxUserId();
  if (userId) {
    document.querySelectorAll('a[href*="/users/' + userId + '"]').forEach(function (link) {
      if (!isFakeBanOwnAccountLink(link)) {
        return;
      }

      link.querySelectorAll("span, div, p").forEach(function (element) {
        if (element.children.length === 0) {
          setFakeBanDeletedUsername(element);
        }
      });
    });
  }

  const sidebarThumbnail = findSidebarAccountThumbnail();
  if (sidebarThumbnail) {
    const row =
      sidebarThumbnail.closest("a, button, [role='link']") ||
      sidebarThumbnail.parentElement?.parentElement;
    if (row) {
      row.querySelectorAll("span, div, p").forEach(function (element) {
        if (element.children.length === 0) {
          setFakeBanDeletedUsername(element);
        }
      });
    }
  }

  applyFakeBanDeletedUsernameByText(getLoggedInRobloxUsername());
}

function restoreFakeBanDeletedUsername() {
  document.querySelectorAll(".rbx-changer-fake-deleted-username").forEach(function (element) {
    if (element.dataset.rbxChangerOriginalUsername != null) {
      element.textContent = element.dataset.rbxChangerOriginalUsername;
      delete element.dataset.rbxChangerOriginalUsername;
    }

    element.classList.remove("rbx-changer-fake-deleted-username");
  });

  cachedLoggedInUsername = null;
}

function restoreFakeBanNavbar() {
  restoreFakeBanAvatarPlaceholder();
  restoreFakeBanNavBadges();
  restoreFakeBanDeletedUsername();
  removeLanguageSpinners();
}

function applyFakeBanNavbar() {
  applyFakeBanRobux();
  applyFakeBanAvatarPlaceholder();
  hideFakeBanNavBadges();
  applyLanguageSpinner();
  applyFakeBanDeletedUsername();
  applyFakeBanAvatarPlaceholder();
}

function applyFakeBanState() {
  if (!fakeBanEnabled || !cachedFakeBanSettings) {
    removeFakeBan();
    return;
  }

  document.documentElement.classList.add("rbx-changer-fake-ban-active");
  markRobuxReady();
  ensureFakeBanStyles();
  installFakeBanNavigationGuard();
  installFakeBanHistoryHooks();
  installFakeBanOverlayDelegation();
  applyFakeBanNavbar();

  if (isFakeBanAllowedPath()) {
    document.documentElement.classList.remove("rbx-changer-fake-ban-block-content");
    const overlay = document.getElementById("rbx-changer-fake-ban-overlay");
    if (overlay) {
      overlay.remove();
    }
    restoreFakeBanPageContent();
    return;
  }

  document.documentElement.classList.add("rbx-changer-fake-ban-block-content");
  blockFakeBanPageContent();
  ensureFakeBanOverlayVisible();
}

function onFakeBanDomMutation() {
  if (!fakeBanEnabled || extensionShutdown || isFakeBanAllowedPath()) {
    return;
  }

  clearTimeout(fakeBanMutationTimer);
  fakeBanMutationTimer = setTimeout(function () {
    blockFakeBanPageContent();
    applyFakeBanNavbar();

    const overlay = document.getElementById("rbx-changer-fake-ban-overlay");
    if (!overlay || !overlay.isConnected) {
      renderFakeBanDialog(false);
      return;
    }

    overlay.style.display = "flex";
    overlay.style.visibility = "visible";
    overlay.style.opacity = "1";
  }, 100);
}

function scheduleFakeBanUpdate(delay) {
  if (extensionShutdown) {
    return;
  }

  clearTimeout(fakeBanUpdateTimer);
  fakeBanUpdateTimer = setTimeout(applyFakeBanState, delay || 100);
}

function refreshFakeBanSettings(callback) {
  safeStorageGet(
    "sync",
    [
      "fakeBanEnabled",
      "fakeBanType",
      "fakeBanReason",
      "fakeBanDuration",
      "fakeBanModeratorNote",
      "fakeBanBanDate",
      "fakeBanUnbanDate",
      "fakeBanReviewDate",
      "fakeBanHideReviewedActivity",
    ],
    function (data) {
      fakeBanEnabled = !!data.fakeBanEnabled;
      const nextSettings = {
        type: data.fakeBanType === "deleted" ? "deleted" : "temporary",
        reason: data.fakeBanReason || "Other",
        duration: data.fakeBanDuration || 7,
        moderatorNote:
          data.fakeBanModeratorNote ||
          (data.fakeBanType === "deleted"
            ? "Your account has been deleted for violating Roblox Community Standards."
            : "Your account has been suspended for violating Roblox Community Standards."),
        banDate: data.fakeBanBanDate || "2022-04-21T15:26:00.000Z",
        unbanDate: data.fakeBanUnbanDate || "",
        reviewDate: data.fakeBanReviewDate || data.fakeBanBanDate || "2022-04-21T15:26:00.000Z",
        evidenceId: DEFAULT_FAKE_BAN_EVIDENCE_ID,
        hideReviewedActivity: !!data.fakeBanHideReviewedActivity,
      };
      const settingsChanged = getFakeBanRenderKey(nextSettings) !== getFakeBanRenderKey(cachedFakeBanSettings);
      cachedFakeBanSettings = nextSettings;

      if (callback) {
        callback();
      }

      if (settingsChanged) {
        cachedFakeBanRenderKey = "";
      }

      applyFakeBanState();
    }
  );
}

function handleRouteChange() {
  if (getLocationPathname() !== lastPathname) {
    lastPathname = getLocationPathname();
    resetProfileNameObserver();
  }

  if (fakeBanEnabled) {
    applyFakeBanState();
  } else {
    updateRobuxDisplay();
  }

  createCustomPromoPage();

  if (isUserProfilePage()) {
    if (getProfileNameElement()) {
      scheduleProfileBadgeUpdate(50);
    } else {
      waitForProfileHeaderAndUpdate(20);
    }
  }
}

function bootstrapExtension() {
  if (!isExtensionContextValid()) {
    shutdownExtension();
    return;
  }

  try {
    refreshFakeBanSettings(function () {
      refreshPromoSimulationSetting(function () {
        refreshProfileBadgesCache(function () {
          handleRouteChange();
        });
      });
    });

    if (extensionBootstrapped) {
      return;
    }

    extensionBootstrapped = true;

    const observer = new MutationObserver(function () {
      if (extensionShutdown) {
        return;
      }

      if (fakeBanEnabled) {
        onFakeBanDomMutation();
      } else if (customRobuxDisplayEnabled) {
        scheduleRobuxUpdate(150);
      }

      if (getLocationHref().includes("https://www.roblox.com/redeem")) {
        schedulePromoPageCheck();
      }

      if (isUserProfilePage()) {
        if (getProfileNameElement()) {
          scheduleProfileBadgeUpdate(200);
        } else {
          waitForProfileHeaderAndUpdate(8);
        }
      }
    });

    domMutationObserver = observer;

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }

    try {
      chrome.storage.onChanged.addListener(function (changes, areaName) {
        if (extensionShutdown || !isExtensionContextValid()) {
          shutdownExtension();
          return;
        }

        if (areaName === "local" && changes.robuxFormatted) {
          scheduleRobuxUpdate(0);
          return;
        }

        if (areaName !== "sync") {
          return;
        }

        if (changes.robuxValue || changes.customRobuxEnabled) {
          if (changes.customRobuxEnabled) {
            customRobuxDisplayEnabled = changes.customRobuxEnabled.newValue !== false;
            if (!customRobuxDisplayEnabled) {
              promoSimulationEnabled = false;
            }
          }
          scheduleRobuxUpdate(50);
          createCustomPromoPage();
        }

        if (changes.promoSimulationEnabled) {
          promoSimulationEnabled = !!changes.promoSimulationEnabled.newValue;
          createCustomPromoPage();
        }

        if (changes.promoCodes) {
          createCustomPromoPage();
        }

        if (
          changes.fakeBanEnabled ||
          changes.fakeBanType ||
          changes.fakeBanReason ||
          changes.fakeBanDuration ||
          changes.fakeBanModeratorNote ||
          changes.fakeBanBanDate ||
          changes.fakeBanUnbanDate ||
          changes.fakeBanReviewDate ||
          changes.fakeBanHideReviewedActivity
        ) {
          refreshFakeBanSettings(function () {
            if (!fakeBanEnabled) {
              updateRobuxDisplay();
            }
          });
        }

        if (changes.profileBadges || Object.keys(changes).some(function (key) {
          return /^\d+$/.test(key);
        })) {
          refreshProfileBadgesCache(function () {
            scheduleProfileBadgeUpdate(50);
          });
        }
      });
    } catch (error) {
      handleExtensionError(error);
    }

    window.addEventListener("popstate", function () {
      if (!extensionShutdown) {
        handleRouteChange();
      }
    });

    extensionIntervalId = setInterval(function () {
      if (!isExtensionContextValid()) {
        shutdownExtension();
        return;
      }

      if (fakeBanEnabled) {
        applyFakeBanState();
      } else if (customRobuxDisplayEnabled) {
        syncRobuxFromCache();
      }

      if (getLocationPathname() !== lastPathname) {
        handleRouteChange();
        return;
      }

      if (getLocationHref().includes("https://www.roblox.com/redeem")) {
        schedulePromoPageCheck();
      }

      if (isUserProfilePage()) {
        syncProfileBadge();
      }
    }, 500);
  } catch (error) {
    if (!handleExtensionError(error)) {
      console.error("[RobloxChanger] bootstrap failed:", error);
    }
  }
}

function bootExtension() {
  if (!isTopFrame()) {
    return;
  }

  if (!isExtensionContextValid()) {
    shutdownExtension();
    return;
  }

  bootstrapExtension();
}

function schedulePromoPageCheck() {
  if (extensionShutdown || !getLocationHref().includes("https://www.roblox.com/redeem")) {
    return;
  }

  clearTimeout(promoPageCheckTimer);
  promoPageCheckTimer = setTimeout(createCustomPromoPage, 200);
}

function refreshPromoSimulationSetting(callback) {
  safeStorageGet("sync", ["promoSimulationEnabled", "customRobuxEnabled"], function (data) {
    customRobuxDisplayEnabled = data.customRobuxEnabled !== false;
    promoSimulationEnabled = !!data.promoSimulationEnabled && customRobuxDisplayEnabled;
    if (callback) {
      callback();
    }
  });
}

function isCustomPromoPageMounted() {
  const contentElement = document.querySelector("#content");
  const promoInput = document.getElementById("code-input");
  const redeemForm = document.getElementById("redeem-form");

  return Boolean(
    contentElement &&
    contentElement.dataset.rbxChangerPromoRendered === "1" &&
    promoInput &&
    redeemForm &&
    contentElement.contains(promoInput) &&
    contentElement.contains(redeemForm)
  );
}

function createCustomPromoPage() {
  if (!isTopFrame()) {
    return;
  }

  const contentElement = document.querySelector("#content");
  const onRedeemPage = getLocationHref().includes("https://www.roblox.com/redeem");

  if (!onRedeemPage) {
    if (contentElement) {
      delete contentElement.dataset.rbxChangerPromoRendered;
    }
    return;
  }

  if (!promoSimulationEnabled || !customRobuxDisplayEnabled) {
    if (contentElement) {
      delete contentElement.dataset.rbxChangerPromoRendered;
    }
    return;
  }

  renderCustomPromoPage();
}

function renderCustomPromoPage() {
  const contentElement = document.querySelector("#content");
  if (!contentElement) {
    return;
  }

  if (isCustomPromoPageMounted()) {
    return;
  }

  delete contentElement.dataset.rbxChangerPromoRendered;
  contentElement.dataset.rbxChangerPromoRendered = "1";

  let redeemStyles = document.getElementById("rbx-changer-redeem-styles");
  if (!redeemStyles) {
    redeemStyles = document.createElement("style");
    redeemStyles.id = "rbx-changer-redeem-styles";
    document.head.appendChild(redeemStyles);
  }

  redeemStyles.textContent = `
      #redeem-gift-card .flex.flex-col.gap-large {
        gap: 12px;
      }

      #rbx-redeem-feedback {
        width: 100%;
        box-sizing: border-box;
      }

      #rbx-redeem-feedback.rbx-hidden {
        display: none !important;
      }

      #rbx-redeem-feedback.rbx-visible {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        height: auto !important;
        overflow: visible !important;
      }

      .rbx-redeem-feedback-banner {
        display: flex !important;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 14px 16px;
        border-radius: 8px;
        border: none;
        box-sizing: border-box;
        font-size: 16px;
        line-height: 1.25;
        font-weight: 400;
        color: #ffffff;
      }

      .rbx-redeem-feedback-banner.rbx-error {
        background-color: #4b100b;
      }

      .rbx-redeem-feedback-banner.rbx-success {
        background-color: #0f3d2a;
      }

      .rbx-redeem-feedback-icon {
        flex-shrink: 0;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 15px;
        font-weight: 700;
        line-height: 1;
        border: 2px solid #ffffff;
        background: transparent;
        color: #ffffff;
      }

      .rbx-redeem-feedback-text {
        color: #ffffff;
        flex: 1;
      }

      [data-testid="text-input-container"].is-invalid {
        border-color: #f54d3f !important;
        box-shadow: 0 0 0 1px #f54d3f !important;
      }

      #redeem-gift-card .redeem-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        width: 100%;
        min-height: 48px;
        margin: 0;
        padding: 12px 16px;
        border: none;
        border-radius: 8px;
        font-size: 16px;
        font-weight: 600;
        line-height: 1.2;
        font-family: inherit;
        color: #ffffff;
        background: #2c2c2c;
        opacity: 0.45;
        cursor: default;
        box-shadow: none !important;
        outline: none;
        appearance: none;
        -webkit-appearance: none;
        transition: none;
        filter: none !important;
      }

      #redeem-gift-card .redeem-btn:hover,
      #redeem-gift-card .redeem-btn:focus,
      #redeem-gift-card .redeem-btn:active {
        box-shadow: none !important;
        filter: none !important;
        transform: none !important;
        outline: none !important;
      }

      #redeem-gift-card .redeem-btn.redeem-btn-active {
        background: #396cf0 !important;
        background-color: #396cf0 !important;
        opacity: 1 !important;
        cursor: pointer;
      }

      #redeem-gift-card .redeem-btn.redeem-btn-active:hover,
      #redeem-gift-card .redeem-btn.redeem-btn-active:focus,
      #redeem-gift-card .redeem-btn.redeem-btn-active:active {
        background: #396cf0 !important;
        background-color: #396cf0 !important;
        opacity: 1 !important;
      }

      #redeem-gift-card .redeem-btn.is-loading {
        background: #2c2c2c !important;
        background-color: #2c2c2c !important;
        opacity: 0.45 !important;
        cursor: wait;
      }

      #redeem-gift-card .redeem-btn.is-loading:hover,
      #redeem-gift-card .redeem-btn.is-loading:focus,
      #redeem-gift-card .redeem-btn.is-loading:active {
        background: #2c2c2c !important;
        background-color: #2c2c2c !important;
        opacity: 0.45 !important;
      }

      #redeem-gift-card .redeem-btn .redeem-btn-label {
        color: #ffffff;
      }

      #redeem-gift-card .redeem-btn.is-loading .redeem-btn-label {
        visibility: hidden;
      }

      #redeem-gift-card .redeem-btn.is-loading .redeem-btn-spinner {
        display: flex;
      }

      #redeem-gift-card .redeem-btn-spinner {
        display: none;
        position: absolute;
        inset: 0;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }

      #redeem-gift-card .redeem-btn-spinner .spinner {
        width: 22px;
        height: 22px;
        border: 2px solid transparent;
        border-top: 2px solid rgba(255, 255, 255, 0.9);
        border-radius: 50%;
        background: transparent !important;
        animation: rbx-changer-spin 0.75s linear infinite;
        box-sizing: border-box;
      }

      @keyframes rbx-changer-spin {
        to { transform: rotate(360deg); }
      }
    `;

  contentElement.innerHTML = `
<div id="redeem-gift-card-container" data-is-eligible-for-local-credit-banner="False" data-local-credit-banner-stage="ROLLOUT_STARTED">
  <div id="redeem-gift-card-container">
    <div id="redeem-gift-card">
      <div class="container-header"><h1>Redeem Roblox Codes</h1></div>
      <div class="col-sm-12 col-md-6 left-column">
        <div class="flex flex-col gap-small">
          <div class="container-header">
            <h2 class="enter-code-instruction">Enter your gift card, virtual item, or promo code below.</h2>
          </div>
          <form autocomplete="off" id="redeem-form">
            <div class="flex flex-col gap-large">
              <div class="relative">
                <div>
                  <div data-testid="text-input-wrapper" class="flex width-full flex-col gap-small flex width-full">
                    <label for="code-input" class="text-title-large content-emphasis">Code</label>
                    <div data-testid="text-input-container" class="foundation-web-input flex items-center width-full stroke-standard bg-none height-1200 radius-medium padding-x-medium gap-x-small stroke-contrast-alpha">
                      <input type="text" id="code-input" class="width-full padding-none bg-none stroke-none outline-none content-emphasis placeholder:content-muted text-body-large placeholder:text-body-large" aria-invalid="false" spellcheck="false" autocomplete="off" value="" style="appearance: none;">
                    </div>
                  </div>
                  <button type="button" class="frame-bar-single-horizontal" aria-label="Try scan to redeem" data-state="closed"></button>
                </div>
              </div>
              <div id="rbx-redeem-feedback" class="rbx-hidden" role="alert" aria-live="polite">
                <div class="rbx-redeem-feedback-banner">
                  <span class="rbx-redeem-feedback-icon" aria-hidden="true"></span>
                  <span class="rbx-redeem-feedback-text"></span>
                </div>
              </div>
              <button type="submit" disabled class="redeem-btn" id="redeem-submit-btn">
                <span class="redeem-btn-label">Redeem</span>
                <span class="redeem-btn-spinner" aria-hidden="true">
                  <span class="spinner"></span>
                </span>
              </button>
            </div>
            <div class="legal-agreement text-description legal-agreement-content">By redeeming your code, you represent that you, and your parent or legal guardian if you are under age 18, agree to our <a href="https://www.roblox.com/info/terms?locale=en_us" class="text-link">Terms of Use</a> including the arbitration clause and <a href="http://www.roblox.com/giftcardterms" class="text-link">Gift Card Terms &amp; Conditions</a> and acknowledge our <a href="https://www.roblox.com/info/privacy?locale=en_us" class="text-link">Privacy Policy</a>.</div>
          </form>
          <div id="react-captcha-container">
            <div role="button" tabindex="0" class="captcha-container modal">
              <div class="modal-dialog">
                <div class="modal-content">
                  <div role="link" tabindex="-1" class="modal-body">
                    <button type="button" class="close"><span aria-hidden="true"><span class="icon-close"></span></span><span class="sr-only">Close</span></button>
                    <div class="captchav2-funcaptcha-modal-body" id="captchaV2-1"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-12 col-md-6 right-column">
        <div class="gift-card-instructions-container">
          <div class="container-header"><h2 class="instructions-title">Additional Information</h2></div>
          <a class="font-header-2 text-link" href="https://www.youtube-nocookie.com/embed/GC8JtGIlNwU?controls=0&amp;modestbranding=1&amp;iv_load_policy=3&amp;fs=0&amp;rel=0" target="_blank">How to Redeem Gift Cards (Video)</a>
          <a class="font-header-2 text-link" href="https://help.roblox.com/hc/articles/115005566223">More Help on Gift Cards</a>
          <a class="font-header-2 text-link" href="https://help.roblox.com/hc/articles/360000316606">How to Redeem Virtual Item Codes</a>
          <a class="font-header-2 text-link" href="https://help.roblox.com/hc/articles/360029650831">How to Redeem Promo Codes</a>
          <a class="font-header-2 text-link" href="https://about.roblox.com/safety">Learn About Roblox Safety, Moderation, and Parental Controls</a>
        </div>
        <a class="redeem-banner" href="/giftcards"><img src="https://images.rbxcdn.com/c7d092805f24d726.png" alt="redeem-banner"></a>
      </div>
    </div>
  </div>
</div>
  `;

  const promoInput = document.getElementById("code-input");
  const redeemForm = document.getElementById("redeem-form");
  const redeemButton = document.getElementById("redeem-submit-btn");
  const feedbackContainer = document.getElementById("rbx-redeem-feedback");
  const feedbackBanner = document.querySelector("#rbx-redeem-feedback .rbx-redeem-feedback-banner");
  const alertIcon = document.querySelector("#rbx-redeem-feedback .rbx-redeem-feedback-icon");
  const messageContainer = document.querySelector("#rbx-redeem-feedback .rbx-redeem-feedback-text");
  const inputContainer = document.querySelector('[data-testid="text-input-container"]');

  if (!promoInput || !redeemButton || !redeemForm) {
    return;
  }

  function clearFeedback() {
    if (feedbackContainer) {
      feedbackContainer.classList.remove("rbx-visible");
      feedbackContainer.classList.add("rbx-hidden");
    }
    if (feedbackBanner) {
      feedbackBanner.classList.remove("rbx-success", "rbx-error");
    }
    if (messageContainer) {
      messageContainer.textContent = "";
    }
    if (alertIcon) {
      alertIcon.textContent = "";
    }
    promoInput.setAttribute("aria-invalid", "false");
    if (inputContainer) {
      inputContainer.classList.remove("is-invalid");
      inputContainer.style.borderColor = "";
      inputContainer.style.boxShadow = "";
    }
  }

  function showFeedback(message, type) {
    if (!feedbackContainer || !messageContainer || !feedbackBanner) {
      return;
    }

    feedbackBanner.classList.remove("rbx-success", "rbx-error");
    feedbackBanner.classList.add(type === "success" ? "rbx-success" : "rbx-error");
    if (alertIcon) {
      alertIcon.textContent = type === "success" ? "✓" : "!";
    }
    messageContainer.textContent = message;
    feedbackContainer.classList.remove("rbx-hidden");
    feedbackContainer.classList.add("rbx-visible");

    if (type === "error") {
      promoInput.setAttribute("aria-invalid", "true");
      if (inputContainer) {
        inputContainer.classList.add("is-invalid");
      }
    } else {
      promoInput.setAttribute("aria-invalid", "false");
      if (inputContainer) {
        inputContainer.classList.remove("is-invalid");
        inputContainer.style.borderColor = "";
        inputContainer.style.boxShadow = "";
      }
    }
  }

  function setRedeemButtonEnabled(enabled) {
    redeemButton.classList.remove("is-loading");
    redeemButton.classList.toggle("redeem-btn-active", enabled);
    redeemButton.disabled = !enabled;
    redeemButton.style.cssText = "";
  }

  function setButtonLoading(isLoading) {
    if (isLoading) {
      redeemButton.classList.remove("redeem-btn-active");
      redeemButton.classList.add("is-loading");
      redeemButton.disabled = true;
      redeemButton.style.cssText = "";
      return;
    }

    setRedeemButtonEnabled(!!promoInput.value.trim());
  }

  promoInput.addEventListener("input", function () {
    if (!redeemButton.classList.contains("is-loading")) {
      setRedeemButtonEnabled(!!promoInput.value.trim());
    }
    clearFeedback();
  });

  redeemForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const promoCode = promoInput.value.trim().toUpperCase();
    if (!promoCode) {
      showFeedback("Please enter a code.", "error");
      return;
    }

    clearFeedback();
    setButtonLoading(true);

    safeStorageGet("sync", ["promoCodes", "robuxValue"], function (data) {
      const validPromoCodes = data.promoCodes || {};
      const robuxToAdd = validPromoCodes[promoCode];

      setTimeout(function () {
        setButtonLoading(false);

        if (robuxToAdd) {
          const currentRobux = Number(data.robuxValue) || 0;
          const newRobuxValue = currentRobux + Number(robuxToAdd);

          safeStorageSet("sync", { robuxValue: newRobuxValue }, function () {
            persistRobuxCache(newRobuxValue, formatRobux(newRobuxValue));
            if (customRobuxDisplayEnabled) {
              applyRobuxToNavbar();
            }
            setRedeemButtonEnabled(true);
            showFeedback(
              `Promo code "${promoCode}" successfully redeemed! You received ${robuxToAdd} Robux.`,
              "success"
            );
          });
        } else {
          setRedeemButtonEnabled(true);
          showFeedback("Invalid Code", "error");
        }

        setTimeout(function () {
          promoInput.value = "";
          clearFeedback();
          setRedeemButtonEnabled(false);
        }, 5000);
      }, 2000);
    });
  });
}

function bootExtensionWhenReady() {
  if (document.body) {
    bootExtension();
    return;
  }

  document.addEventListener("DOMContentLoaded", bootExtension, { once: true });
}

if (isTopFrame() && isExtensionContextValid()) {
  bootExtensionWhenReady();
  refreshPromoSimulationSetting(function () {
    createCustomPromoPage();
  });
  refreshFakeBanSettings(function () {
    if (!fakeBanEnabled) {
      updateRobuxDisplay();
    }
  });
  window.addEventListener("load", bootExtension);
  window.addEventListener("load", function () {
    refreshPromoSimulationSetting(createCustomPromoPage);
  });
}
