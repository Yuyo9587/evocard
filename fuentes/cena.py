"""Invitación especial: Cena de fin de año 2026 de la Federación (FABVPBA). No va a la página de venta.
Uso: python3 cena.py <carpeta de salida>      (usa logo-fed-oro.png de esta carpeta)
Las confirmaciones van a la planilla del evento (programa: Codigo-cena.gs). Las personas que piden
hospedaje quedan en la hoja "Hospedaje", lista para traer desde la app de rooming."""
import sys, os, base64
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from base import armar, cuenta_regresiva, ESQUELETO
from modelos import MODELOS, txt, inv, mapa
from album import agregar

# ===== Datos del evento (se cambian acá) =====
PLANILLA = "https://script.google.com/macros/s/AKfycbzArGCP5039Cz5DYVp2x0MlalYZIXTOuLe6k_MuO_kfyexb81nS2LKcoMXpEGZafqpq/exec"   # dirección /exec del programa de la planilla. Vacía = boceto (no guarda nada)
LUGAR = "Club Progreso"
DIRECCION = "Salto, Provincia de Buenos Aires"
MAPA = "Club Progreso, Salto, Buenos Aires"
MAPA_LINK = "https://maps.app.goo.gl/oRgBhJ6Lrt8aehHN7"   # link de Google Maps que pasó Luis
FECHA_LARGA = "Sábado 19 de diciembre"
FECHA_CORTA = "Sáb 19 · 12 · 2026"
HORA = "21:00"
INSCRIPCION_CERRADA = True   # True = ya no se puede confirmar (el álbum de fotos sigue andando)
HOTELES = [
  ("Hotel Claus", "Laprida 431, Salto", "Hotel Claus, Laprida 431, Salto, Buenos Aires"),
  ("Hotel Río", "Av. Costanera y Ruta 32, Salto", "Hotel Río, Av. Costanera y Ruta 32, Salto, Buenos Aires"),
  ("Hotel Motelsa", "Ruta 31 km 124, Salto", "Hotel Motelsa, Ruta 31 km 124, Salto, Buenos Aires"),
]
# =============================================

LOGO = "data:image/png;base64," + base64.b64encode(open(os.path.join(AQUI, "logo-fed-oro.png"), "rb").read()).decode()
B = MODELOS["brindis"]

css = B["css"].replace("--acc:#E3C27A", "--acc:#D4B062").replace("--hl:#E3C27A", "--hl:#E0C27A")
css_extra = B["css_extra"] + """
.escudo{width:150px;height:auto;display:block;margin:22px auto 4px;filter:drop-shadow(0 8px 24px rgba(212,176,98,.25))}
.quien{font-family:var(--f-sans);font-size:.95rem;color:var(--muted);max-width:30ch;margin:16px auto 0;line-height:1.5}
.quien b{color:var(--ink);font-weight:600}
.env .seal{overflow:hidden;width:96px;height:96px;margin:-48px 0 0 -48px;background:#0C1120;border:2px solid #D4B062}
.env .seal img{width:88%;height:88%;object-fit:contain}
.lugar p{color:var(--muted)}
.opc{display:grid;gap:8px}
.opc .choice span{display:block;width:100%;text-align:left;padding:12px 16px}
.opc .choice small{display:block;font-size:.82rem;opacity:.8;margin-top:2px}
.fila2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.bloque{border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;gap:14px;background:rgba(255,255,255,.02)}
.bloque > p{font-family:var(--f-sans);font-size:.72rem;letter-spacing:.2em;text-transform:uppercase;color:var(--hl)}
footer .escudo{width:120px;margin-top:14px}
.hotel{margin-top:14px;padding:20px 22px} .hotel h3{font-size:1.3rem}
@media (max-width:380px){.fila2{grid-template-columns:1fr}}"""

def campo(id_, etq, extra=""):
    return f'<div class="campo"><label for="{id_}">{etq}</label><input type="text" id="{id_}" maxlength="80" {extra}></div>'

def genero(id_):
    return f'<div class="campo"><label for="{id_}">Género</label><select id="{id_}"><option value="">Elegí</option><option>Hombre</option><option>Mujer</option></select></div>'

HOTELES_HTML = "\n      ".join(f'<div class="card lugar hotel"><h3>{n}</h3><p>{d}</p><a target="_blank" rel="noopener" href="{mapa(q)}">Cómo llegar</a></div>' for n, d, q in HOTELES)

