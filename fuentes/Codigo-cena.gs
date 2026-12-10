/** @OnlyCurrentDoc */
/**
 * CENA DE FIN DE AÑO · LA FEDERACIÓN — Programa de la planilla (Google Apps Script)
 * Guarda las confirmaciones de la invitación cena-federacion.html.
 *
 * Hojas que arma solo:
 *   - Confirmaciones: una fila por invitado (si vuelve a confirmar con el mismo nombre y cuartel, se actualiza).
 *   - Hospedaje: una fila por PERSONA que necesita hotel (titular y acompañante por separado).
 *     Columnas pensadas para la app de rooming: se trae pegando el link de esta hoja en "Personas".
 *
 * Puesta en marcha:
 *   1. Planilla nueva en Google Sheets > Extensiones > Apps Script. Borrar lo que hay y pegar TODO esto.
 *   2. Elegir la función "configurar" y tocar Ejecutar (la primera vez pide permisos).
 *   3. Implementar > Nueva implementación > Aplicación web. Ejecutar como: Yo. Acceso: Cualquier persona.
 *   4. Copiar la dirección que termina en /exec y pasársela a Claude (va en la invitación).
 */

const H_CONF = 'Confirmaciones';
const H_HOSP = 'Hospedaje';
const COL_CONF = ['Fecha respuesta', 'Nombre y apellido', 'Cuartel', 'Cargo', 'Celular', 'Asiste', 'Personas',
  'Acompañante', 'Hospedaje', 'DNI', 'Género', 'DNI acompañante', 'Género acompañante', 'Menú especial', 'Mensaje'];
const COL_HOSP = ['Nombre y apellido', 'DNI', 'Género', 'Cargo', 'Cuartel', 'Celular', 'Notas', 'Clave'];

function configurar() {
  hoja(H_CONF, COL_CONF);
  hoja(H_HOSP, COL_HOSP);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const h1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (h1 && h1.getLastRow() === 0) ss.deleteSheet(h1);
  Logger.log('Listo. Ahora: Implementar > Nueva implementación > Aplicación web.');
}

function hoja(nombre, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) h = ss.insertSheet(nombre);
  if (h.getLastRow() === 0) {
    h.appendRow(cols);
    h.setFrozenRows(1);
    h.getRange(1, 1, 1, cols.length).setFontWeight('bold');
  }
  return h;
}

function doGet() { return salida({ ok: true, evento: 'Cena de fin de año · La Federación' }); }

function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents || '{}'); } catch (err) { p = {}; }
  try {
    if (p.accion === 'subirFoto') return salida(Object.assign({ ok: true }, subirFoto(p)));
    if (p.accion !== 'confirmar') throw new Error('Acción desconocida.');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { guardar(p); } finally { lock.releaseLock(); }
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false, error: String((err && err.message) || err) });
  }
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function limpio(v, max) { return String(v == null ? '' : v).replace(/^[=+\-@]+/, '').trim().slice(0, max || 120); }
function clave(nombre, cuartel) {
  return (nombre + '|' + cuartel).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9|]+/g, ' ').trim();
}

