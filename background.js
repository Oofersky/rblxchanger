// Статусы на русском с цветами
const statusLabels = {
  "clean": { label: "Чистый", color: "green" },
  "suspicious": { label: "Подозрительный", color: "orange" },
  "potential_scammer": { label: "Потенциальный скамер", color: "red" },
  "no_info": { label: "Нет информации", color: "gray" }
};

// Функция для загрузки данных из userdata.json
async function loadUserData() {
  try {
    const response = await fetch(chrome.runtime.getURL('userdata.json'));
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Ошибка при загрузке данных:", error);
    return [];
  }
}

// Пример функции для обновления статуса
async function updateStatus(userId, newStatus) {
  const data = await loadUserData();  // Загружаем данные из файла

  // Находим пользователя в данных
  const userIndex = data.findIndex(user => user.user_id === userId);
  
  if (userIndex !== -1) {
    // Обновляем статус пользователя
    data[userIndex].status = newStatus;
  } else {
    // Если пользователя нет в данных, добавляем его
    data.push({ user_id: userId, status: newStatus });
  }

  // Сохраняем обновленные данные обратно в userdata.json
  await saveUserData(data);
}

// Функция для сохранения данных в userdata.json
async function saveUserData(data) {
  try {
    const jsonData = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // Открываем ссылку для скачивания (запись в локальный файл невозможна в браузере)
    const a = document.createElement('a');
    a.href = url;
    a.download = 'userdata.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (error) {
    console.error("Ошибка при сохранении данных:", error);
  }
}

// Обработчик на изменение статуса (пример)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'updateStatus') {
    const { userId, newStatus } = message;
    updateStatus(userId, newStatus).then(() => {
      sendResponse({ success: true });
    }).catch(err => {
      console.error("Ошибка при обновлении статуса:", err);
      sendResponse({ success: false, error: err.message });
    });

    // Возвращаем true, чтобы обработать асинхронный ответ
    return true;
  }
});

chrome.runtime.onInstalled.addListener(() => {
  // Установка значений по умолчанию для настроек
  chrome.storage.local.get(['modalsEnabled', 'theme'], (settings) => {
    if (settings.modalsEnabled === undefined) {
      chrome.storage.local.set({ modalsEnabled: true });
    }
    if (settings.theme === undefined) {
      chrome.storage.local.set({ theme: 'light' });
    }
  });
});

// Пример использования настроек
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'getSettings') {
    chrome.storage.local.get(['modalsEnabled', 'theme'], (settings) => {
      sendResponse(settings);
    });
    return true; // Асинхронный ответ
  }
});