cuerpo = f"""<main>
  <section class="portada">
    <div class="wrap">
      <p class="saludo" id="saludo">¡Hola!</p>
      <img class="escudo" src="{LOGO}" alt="Escudo de la Federación de Asociaciones de Bomberos Voluntarios de la Provincia de Buenos Aires">
      <p class="quien"><b>La Federación</b> tiene el agrado de invitarte a la</p>
      <h1 class="titulo">Cena de<br><em>fin de año</em></h1>
      <p class="anio">2026</p>
      <p class="fecha-grande">{FECHA_CORTA}</p>
      <p class="invita">Cerramos un año de trabajo, compromiso y servicio. Queremos celebrarlo juntos, compartiendo la mesa con quienes hacen grande al Sistema.</p>
    </div>
  </section>

{cuenta_regresiva("Falta poco", "Cuenta regresiva")}

  <section class="banda">
    <div class="wrap">
      <span class="lab">Dónde</span>
      <h2>El lugar</h2>
      <div class="card lugar">
        <span class="hora">{FECHA_LARGA} · {HORA} h</span>
        <h3>{LUGAR}</h3>
        <p>{DIRECCION}</p>
        <a target="_blank" rel="noopener" href="{MAPA_LINK}">Cómo llegar</a>
      </div>
      <div class="datos-utiles">
        <div><b>Acompañante</b><span>La invitación es para vos y una persona más. Avisanos al confirmar.</span></div>
        <div><b>Hospedaje</b><span>Si necesitás alojamiento esa noche, indicalo al confirmar y te reservamos lugar en uno de los hoteles.</span></div>
      </div>
    </div>
  </section>

  <section>
    <div class="wrap">
      <span class="lab">Hospedaje</span>
      <h2>Los hoteles</h2>
      <p class="sub">El alojamiento será en uno de estos tres hoteles de Salto. Si pediste hospedaje, te vamos a avisar en cuál quedaste asignado.</p>
      {HOTELES_HTML}
    </div>
  </section>

  <section id="confirmar">
    <div class="wrap">
      <span class="lab">Asistencia</span>
      <h2>¿Nos acompañás?</h2>
      <p class="sub" id="lugares">Confirmá tu asistencia para que podamos organizar las mesas y el hospedaje.</p>
      <div class="card" id="rsvpCard">
        <form id="rsvp" novalidate>
          <div class="campo" id="campoNombre">
            <label for="nombreInv">Tu nombre y apellido</label>
            <input type="text" id="nombreInv" maxlength="80" autocomplete="name">
          </div>
          {campo("cuartel", "Cuartel o institución", 'placeholder="Ej: Bomberos Voluntarios de Salto"')}
          {campo("cargo", "Cargo (opcional)", 'placeholder="Ej: Presidente, Jefe de Cuerpo"')}
          {campo("telefono", "Celular", 'inputmode="tel" autocomplete="tel" maxlength="30"')}
          <fieldset>
            <legend>¿Asistís a la cena?</legend>
            <div class="choices">
              <label class="choice"><input type="radio" name="asiste" id="asisteSi" value="si"><span>Sí, voy</span></label>
              <label class="choice"><input type="radio" name="asiste" id="asisteNo" value="no"><span>No puedo ir</span></label>
            </div>
          </fieldset>
          <fieldset data-si>
            <legend>¿Venís con acompañante?</legend>
            <div class="choices">
              <label class="choice"><input type="radio" name="acomp" id="acompNo" value="no" checked><span>Voy solo/a</span></label>
              <label class="choice"><input type="radio" name="acomp" id="acompSi" value="si"><span>Con acompañante</span></label>
            </div>
          </fieldset>
          <div data-si data-acomp hidden>{campo("acompNombre", "Nombre y apellido del acompañante")}</div>
          <fieldset data-si>
            <legend>¿Necesitás hospedaje?</legend>
            <div class="opc">
              <label class="choice"><input type="radio" name="hosp" id="hospSi" value="si"><span>Con hospedaje<small>Necesito alojamiento en el hotel</small></span></label>
              <label class="choice"><input type="radio" name="hosp" id="hospNo" value="no"><span>Sin hospedaje<small>Solo voy a la cena</small></span></label>
            </div>
          </fieldset>
          <div class="bloque" data-si data-hosp hidden>
            <p>Datos para el hotel</p>
            <div class="fila2">{campo("dni", "Tu DNI", 'inputmode="numeric" maxlength="12"')}{genero("genero")}</div>
            <div class="fila2" data-acomp hidden>{campo("acompDni", "DNI del acompañante", 'inputmode="numeric" maxlength="12"')}{genero("acompGenero")}</div>
          </div>
          <div class="campo" data-si>
            <label for="menu">¿Alguien necesita un menú especial?</label>
            <select id="menu"><option>Ninguno</option><option>Vegetariano</option><option>Vegano</option><option>Sin TACC (celíaco)</option><option>Otro (lo aclaro en el mensaje)</option></select>
          </div>
          <div class="campo">
            <label for="mensaje">Un mensaje para la organización</label>
            <textarea id="mensaje" rows="3" placeholder="Opcional"></textarea>
          </div>
          <select id="cant" hidden><option value="1">1</option><option value="2">2</option></select>
          <p class="err" id="rsvpErr" role="alert"></p>
          <button class="btn" type="submit">Enviar confirmación</button>
        </form>
      </div>
      <p class="fine" id="finePersonal">Si después cambia algo, podés volver a confirmar con el mismo nombre y se actualiza.</p>
    </div>
  </section>
</main>

<footer>
  <p class="lab">¡Los esperamos!</p>
  <img class="escudo" src="{LOGO}" alt="La Federación">
</footer>"""