function guardar(p) {
  const d = {
    nombre: limpio(p.nombre, 80), cuartel: limpio(p.cuartel, 100), cargo: limpio(p.cargo, 80), tel: limpio(p.telefono, 30),
    asiste: p.asiste === 'si' ? 'Sí' : 'No', cant: p.asiste === 'si' ? Number(p.cantidad) || 1 : 0,
    acomp: limpio(p.acompNombre, 80), hosp: p.asiste === 'si' ? (p.hospedaje === 'si' ? 'Con hospedaje' : 'Sin hospedaje') : '',
    dni: limpio(p.dni, 12), gen: limpio(p.genero, 10), acompDni: limpio(p.acompDni, 12), acompGen: limpio(p.acompGenero, 10),
    menu: limpio(p.menu, 60), msj: limpio(p.mensaje, 500)
  };
  if (!d.nombre || !d.cuartel) throw new Error('Faltan el nombre o el cuartel.');
  const k = clave(d.nombre, d.cuartel);

  // Confirmaciones: actualiza si ya respondió
  const hc = hoja(H_CONF, COL_CONF);
  const fila = [new Date(), d.nombre, d.cuartel, d.cargo, d.tel, d.asiste, d.cant, d.acomp, d.hosp,
    d.dni, d.gen, d.acompDni, d.acompGen, d.menu === 'Ninguno' ? '' : d.menu, d.msj];
  const vals = hc.getDataRange().getValues();
  let n = 0;
  for (let i = 1; i < vals.length; i++) if (clave(String(vals[i][1]), String(vals[i][2])) === k) { n = i + 1; break; }
  if (n) hc.getRange(n, 1, 1, fila.length).setValues([fila]); else hc.appendRow(fila);

  // Hospedaje: se borran las filas anteriores de este invitado y se vuelven a poner
  const hh = hoja(H_HOSP, COL_HOSP);
  const hv = hh.getDataRange().getValues();
  for (let i = hv.length - 1; i >= 1; i--) if (String(hv[i][7]) === k) hh.deleteRow(i + 1);
  if (d.hosp === 'Con hospedaje') {
    hh.appendRow([d.nombre, d.dni, d.gen, d.cargo, d.cuartel, d.tel, '', k]);
    if (d.acomp) hh.appendRow([d.acomp, d.acompDni, d.acompGen, 'Acompañante', d.cuartel, '', 'Acompañante de ' + d.nombre, k]);
  }
}

/* =====================================================================
 * ENVÍO DE LA INVITACIÓN POR MAIL (desde la cuenta de secretaría)
 * Hoja "Invitados": Nombre | Mail | Mail alternativo | Grupo | Cargo | Link | Enviado
 * Menú "Invitación" en la planilla:
 *   - Mandarme una prueba: llega un mail de ejemplo a esta cuenta.
 *   - Enviar a los que faltan: manda a cada invitado sin fecha en "Enviado".
 * ===================================================================== */
const H_INV = 'Invitados';
const COL_INV = ['Nombre', 'Mail', 'Mail alternativo', 'Grupo', 'Cargo', 'Link', 'Enviado'];
const URL_INV = 'https://evocard.com.ar/cena-federacion.html';
const LOGO = 'https://evocard.com.ar/fed/logo-fed-oro.png';
const ASUNTO = 'Invitación · Cena de fin de año 2026 de la Federación';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Invitación')
    .addItem('Mandarme una prueba', 'enviarPrueba')
    .addItem('Enviar a los que faltan', 'enviarFaltantes')
    .addItem('Mandar recordatorio a los que no contestaron', 'enviarRecordatorio')
    .addSeparator()
    .addItem('Cargar lista inicial de invitados', 'cargarInvitados')
    .addToUi();
}

function linkDe(nombre) { return URL_INV + '?n=' + encodeURIComponent(nombre); }

function cargarInvitados() {
  const h = hoja(H_INV, COL_INV);
  if (h.getLastRow() > 1) { Logger.log('La hoja Invitados ya tiene gente. No se cargó nada.'); return; }
  const filas = LISTA_INICIAL.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], linkDe(r[0]), '']; });
  h.getRange(2, 1, filas.length, COL_INV.length).setValues(filas);
  h.autoResizeColumns(1, 5);
  Logger.log(filas.length + ' invitados cargados.');
}

