document.addEventListener('DOMContentLoaded', function () {
  const homeTab = document.getElementById('home-tab');
  const robuxSettingsTab = document.getElementById('robux-settings-tab');
  const userSettingsTab = document.getElementById('user-settings-tab');
  const feedbackTab = document.getElementById('feedback-tab');

  const pages = document.querySelectorAll('.page');
  const menuItems = document.querySelectorAll('.menu-item');

  const robuxValueInput = document.getElementById('robux-value');
  const customRobuxCheckbox = document.getElementById('custom-robux-enabled');
  const saveRobuxButton = document.getElementById('save-robux-settings');

  const promoCodeNameInput = document.getElementById('promo-code-name');
  const promoCodeRobuxInput = document.getElementById('promo-code-robux');
  const addPromoCodeButton = document.getElementById('add-promo-code');
  const promoCodesList = document.getElementById('promo-codes-list');
  const promoSimulationToggle = document.getElementById('promo-simulation-toggle');
  const promoSimulationCheckbox = document.getElementById('promo-simulation-enabled');
  const promoForm = document.querySelector('.promo-form');

  const userIdInput = document.getElementById('user-id');
  const checkProfileButton = document.getElementById('check-profile');
  const saveBadgeButton = document.getElementById('save-badge-settings');
  const badgeSettingsSection = document.getElementById('badge-settings-section');

  const fakeBanEnabledCheckbox = document.getElementById('fake-ban-enabled');
  const fakeBanSettingsPanel = document.getElementById('fake-ban-settings');
  const fakeBanTypeTemporary = document.getElementById('fake-ban-type-temporary');
  const fakeBanTypeDeleted = document.getElementById('fake-ban-type-deleted');
  const fakeBanReasonSelect = document.getElementById('fake-ban-reason');
  const fakeBanDurationSelect = document.getElementById('fake-ban-duration');
  const fakeBanNoteInput = document.getElementById('fake-ban-note');
  const fakeBanBanDateInput = document.getElementById('fake-ban-ban-date');
  const fakeBanBanDateLabel = document.getElementById('fake-ban-ban-date-label');
  const fakeBanUnbanDateInput = document.getElementById('fake-ban-unban-date');
  const fakeBanReviewDateInput = document.getElementById('fake-ban-review-date');
  const fakeBanReviewDateField = document.getElementById('fake-ban-review-date-field');
  const fakeBanHideReviewedActivityCheckbox = document.getElementById('fake-ban-hide-reviewed-activity');
  const saveFakeBanButton = document.getElementById('save-fake-ban-settings');
  const fakeBanTemporaryOnlyFields = document.querySelectorAll('.fake-ban-temporary-only');

  const toastContainer = document.getElementById('toast-container');

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, type) {
    if (!toastContainer) {
      return;
    }

    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(function () {
      toast.remove();
    }, 3000);
  }

  function setButtonLoading(button, loading) {
    if (!button) {
      return;
    }

    button.classList.toggle('is-loading', loading);
    button.disabled = loading;
  }

  function navigateToTab(tabId) {
    const tab = document.getElementById(tabId);
    if (!tab) {
      return;
    }

    tab.click();
  }

  document.querySelectorAll('.feature-card[data-nav]').forEach(function (card) {
    card.addEventListener('click', function () {
      navigateToTab(card.getAttribute('data-nav'));
    });
  });

  const closeWarningButton = document.getElementById('close-warning');
  if (closeWarningButton) {
    closeWarningButton.addEventListener('click', function () {
      const warning = document.getElementById('warning-message');
      if (warning) {
        warning.style.display = 'none';
      }
    });
  }

  document.querySelectorAll('.toggle-button').forEach(function (button) {
    button.addEventListener('click', function () {
      const targetId = button.getAttribute('data-target');
      const targetElement = document.getElementById(targetId);

      if (!targetElement) {
        return;
      }

      const isHidden = targetElement.classList.toggle('hidden');
      button.setAttribute('aria-expanded', String(!isHidden));
    });
  });

  // Функция для скрытия всех страниц
  function hideAllPages() {
    pages.forEach(page => page.classList.remove('active'));
  }

  // Функция для перезагрузки активной вкладки
  function reloadActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.reload(tabs[0].id);
      }
    });
  }

  // Функция для выделения активного пункта меню
  function setActiveMenuItem() {
    menuItems.forEach(function (item) {
      item.classList.remove('active');
    });

    document.querySelectorAll('.menu-group').forEach(function (group) {
      group.classList.remove('active-group');
    });

    const activePage = document.querySelector('.page.active');
    if (!activePage) {
      return;
    }

    const activeTabId = activePage.id + '-tab';
    const activeTab = document.getElementById(activeTabId);
    if (!activeTab) {
      return;
    }

    activeTab.classList.add('active');

    const activeGroup = activeTab.closest('.menu-group');
    if (activeGroup) {
      activeGroup.classList.add('active-group');
    }
  }

  // Слушаем клики по меню
  menuItems.forEach(item => {
    item.addEventListener('click', function () {
      hideAllPages(); // Скрываем все страницы
      const pageId = item.id.replace('-tab', ''); // Находим id страницы
      const page = document.getElementById(pageId); // Находим саму страницу

      // Если страница существует, показываем её
      if (page) {
        page.classList.add('active');
      }

      const contentInner = document.querySelector('.content-inner');
      if (contentInner) {
        contentInner.scrollTop = 0;
      }

      setActiveMenuItem(); // Обновляем активный пункт меню
    });
  });

  function syncPromoControlsState() {
    const customRobuxOn = customRobuxCheckbox.checked;
    const promoLocked = !customRobuxOn;
    const promoLockedHint = document.getElementById('promo-simulation-locked-hint');

    promoSimulationCheckbox.disabled = promoLocked;

    if (promoSimulationToggle) {
      promoSimulationToggle.classList.toggle('is-disabled', promoLocked);
    }

    if (promoLockedHint) {
      promoLockedHint.classList.toggle('hidden', !promoLocked);
    }

    if (promoForm) {
      promoForm.classList.remove('is-disabled');
    }

    promoCodeNameInput.disabled = false;
    promoCodeRobuxInput.disabled = false;
    addPromoCodeButton.disabled = false;

    if (promoLocked && promoSimulationCheckbox.checked) {
      promoSimulationCheckbox.checked = false;
      chrome.storage.sync.set({ promoSimulationEnabled: false });
    }
  }

  function loadExtensionSettings() {
    chrome.storage.sync.get(
      ['robuxValue', 'customRobuxEnabled', 'promoSimulationEnabled', 'promoCodes'],
      function (data) {
        if (data.robuxValue != null && data.robuxValue !== '') {
          robuxValueInput.value = data.robuxValue;
        }

        customRobuxCheckbox.checked = data.customRobuxEnabled !== false;

        let promoEnabled = !!data.promoSimulationEnabled;
        if (!customRobuxCheckbox.checked && promoEnabled) {
          promoEnabled = false;
          chrome.storage.sync.set({ promoSimulationEnabled: false });
        }

        promoSimulationCheckbox.checked = promoEnabled;
        syncPromoControlsState();
        renderPromoCodesTable(data.promoCodes || {});
      }
    );
  }

  customRobuxCheckbox.addEventListener('change', function () {
    const customRobuxOn = customRobuxCheckbox.checked;
    const storageUpdate = { customRobuxEnabled: customRobuxOn };

    if (!customRobuxOn && promoSimulationCheckbox.checked) {
      promoSimulationCheckbox.checked = false;
      storageUpdate.promoSimulationEnabled = false;
    }

    chrome.storage.sync.set(storageUpdate, function () {
      syncPromoControlsState();
      reloadActiveTab();
    });
  });

  chrome.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName !== 'sync') {
      return;
    }

    if (
      changes.robuxValue ||
      changes.customRobuxEnabled ||
      changes.promoSimulationEnabled ||
      changes.promoCodes
    ) {
      loadExtensionSettings();
    }
  });

  saveRobuxButton.addEventListener('click', function () {
    const robuxValue = robuxValueInput.value;
    if (robuxValue && !isNaN(robuxValue)) {
      setButtonLoading(saveRobuxButton, true);
      chrome.storage.sync.set({ robuxValue: robuxValue }, function () {
        chrome.storage.local.set({ robuxValue: robuxValue }, function () {
          chrome.storage.local.remove('robuxFormatted', function () {
            setButtonLoading(saveRobuxButton, false);
            showToast(t('toastRobuxSaved'), 'success');
            reloadActiveTab();
          });
        });
      });
    } else {
      showToast(t('toastInvalidRobux'), 'error');
    }
  });

  promoSimulationCheckbox.addEventListener('change', function () {
    if (!customRobuxCheckbox.checked) {
      promoSimulationCheckbox.checked = false;
      showToast(t('toastEnableRobuxFirst'), 'error');
      syncPromoControlsState();
      return;
    }

    chrome.storage.sync.set({ promoSimulationEnabled: promoSimulationCheckbox.checked }, function () {
      reloadActiveTab();
    });
  });

  function renderPromoCodesTable(promoCodes) {
    promoCodesList.innerHTML = '';

    const codes = Object.entries(promoCodes || {});
    if (codes.length === 0) {
      promoCodesList.innerHTML = `
        <tr class="promo-empty-row">
          <td colspan="3">${escapeHtml(t('noPromoCodes'))}</td>
        </tr>
      `;
      return;
    }

    codes.sort(function (a, b) {
      return a[0].localeCompare(b[0]);
    }).forEach(function ([code, robux]) {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${escapeHtml(code)}</td>
        <td>${escapeHtml(robux)}</td>
        <td><button class="delete-promo-code" data-code="${escapeHtml(code)}" type="button">${escapeHtml(t('deleteBtn'))}</button></td>
      `;
      promoCodesList.appendChild(row);
    });
  }

  addPromoCodeButton.addEventListener('click', function () {
    const code = promoCodeNameInput.value.trim().toUpperCase();
    const robux = Number(promoCodeRobuxInput.value);

    if (!code) {
      showToast(t('toastEnterPromo'), 'error');
      return;
    }

    if (!robux || isNaN(robux) || robux <= 0) {
      showToast(t('toastInvalidPromoAmount'), 'error');
      return;
    }

    chrome.storage.sync.get(['promoCodes'], function (data) {
      const promoCodes = data.promoCodes || {};

      if (promoCodes[code]) {
        showToast(t('toastPromoExists'), 'error');
        return;
      }

      promoCodes[code] = robux;
      chrome.storage.sync.set({ promoCodes: promoCodes }, function () {
        promoCodeNameInput.value = '';
        promoCodeRobuxInput.value = '';
        renderPromoCodesTable(promoCodes);
        showToast(t('toastPromoAdded'), 'success');
      });
    });
  });

  promoCodesList.addEventListener('click', function (event) {
    const deleteButton = event.target.closest('.delete-promo-code');
    if (!deleteButton) {
      return;
    }

    const code = deleteButton.getAttribute('data-code');
    chrome.storage.sync.get(['promoCodes'], function (data) {
      const promoCodes = data.promoCodes || {};
      delete promoCodes[code];
      chrome.storage.sync.set({ promoCodes: promoCodes }, function () {
        renderPromoCodesTable(promoCodes);
        showToast(t('toastPromoRemoved'), 'success');
      });
    });
  });

  const FAKE_BAN_REASON_GROUPS = [
    {
      labelKey: 'reasonGroupChat',
      reasons: ['Profanity', 'Harassment', 'Bullying', 'Spam', 'Threats', 'Inappropriate conduct'],
    },
    {
      labelKey: 'reasonGroupSafety',
      reasons: ['Scamming', 'Phishing', 'Grooming', 'Impersonation', 'Privacy', 'Compromised'],
    },
    {
      labelKey: 'reasonGroupContent',
      reasons: [
        'Adult Content',
        'Sexual Content',
        'Inappropriate',
        'Discrimination',
        'Self-Harm',
        'Real-Life Tragedy',
        'Politics',
      ],
    },
    {
      labelKey: 'reasonGroupPlatform',
      reasons: [
        'Exploiting',
        'Cheating',
        'Off-Site Links',
        'Misleading',
        'RMT',
        'Encouraging Dangerous Behavior',
      ],
    },
    {
      labelKey: 'reasonGroupIp',
      reasons: ['DMCA', 'Copyright', 'Asset Ownership'],
    },
    {
      labelKey: 'reasonGroupAccount',
      reasons: [
        'Roblox ToS Violation',
        'Illegal Activity',
        'Unauthorized Charges',
        'Alt Account',
        'Other',
      ],
    },
  ];

  const FAKE_BAN_SUSPENSION_NOTES = {
    Profanity: 'Your account has been suspended for using profanity or inappropriate language.',
    Harassment: 'Your account has been suspended for harassment toward other players.',
    Bullying: 'Your account has been suspended for bullying or targeted abuse.',
    Spam: 'Your account has been suspended for spamming chat or experiences.',
    Threats: 'Your account has been suspended for making threats toward other users.',
    'Inappropriate conduct': 'Your account has been suspended for inappropriate conduct toward other players.',
    Scamming: 'Your account has been suspended for scamming or attempting to defraud other users.',
    Phishing: 'Your account has been suspended for phishing or requesting passwords from other users.',
    Grooming: 'Your account has been suspended for behavior that violates child safety policies.',
    Impersonation: 'Your account has been suspended for impersonating another user or entity.',
    Privacy: 'Your account has been suspended for sharing or requesting personal information.',
    Compromised: 'Your account has been suspended because it appears to be compromised.',
    'Adult Content': 'Your account has been suspended for posting or sharing adult content.',
    'Sexual Content': 'Your account has been suspended for sexual or sexually suggestive content.',
    Inappropriate: 'Your account has been suspended for inappropriate content.',
    Discrimination: 'Your account has been suspended for discriminatory or hateful content.',
    'Self-Harm': 'Your account has been suspended for content related to self-harm.',
    'Real-Life Tragedy': 'Your account has been suspended for content about real-life tragedies.',
    Politics: 'Your account has been suspended for political content that violates Community Standards.',
    Exploiting: 'Your account has been suspended for exploiting or cheating in experiences.',
    Cheating: 'Your account has been suspended for cheating or unfair gameplay behavior.',
    'Off-Site Links': 'Your account has been suspended for sharing prohibited off-site links.',
    Misleading: 'Your account has been suspended for misleading content or behavior.',
    RMT: 'Your account has been suspended for real-money trading or selling Roblox assets off-platform.',
    'Encouraging Dangerous Behavior': 'Your account has been suspended for encouraging dangerous behavior.',
    DMCA: 'Your account has been suspended for a repeat copyright infringement violation.',
    Copyright: 'Your account has been suspended for uploading content that does not belong to you.',
    'Asset Ownership': 'Your account has been suspended for an asset ownership violation.',
    'Roblox ToS Violation': 'Your account has been suspended for violating the Roblox Terms of Use.',
    'Illegal Activity': 'Your account has been suspended for activity that violates the law.',
    'Unauthorized Charges': 'Your account has been suspended due to unauthorized or disputed charges.',
    'Alt Account': 'Your alternate account broke the rules. This account has been suspended as a result.',
    Other: 'Your account has been suspended for violating Roblox Community Standards.',
  };

  const FAKE_BAN_DELETION_NOTES = {
    Profanity: 'Your account has been deleted for repeated profanity violations after prior warnings.',
    Harassment: 'Your account has been deleted for repeated or severe harassment.',
    Bullying: 'Your account has been deleted for repeated bullying after prior moderation actions.',
    Spam: 'Your account has been deleted for repeated spam violations.',
    Threats: 'Your account has been deleted for making serious threats toward other users.',
    'Inappropriate conduct': 'Your account has been deleted for repeated inappropriate conduct.',
    Scamming: 'Your account has been deleted for scamming other users.',
    Phishing: 'Your account has been deleted for phishing or attempting to steal account credentials.',
    Grooming: 'Your account has been deleted for behavior that violates child safety policies.',
    Impersonation: 'Your account has been deleted for impersonation.',
    Privacy: 'Your account has been deleted for sharing personal information.',
    Compromised: 'Your account has been deleted because it was compromised and could not be secured.',
    'Adult Content': 'Your account has been deleted for uploading or sharing adult content.',
    'Sexual Content': 'Your account has been deleted for sexual or sexually suggestive content.',
    Inappropriate: 'Your account has been deleted for inappropriate content.',
    Discrimination: 'Your account has been deleted for discriminatory or hateful content.',
    'Self-Harm': 'Your account has been deleted for content related to self-harm.',
    'Real-Life Tragedy': 'Your account has been deleted for content about real-life tragedies.',
    Politics: 'Your account has been deleted for political content that violates Community Standards.',
    Exploiting: 'Your account has been deleted for exploiting after repeated violations.',
    Cheating: 'Your account has been deleted for cheating after repeated violations.',
    'Off-Site Links': 'Your account has been deleted for sharing prohibited off-site links.',
    Misleading: 'Your account has been deleted for misleading content or behavior.',
    RMT: 'Your account has been deleted for real-money trading.',
    'Encouraging Dangerous Behavior': 'Your account has been deleted for encouraging dangerous behavior.',
    DMCA: 'Your account has been deleted for repeat copyright infringement under the Repeat Infringer Policy.',
    Copyright: 'Your account has been deleted for uploading content that does not belong to you.',
    'Asset Ownership': 'Your account has been deleted for an asset ownership violation.',
    'Roblox ToS Violation': 'Your account has been deleted for violating the Roblox Terms of Use.',
    'Illegal Activity': 'Your account has been deleted for illegal activity on the platform.',
    'Unauthorized Charges': 'Your account has been deleted due to unauthorized or disputed charges.',
    'Alt Account': 'Your alternate account broke the rules. This account has been deleted as a result.',
    Other: 'Your account has been deleted for violating Roblox Community Standards.',
  };

  let fakeBanNoteManuallyEdited = false;
  let lastAutoFakeBanNote = '';

  function populateFakeBanReasonSelect(preserveReason) {
    const selectedReason = preserveReason || fakeBanReasonSelect.value || 'Other';
    fakeBanReasonSelect.innerHTML = '';

    FAKE_BAN_REASON_GROUPS.forEach(function (group) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = t(group.labelKey);

      group.reasons.forEach(function (reason) {
        const option = document.createElement('option');
        option.value = reason;
        option.textContent = reason;
        optgroup.appendChild(option);
      });

      fakeBanReasonSelect.appendChild(optgroup);
    });

    const reasonExists = Array.from(fakeBanReasonSelect.options).some(function (option) {
      return option.value === selectedReason;
    });
    fakeBanReasonSelect.value = reasonExists ? selectedReason : 'Other';
  }

  function getDefaultFakeBanNote(reason, banType) {
    const notes = banType === 'deleted' ? FAKE_BAN_DELETION_NOTES : FAKE_BAN_SUSPENSION_NOTES;
    return notes[reason] || notes.Other;
  }

  function applyDefaultFakeBanNote(force) {
    const banType = fakeBanTypeDeleted.checked ? 'deleted' : 'temporary';
    const reason = fakeBanReasonSelect.value || 'Other';
    const nextNote = getDefaultFakeBanNote(reason, banType);
    const currentNote = fakeBanNoteInput.value.trim();

    if (
      force ||
      !fakeBanNoteManuallyEdited ||
      !currentNote ||
      currentNote === lastAutoFakeBanNote
    ) {
      fakeBanNoteInput.value = nextNote;
      lastAutoFakeBanNote = nextNote;
      fakeBanNoteManuallyEdited = false;
    }
  }

  function updateUnbanDateFromDuration() {
    if (fakeBanTypeDeleted.checked || !fakeBanBanDateInput.value) {
      return;
    }

    const banDate = new Date(fakeBanBanDateInput.value);
    const durationDays = Number(fakeBanDurationSelect.value) || 7;
    if (isNaN(banDate.getTime())) {
      return;
    }

    const unbanDate = new Date(banDate.getTime());
    unbanDate.setDate(unbanDate.getDate() + durationDays);
    fakeBanUnbanDateInput.value = toDatetimeLocalValue(unbanDate.toISOString());
  }

  function toDatetimeLocalValue(value) {
    if (!value) {
      return '';
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return '';
    }

    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  }

  function getDefaultBanDateIso() {
    return new Date('2022-04-21T15:26:00').toISOString();
  }

  function getDefaultUnbanDateIso() {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    date.setHours(15, 26, 0, 0);
    return date.toISOString();
  }

  function updateFakeBanTypeFieldsVisibility() {
    const isDeleted = fakeBanTypeDeleted.checked;
    fakeBanTemporaryOnlyFields.forEach(function (field) {
      field.classList.toggle('is-hidden', isDeleted);
    });
    fakeBanBanDateLabel.setAttribute('data-i18n', isDeleted ? 'deletionDate' : 'banDate');
    fakeBanBanDateLabel.textContent = t(isDeleted ? 'deletionDate' : 'banDate');
    applyDefaultFakeBanNote(false);
    if (!isDeleted) {
      updateUnbanDateFromDuration();
    }
  }

  function updateFakeBanReviewFieldVisibility() {
    const hideReviewedActivity = fakeBanHideReviewedActivityCheckbox.checked;
    if (fakeBanReviewDateField) {
      fakeBanReviewDateField.classList.toggle('is-hidden', hideReviewedActivity);
    }
  }

  function setFakeBanPanelEnabled(enabled) {
    if (!fakeBanSettingsPanel) {
      return;
    }

    fakeBanSettingsPanel.classList.toggle('panel-disabled', !enabled);
  }

  function loadFakeBanSettings() {
    chrome.storage.sync.get(
      [
        'fakeBanEnabled',
        'fakeBanType',
        'fakeBanReason',
        'fakeBanDuration',
        'fakeBanModeratorNote',
        'fakeBanBanDate',
        'fakeBanUnbanDate',
        'fakeBanReviewDate',
        'fakeBanHideReviewedActivity',
      ],
      function (data) {
        fakeBanEnabledCheckbox.checked = !!data.fakeBanEnabled;
        setFakeBanPanelEnabled(!!data.fakeBanEnabled);

        const banType = data.fakeBanType === 'deleted' ? 'deleted' : 'temporary';
        fakeBanTypeTemporary.checked = banType === 'temporary';
        fakeBanTypeDeleted.checked = banType === 'deleted';

        const storedReason = data.fakeBanReason || 'Other';
        const reasonExists = Array.from(fakeBanReasonSelect.options).some(function (option) {
          return option.value === storedReason;
        });
        fakeBanReasonSelect.value = reasonExists ? storedReason : 'Other';
        fakeBanDurationSelect.value = String(data.fakeBanDuration || 7);
        fakeBanNoteInput.value =
          data.fakeBanModeratorNote || getDefaultFakeBanNote(fakeBanReasonSelect.value, banType);
        lastAutoFakeBanNote = fakeBanNoteInput.value;
        fakeBanNoteManuallyEdited = false;
        fakeBanBanDateInput.value = toDatetimeLocalValue(
          data.fakeBanBanDate || getDefaultBanDateIso()
        );
        fakeBanUnbanDateInput.value = toDatetimeLocalValue(
          data.fakeBanUnbanDate || getDefaultUnbanDateIso()
        );
        fakeBanReviewDateInput.value = toDatetimeLocalValue(
          data.fakeBanReviewDate || data.fakeBanBanDate || getDefaultBanDateIso()
        );
        fakeBanHideReviewedActivityCheckbox.checked = !!data.fakeBanHideReviewedActivity;

        updateFakeBanTypeFieldsVisibility();
        updateFakeBanReviewFieldVisibility();
      }
    );
  }

  fakeBanHideReviewedActivityCheckbox.addEventListener('change', updateFakeBanReviewFieldVisibility);

  fakeBanNoteInput.addEventListener('input', function () {
    fakeBanNoteManuallyEdited = true;
  });

  fakeBanReasonSelect.addEventListener('change', function () {
    applyDefaultFakeBanNote(true);
  });

  fakeBanDurationSelect.addEventListener('change', updateUnbanDateFromDuration);
  fakeBanBanDateInput.addEventListener('change', updateUnbanDateFromDuration);

  fakeBanEnabledCheckbox.addEventListener('change', function () {
    const enabled = fakeBanEnabledCheckbox.checked;
    setFakeBanPanelEnabled(enabled);

    chrome.storage.sync.set({ fakeBanEnabled: enabled }, function () {
      reloadActiveTab();
    });
  });

  fakeBanTypeTemporary.addEventListener('change', updateFakeBanTypeFieldsVisibility);
  fakeBanTypeDeleted.addEventListener('change', updateFakeBanTypeFieldsVisibility);

  saveFakeBanButton.addEventListener('click', function () {
    const banType = fakeBanTypeDeleted.checked ? 'deleted' : 'temporary';
    const note = fakeBanNoteInput.value.trim();
    const banDateValue = fakeBanBanDateInput.value;
    const unbanDateValue = fakeBanUnbanDateInput.value;
    const reviewDateValue = fakeBanReviewDateInput.value;

    if (!banDateValue) {
      showToast(t('toastSetBanDate'), 'error');
      return;
    }

    if (banType === 'temporary' && !unbanDateValue) {
      showToast(t('toastSetUnbanDate'), 'error');
      return;
    }

    setButtonLoading(saveFakeBanButton, true);
    chrome.storage.sync.set(
      {
        fakeBanEnabled: fakeBanEnabledCheckbox.checked,
        fakeBanType: banType,
        fakeBanReason: fakeBanReasonSelect.value || 'Other',
        fakeBanDuration: banType === 'temporary' ? Number(fakeBanDurationSelect.value) || 7 : 0,
        fakeBanModeratorNote:
          note || getDefaultFakeBanNote(fakeBanReasonSelect.value || 'Other', banType),
        fakeBanBanDate: new Date(banDateValue).toISOString(),
        fakeBanUnbanDate: banType === 'temporary' ? new Date(unbanDateValue).toISOString() : '',
        fakeBanReviewDate: new Date(reviewDateValue || banDateValue).toISOString(),
        fakeBanHideReviewedActivity: fakeBanHideReviewedActivityCheckbox.checked,
      },
      function () {
        setButtonLoading(saveFakeBanButton, false);
        showToast(t('toastFakeBanSaved'), 'success');
        reloadActiveTab();
      }
    );
  });

  function applyBadgeSelectionFromStorage(userId, data) {
    const verifiedBadge = document.getElementById('verified-badge');
    const robloxPlusBadge = document.getElementById('roblox-plus-badge');
    const noBadges = document.getElementById('no-badges');
    const profileBadges = data.profileBadges || {};
    const storedType = profileBadges[userId];
    const legacy = data[userId] || {};

    verifiedBadge.checked = false;
    robloxPlusBadge.checked = false;
    noBadges.checked = false;

    if (storedType === 'none' || storedType === 'noBadges') {
      noBadges.checked = true;
      return;
    }

    if (storedType === 'verified' || legacy.verified) {
      verifiedBadge.checked = true;
      return;
    }

    if (storedType === 'robloxPlus' || legacy.robloxPlus) {
      robloxPlusBadge.checked = true;
      return;
    }

    noBadges.checked = true;
  }

  function loadBadgeSettingsForUser(userId) {
    if (!userId) {
      return;
    }

    chrome.storage.sync.get(['profileBadges', userId], function (data) {
      badgeSettingsSection.style.display = 'block';
      applyBadgeSelectionFromStorage(userId, data);
    });
  }

  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    const activeTab = tabs[0];
    if (!activeTab || !activeTab.url) {
      return;
    }

    const match = activeTab.url.match(/\/users\/(\d+)/);
    if (match) {
      userIdInput.value = match[1];
      loadBadgeSettingsForUser(match[1]);
    }
  });

  // Проверка профиля и значков
  checkProfileButton.addEventListener('click', function () {
    const userId = userIdInput.value.trim();
    if (!userId) {
      showToast(t('toastInvalidUserId'), 'error');
      return;
    }

    loadBadgeSettingsForUser(userId);
    showToast(t('toastProfileLoaded'), 'success');
  });

  // Функция для сброса всех бейджей
  function resetBadges() {
    const verifiedBadge = document.getElementById('verified-badge');
    const robloxPlusBadge = document.getElementById('roblox-plus-badge');
    const noBadges = document.getElementById('no-badges');

    verifiedBadge.checked = false;
    robloxPlusBadge.checked = false;
    noBadges.checked = false;
  }

  document.getElementById('verified-badge').addEventListener('change', function () {
    if (this.checked) {
      resetBadges();
      this.checked = true;
    }
  });

  document.getElementById('roblox-plus-badge').addEventListener('change', function () {
    if (this.checked) {
      resetBadges();
      this.checked = true;
    }
  });

  document.getElementById('no-badges').addEventListener('change', function () {
    if (this.checked) {
      resetBadges();
      this.checked = true;
    }
  });

  // Сохранение значков
  saveBadgeButton.addEventListener('click', function () {
    const userId = userIdInput.value.trim();
    if (!userId) {
      showToast(t('toastInvalidUserId'), 'error');
      return;
    }

    // Получаем все возможные флажки
    const verifiedBadge = document.getElementById('verified-badge');
    const robloxPlusBadge = document.getElementById('roblox-plus-badge');
    const noBadges = document.getElementById('no-badges');

    let selectedBadge = '';

    if (verifiedBadge.checked) {
      selectedBadge = 'verified';
    } else if (robloxPlusBadge.checked) {
      selectedBadge = 'robloxPlus';
    } else if (noBadges.checked) {
      selectedBadge = 'noBadges';
    }

    // Если не был выбран ни один бейдж, показываем предупреждение
    if (!selectedBadge) {
      showToast(t('toastSelectBadge'), 'error');
      return;
    }

    setButtonLoading(saveBadgeButton, true);
    chrome.storage.sync.get(['profileBadges'], function (data) {
      const profileBadges = data.profileBadges || {};
      profileBadges[userId] = selectedBadge === 'noBadges' ? 'none' : selectedBadge;

      const legacySettings = { [userId]: { [selectedBadge]: true } };

      chrome.storage.sync.set(
        Object.assign({ profileBadges: profileBadges }, legacySettings),
        function () {
          setButtonLoading(saveBadgeButton, false);
          showToast(t('toastBadgesSaved'), 'success');
          reloadActiveTab();
        }
      );
    });
  });

  document.querySelectorAll('.lang-btn').forEach(function (button) {
    button.addEventListener('click', function () {
      const locale = button.getAttribute('data-locale');
      if (!locale || locale === currentPopupLocale) {
        return;
      }

      const selectedReason = fakeBanReasonSelect.value;
      setPopupLocale(locale, function () {
        populateFakeBanReasonSelect(selectedReason);
        updateFakeBanTypeFieldsVisibility();
        chrome.storage.sync.get(['promoCodes'], function (data) {
          renderPromoCodesTable(data.promoCodes || {});
        });
      });
    });
  });

  initPopupLocale(function () {
    populateFakeBanReasonSelect();
    loadFakeBanSettings();
    loadExtensionSettings();

    hideAllPages();
    const homePage = document.getElementById('home');
    if (homePage) {
      homePage.classList.add('active');
    }
    setActiveMenuItem();
  });
});