if INSCRIPCION_CERRADA:
    cuerpo = (cuerpo
      .replace("<h2>¿Nos acompañás?</h2>", "<h2>Inscripción cerrada</h2>")
      .replace('<p class="sub" id="lugares">Confirmá tu asistencia para que podamos organizar las mesas y el hospedaje.</p>',
               '<p class="sub" id="lugares">Ya cerramos la confirmación de asistencia. ¡Gracias a todos los que respondieron!</p>')
      .replace('<form id="rsvp" novalidate>',
               '<div class="gracias"><h3>¡Nos vemos el sábado!</h3><p>Si ya confirmaste, no tenés que hacer nada más. Si pediste hospedaje, te vamos a avisar en cuál de los hoteles quedaste.</p><p class="fine">Ante cualquier cambio o consulta, comunicate con la Federación.</p></div>\n        <form id="rsvp" novalidate hidden>')
      .replace('<p class="fine" id="finePersonal">', '<p class="fine" id="finePersonal" hidden>')
      .replace("La invitación es para vos y una persona más. Avisanos al confirmar.", "La invitación es para vos y una persona más.")
      .replace("Si necesitás alojamiento esa noche, indicalo al confirmar y te reservamos lugar en uno de los hoteles.", "Quienes pidieron hospedaje al confirmar tienen lugar en uno de los hoteles.")
      .replace("Si pediste hospedaje, te vamos a avisar en cuál quedaste asignado.", "Si pediste hospedaje, te vamos a avisar en cuál quedaste asignado."))

