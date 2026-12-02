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
