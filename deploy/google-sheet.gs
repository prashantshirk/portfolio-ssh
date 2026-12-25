const VISIT_COLUMNS = ['Time', 'IP', 'City', 'Region', 'Country', 'Network'];
const MESSAGE_COLUMNS = ['Time', 'From', 'Message', 'IP', 'City', 'Country'];

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  [['Visits', VISIT_COLUMNS], ['Messages', MESSAGE_COLUMNS]].forEach(([name, columns]) => {
    if (book.getSheetByName(name)) return;
    const sheet = book.insertSheet(name);
    sheet.appendRow(columns);
    sheet.setFrozenRows(1);
  });
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty('SECRET')) properties.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  properties.setProperty('SHEET_ID', book.getId());
  locate('8.8.8.8');
  MailApp.getRemainingDailyQuota();
  console.log('SHEET_SECRET=' + properties.getProperty('SECRET'));
}

function locate(ip) {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(ip);
  if (cached) return JSON.parse(cached);
  try {
    const place = JSON.parse(UrlFetchApp.fetch('https://ipwho.is/' + encodeURIComponent(ip), { muteHttpExceptions: true }).getContentText());
    if (!place.success) return {};
    const { city, region, country, connection } = place;
    const found = { city, region, country, network: connection && connection.isp };
    cache.put(ip, JSON.stringify(found), 21600);
    return found;
  } catch (err) {
    return {};
  }
}

const asText = (value) => {
  const text = String(value || '');
  return /^[=+\-@']/.test(text) ? "'" + text : text;
};

const reply = (body) => ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);

function doPost(event) {
  const properties = PropertiesService.getScriptProperties();
  let data;
  try {
    data = JSON.parse(event.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad request' });
  }
  if (!data.secret || data.secret !== properties.getProperty('SECRET')) return reply({ ok: false, error: 'wrong secret' });

  const { ip, contact, message } = data;
  const { city, region, country, network } = locate(ip);
  const isMessage = data.type === 'message';
  const row = isMessage ? [contact, message, ip, city, country] : [ip, city, region, country, network];

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    SpreadsheetApp.openById(properties.getProperty('SHEET_ID'))
      .getSheetByName(isMessage ? 'Messages' : 'Visits')
      .appendRow([new Date(), ...row.map(asText)]);
  } finally {
    lock.releaseLock();
  }

  if (isMessage) {
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'New message from your terminal portfolio', `${contact}\n${city || 'Unknown city'}, ${country || 'unknown country'}\n\n${message}`);
    } catch (err) {
      console.error(err);
    }
  }
  return reply({ ok: true });
}