extra_js = r"""/* ===== Confirmación de la cena: sin link personal, cada uno completa sus datos ===== */
const PLANILLA = "__PLANILLA__";
const CERRADA = __CERRADA__;   /* inscripción cerrada: no se manda nada */
INV.planilla = PLANILLA;   /* lo usa el álbum de fotos */
const $$ = s => [...document.querySelectorAll(s)];
const marcado = n => (document.querySelector('input[name="' + n + '"]:checked') || {}).value || "";
function verCampos(){
  const si = marcado("asiste") !== "no", acomp = marcado("acomp") === "si", hosp = marcado("hosp") === "si";
  $$("[data-si]").forEach(e => e.hidden = !si);
  $$("[data-acomp]").forEach(e => e.hidden = !si || !acomp);
  $$("[data-hosp]").forEach(e => e.hidden = !si || !hosp);
  $$("[data-hosp] [data-acomp]").forEach(e => e.hidden = !si || !hosp || !acomp);
}
iniciarInvitado = function(){
  const n = (new URLSearchParams(location.search).get("n") || "").trim().slice(0, 80);
  $("#sobreNombre").textContent = n ? "Para " + n : "Para vos";
  $("#saludo").textContent = n ? "Hola " + n : "¡Hola!";
  if(n) $("#nombreInv").value = n;
  if(PLANILLA) $("#ribbon").hidden = true;
  $$('input[type="radio"]').forEach(r => r.addEventListener("change", verCampos));
  verCampos();
};
/* Toma el envío antes que el formulario genérico */
document.addEventListener("submit", async e => {
  if(e.target.id !== "rsvp") return;
  e.preventDefault(); e.stopImmediatePropagation();
  if(CERRADA) return;
  const err = $("#rsvpErr"), v = id => ($("#" + id).value || "").trim();
  const asiste = marcado("asiste"), acomp = marcado("acomp") === "si", hosp = marcado("hosp");
  const falta = (msg, id) => { err.textContent = msg; if(id) $("#" + id).focus(); };
  if(!v("nombreInv")) return falta("Escribí tu nombre y apellido.", "nombreInv");
  if(!v("cuartel")) return falta("Escribí tu cuartel o institución.", "cuartel");
  if(!asiste) return falta("Elegí si asistís a la cena.");
  if(asiste === "si"){
    if(acomp && !v("acompNombre")) return falta("Escribí el nombre de tu acompañante.", "acompNombre");
    if(!hosp) return falta("Elegí si necesitás hospedaje.");
    if(hosp === "si"){
      if(!v("dni")) return falta("Para el hotel necesitamos tu DNI.", "dni");
      if(!v("genero")) return falta("Elegí tu género (es para armar las habitaciones).", "genero");
      if(acomp && !v("acompDni")) return falta("Falta el DNI de tu acompañante.", "acompDni");
      if(acomp && !v("acompGenero")) return falta("Elegí el género de tu acompañante.", "acompGenero");
    }
  }
  err.textContent = "";
  const si = asiste === "si";
  const datos = { accion: "confirmar", nombre: v("nombreInv"), cuartel: v("cuartel"), cargo: v("cargo"), telefono: v("telefono"),
    asiste, cantidad: si ? (acomp ? 2 : 1) : 0, hospedaje: si ? hosp : "",
    dni: si && hosp === "si" ? v("dni") : "", genero: si && hosp === "si" ? v("genero") : "",
    acompNombre: si && acomp ? v("acompNombre") : "", acompDni: si && acomp && hosp === "si" ? v("acompDni") : "",
    acompGenero: si && acomp && hosp === "si" ? v("acompGenero") : "",
    menu: si ? v("menu") : "", mensaje: v("mensaje") };
  const boton = $("#rsvp").querySelector('button[type="submit"]');
  if(PLANILLA){
    boton.disabled = true; boton.textContent = "Enviando…";
    try{
      const r = await fetch(PLANILLA, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(datos) });
      const j = await r.json(); if(!j.ok) throw new Error(j.error || "No se pudo guardar tu respuesta.");
    }catch(x){
      err.textContent = (x && x.message && !/fetch/i.test(x.message)) ? x.message : "No se pudo enviar. Revisá tu conexión e intentá de nuevo.";
      boton.disabled = false; boton.textContent = "Enviar confirmación"; return;
    }
  }
  const esc = t => { const s = document.createElement("span"); s.textContent = t; return s.innerHTML; };
  const nota = PLANILLA ? "" : '<p class="fine">Boceto: en la invitación real esta respuesta queda guardada en la planilla de la Federación.</p>';
  const det = si ? "Confirmaste " + (acomp ? "2 lugares (vos y " + esc(datos.acompNombre) + ")" : "1 lugar") + (hosp === "si" ? ", con hospedaje" : ", sin hospedaje") + "." : "Gracias por avisarnos.";
  $("#rsvpCard").innerHTML = '<div class="gracias"><h3>' + (si ? "¡Nos vemos en la cena!" : "¡Te vamos a extrañar!") + "</h3><p>" + det + "</p>"
    + (si && hosp === "si" ? "<p>Te vamos a avisar en cuál de los tres hoteles quedaste asignado.</p>" : "")
    + '<p class="fine">Si algo cambia, recargá la página y confirmá de nuevo con el mismo nombre.</p>' + nota + "</div>";
  $("#finePersonal").hidden = true;
}, true);
""".replace("__PLANILLA__", PLANILLA).replace("__CERRADA__", "true" if INSCRIPCION_CERRADA else "false")

m = dict(
  titulo="Cena de fin de año 2026 · La Federación",
  fuentes=B["fuentes"], css=css, css_extra=css_extra,
  sello=f'<img src="{LOGO}" alt="">',
  cuerpo=cuerpo,
  ribbon="Boceto · invitación de prueba para la cena de fin de año de la Federación",
  inv=inv(invitado="", lugares=2, fechaEvento="2026-12-19T21:00:00-03:00", fechaFin="2026-12-20T02:00:00-03:00",
          titulo="Cena de fin de año · La Federación", lugarAgenda=f"{LUGAR}, {MAPA}", horaFiesta=HORA),
  txt=txt(saludo="Hola", saludoGenerico="¡Hola!"),
  musica=B["musica"], deco=B["deco"].replace("227,194,122", "212,176,98"),
  extra_js=extra_js,
)

html = agregar(armar(m), sub="Durante la cena, subí acá tus fotos. Todas van a un mismo álbum de la Federación.")
html = html.replace("Álbum de la fiesta", "Álbum de la cena")
dest = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "..")
open(os.path.join(dest, "cena-federacion.html"), "w", encoding="utf8").write(ESQUELETO + html + "\n</body>\n</html>\n")
print(len(html))