function cuerpoMail(nombre, aviso) {
  const link = linkDe(nombre);
  return '<div style="background:#0C1120;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">'
    + (aviso ? '<p style="max-width:520px;margin:0 auto 14px;text-align:center;font-size:14px;line-height:1.5;color:#E0C27A">' + aviso + '</p>' : '')
    + '<div style="max-width:520px;margin:0 auto;background:#151C30;border:1px solid #3a3520;border-radius:14px;padding:30px 24px;text-align:center;color:#F5EFE2">'
    + '<img src="' + LOGO + '" width="120" alt="La Federación" style="display:block;margin:0 auto 18px">'
    + '<p style="margin:0 0 6px;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#B5B0A4">Hola ' + esc(nombre) + '</p>'
    + '<p style="margin:0 0 4px;font-size:15px;color:#D8D2C4"><b style="color:#F5EFE2">La Federación</b> tiene el agrado de invitarte a la</p>'
    + '<h1 style="margin:6px 0 2px;font-family:Georgia,serif;font-size:32px;line-height:1.15;color:#F5EFE2">Cena de <i style="color:#E0C27A">fin de año</i></h1>'
    + '<p style="margin:0 0 18px;font-family:Georgia,serif;font-size:40px;font-weight:bold;color:#D4B062">2026</p>'
    + '<p style="margin:0 0 4px;font-size:16px;color:#F5EFE2"><b>Sábado 19 de diciembre · 21 h</b></p>'
    + '<p style="margin:0 0 22px;font-size:15px;color:#B5B0A4">Club Progreso · Salto</p>'
    + '<a href="' + link + '" style="display:inline-block;background:#D4B062;color:#141414;text-decoration:none;font-weight:bold;letter-spacing:1px;padding:14px 26px;border-radius:999px;font-size:14px">VER INVITACIÓN Y CONFIRMAR</a>'
    + '<p style="margin:22px 0 0;font-size:13px;line-height:1.5;color:#B5B0A4">Podés venir con un acompañante. Si necesitás hospedaje, indicalo al confirmar.</p>'
    + '</div>'
    + '<p style="max-width:520px;margin:14px auto 0;text-align:center;font-size:11px;color:#6f6b62">Si el botón no funciona, copiá este enlace en el navegador:<br>' + link + '</p>'
    + '</div>';
}
function textoMail(nombre) {
  return 'Hola ' + nombre + ':\n\nLa Federación tiene el agrado de invitarte a la Cena de fin de año 2026.\n'
    + 'Sábado 19 de diciembre, 21 h · Club Progreso, Salto.\n\nVer la invitación y confirmar: ' + linkDe(nombre)
    + '\n\nPodés venir con un acompañante. Si necesitás hospedaje, indicalo al confirmar.';
}
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function mandar(para, nombre, recordatorio) {
  const aviso = recordatorio ? 'Todavía no recibimos tu respuesta. ¿Nos confirmás si venís? Así podemos organizar las mesas y el hospedaje.' : '';
  MailApp.sendEmail({ to: para, subject: (recordatorio ? 'Recordatorio · ' : '') + ASUNTO, htmlBody: cuerpoMail(nombre, aviso),
    body: (aviso ? aviso + '\n\n' : '') + textoMail(nombre), name: 'Federación de Bomberos Voluntarios PBA' });
}

function enviarPrueba() {
  const yo = Session.getActiveUser().getEmail();
  mandar(yo, 'Nombre de Prueba');
  SpreadsheetApp.getActive().toast('Se mandó una prueba a ' + yo);
}

function enviarFaltantes() {
  const h = hoja(H_INV, COL_INV);
  const v = h.getDataRange().getValues();
  const pend = [];
  for (let i = 1; i < v.length; i++) if (v[i][0] && String(v[i][1]).indexOf('@') > 0 && !v[i][6]) pend.push(i);
  const ui = SpreadsheetApp.getUi();
  if (!pend.length) { ui.alert('No hay invitados pendientes de envío.'); return; }
  if (ui.alert('Se van a enviar ' + pend.length + ' invitaciones por mail. ¿Seguimos?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  let ok = 0; const errores = [];
  pend.forEach(function (i) {
    const nombre = String(v[i][0]).trim();
    const mails = [v[i][1]].concat(String(v[i][2] || '').split(/[,;\s]+/)).map(function (m) { return String(m).trim(); })
      .filter(function (m, k, a) { return m.indexOf('@') > 0 && a.indexOf(m) === k; });
    try {
      mandar(mails.join(','), nombre);
      h.getRange(i + 1, 7).setValue(new Date());
      if (!v[i][5]) h.getRange(i + 1, 6).setValue(linkDe(nombre));
      ok++;
    } catch (e) { errores.push(nombre + ': ' + e.message); }
  });
  ui.alert('Enviadas: ' + ok + (errores.length ? '\nCon error: ' + errores.length + '\n' + errores.join('\n') : '') + '\nMails que quedan hoy: ' + MailApp.getRemainingDailyQuota());
}

/* =====================================================================
 * ÁLBUM DE FOTOS: los invitados suben fotos desde la invitación (QR en las mesas)
 * Se guardan en la carpeta de Drive "Cena fin de año 2026 - Fotos" de esta cuenta.
 * Para cerrar el álbum: en Archivo > Configuración del proyecto > Propiedades, poner album_abierto = no.
 * ===================================================================== */
const MAX_FOTOS = 3000;
const MAX_FOTO_BYTES = 8 * 1024 * 1024;

function carpetaFotos() {
  const pr = PropertiesService.getScriptProperties();
  const id = pr.getProperty('carpeta_fotos');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* la borraron: se crea otra */ } }
  const c = DriveApp.createFolder('Cena fin de año 2026 - Fotos');
  pr.setProperty('carpeta_fotos', c.getId());
  return c;
}

function subirFoto(p) {
  const pr = PropertiesService.getScriptProperties();
  if (String(pr.getProperty('album_abierto') || 'si').toLowerCase() === 'no') throw new Error('El álbum de fotos está cerrado.');
  const tipo = String(p.tipo || 'image/jpeg');
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo)) throw new Error('Solo se pueden subir fotos.');
  const bytes = Utilities.base64Decode(String(p.datos || ''));
  if (!bytes.length) throw new Error('No llegó ninguna foto.');
  if (bytes.length > MAX_FOTO_BYTES) throw new Error('La foto es demasiado grande.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const n = Number(pr.getProperty('fotos_subidas')) || 0;
    if (n >= MAX_FOTOS) throw new Error('El álbum ya está lleno.');
    const autor = limpio(p.autor, 60).replace(/[\\/:*?"<>|]/g, '');
    const ext = tipo === 'image/png' ? 'png' : tipo === 'image/webp' ? 'webp' : 'jpg';
    const nombre = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH.mm.ss') + (autor ? ' - ' + autor : '') + '.' + ext;
    const f = carpetaFotos().createFile(Utilities.newBlob(bytes, tipo, nombre));
    if (autor) f.setDescription('Subida por ' + autor);
    pr.setProperty('fotos_subidas', String(n + 1));
    return { foto: { id: f.getId() } };
  } finally { lock.releaseLock(); }
}

/* Ejecutar una vez desde el editor: da el permiso de Google Drive y crea la carpeta del álbum. */
function autorizarAlbum() { Logger.log('Carpeta del álbum: ' + carpetaFotos().getUrl()); }

/* ---------- Recordatorio: reenvía la invitación solo a los invitados de la hoja Invitados que no confirmaron ----------
 * Se compara por nombre (sin tildes ni mayúsculas) con las confirmaciones y con los acompañantes anotados.
 * Anota la fecha en la columna "Recordatorio" (H). */
function normNombre(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }

function enviarRecordatorio() {
  const ui = SpreadsheetApp.getUi();
  const conf = hoja(H_CONF, COL_CONF).getDataRange().getValues();
  const ya = {};
  for (let i = 1; i < conf.length; i++) { ya[normNombre(conf[i][1])] = true; if (conf[i][7]) ya[normNombre(conf[i][7])] = true; }
  const h = hoja(H_INV, COL_INV);
  if (h.getRange(1, 8).getValue() !== 'Recordatorio') h.getRange(1, 8).setValue('Recordatorio').setFontWeight('bold');
  const v = h.getDataRange().getValues();
  const pend = [];
  for (let i = 1; i < v.length; i++) if (v[i][0] && String(v[i][1]).indexOf('@') > 0 && !ya[normNombre(v[i][0])]) pend.push(i);
  if (!pend.length) { ui.alert('Todos los invitados de la lista ya contestaron.'); return; }
  if (ui.alert('Se va a mandar un recordatorio a ' + pend.length + ' invitados que todavía no contestaron. ¿Seguimos?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  let ok = 0; const errores = [];
  pend.forEach(function (i) {
    const nombre = String(v[i][0]).trim();
    const mails = [v[i][1]].concat(String(v[i][2] || '').split(/[,;\s]+/)).map(function (m) { return String(m).trim(); })
      .filter(function (m, k, a) { return m.indexOf('@') > 0 && a.indexOf(m) === k; });
    try { mandar(mails.join(','), nombre, true); h.getRange(i + 1, 8).setValue(new Date()); ok++; }
    catch (e) { errores.push(nombre + ': ' + e.message); }
  });
  ui.alert('Recordatorios enviados: ' + ok + (errores.length ? '\nCon error: ' + errores.length + '\n' + errores.join('\n') : '') + '\nMails que quedan hoy: ' + MailApp.getRemainingDailyQuota());
}
