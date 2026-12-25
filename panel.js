/* Panel de claves de Mekka [panel-claves-v1]. Esta página no guarda nada secreto: todo lo decide el servidor. */
(function(){
  'use strict';
  if(window.top !== window.self){ document.documentElement.textContent = ''; return; }        // no se deja meter dentro de otra página
  const URL_API = window.__PANEL_API || 'https://jizqysazuyudozvvmqkm.supabase.co/functions/v1/panel-claves';
  const $ = id => document.getElementById(id), VISTAS = ['espera', 'vEntrar', 'vCrear', 'vQr', 'vPanel'];
  let sesion = ''; try{ sesion = sessionStorage.getItem('s') || ''; }catch(_){}
  let modo = 'crear', alta = null, tipo = 'producto', reloj = 0;

  const ver = id => { VISTAS.forEach(v => $(v).classList.toggle('oculto', v !== id)); const i = $(id).querySelector('input:not([type=search])'); if(i && matchMedia('(hover:hover)').matches) i.focus(); };
  function guardarSesion(s){ sesion = s || ''; try{ sesion ? sessionStorage.setItem('s', sesion) : sessionStorage.removeItem('s'); }catch(_){} vigilar(); }
  async function api(accion, datos){
    let r;
    try{ r = await fetch(URL_API, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, sesion ? { 'x-sesion': sesion } : {}), body: JSON.stringify(Object.assign({ accion }, datos)) }); r = await r.json(); }
    catch(_){ throw new Error('No hay conexión con el servidor. Revisa tu internet.'); }
    if(!r.ok){ if(r.sesion === 'fin'){ fin('Tu sesión terminó. Entra otra vez.'); } throw new Error(r.error || 'No se pudo completar.'); }
    vigilar(); return r;
  }
  function fin(texto){ guardarSesion(''); limpiar(); if($('dlg').open) $('dlg').close(); ver('vEntrar'); aviso($('fEntrar'), texto, 'neutro'); }
  function vigilar(){ clearTimeout(reloj); if(sesion) reloj = setTimeout(() => fin('Se cerró la sesión por inactividad.'), 29 * 60000); }
  function limpiar(){ $('lista').textContent = ''; $('q').value = ''; $('bMsg').textContent = ''; $('lClave').textContent = ''; $('dListo').classList.add('oculto'); }
  const aviso = (f, t, c) => { const m = f.querySelector('.msg'); m.textContent = t || ''; m.className = 'msg ' + (c || ''); };
  async function enviar(f, fn){          // un solo envío a la vez y el error se ve en el mismo formulario
    const bs = f.querySelectorAll('button'), b = f.querySelector('[type=submit]'), t = b.textContent;
    f.querySelectorAll('.mal').forEach(x => x.classList.remove('mal'));
    const falta = [...f.querySelectorAll('input[required]')].find(x => !x.value.trim() && x.offsetParent);
    if(falta){ falta.classList.add('mal'); falta.focus(); aviso(f, 'Falta: ' + falta.closest('label').firstChild.textContent.trim().toLowerCase() + '.'); return; }
    aviso(f); bs.forEach(x => { x.disabled = true; }); b.textContent = 'Un momento…';
    try{ await fn(); }catch(e){ aviso(f, e.message); }
    bs.forEach(x => { x.disabled = false; }); b.textContent = t;
  }
  const entro = r => { guardarSesion(r.sesion); document.querySelectorAll('.puerta input').forEach(i => { i.value = ''; }); alta = null; $('qr').textContent = ''; $('qrTxt').textContent = ''; ver('vPanel'); };

  // ---------------------------------------------------------------- entrar y crear acceso
  $('fEntrar').addEventListener('submit', e => { e.preventDefault(); enviar(e.target, async () => {
    try{ entro(await api('entrar', { usuario: $('eUsuario').value, clave: $('eClave').value, totp: $('eTotp').value })); }catch(x){ $('eTotp').value = ''; throw x; } }); });
  function abrirCrear(m){
    modo = m; const nuevo = m === 'crear';
    $('cTitulo').textContent = nuevo ? 'Crea tu acceso' : 'Cambia tu contraseña';
    $('cTexto').textContent = nuevo ? 'Solo se hace una vez. Para comprobar que eres tú, el código llega a atencion@mekkacontrol.com.' : 'Necesitas el código que llega a atencion@mekkacontrol.com y el de tu teléfono.';
    $('cUsuarioL').classList.toggle('oculto', !nuevo); $('cUsuario').required = nuevo;
    $('cTotpL').classList.toggle('oculto', nuevo); $('cTotp').required = !nuevo;
    $('cVolver').classList.toggle('oculto', nuevo); $('cSeguir').textContent = nuevo ? 'Continuar' : 'Cambiar contraseña';
    aviso($('fCrear')); ver('vCrear');
  }
  $('irOlvide').addEventListener('click', () => abrirCrear('cambiar'));
  $('cVolver').addEventListener('click', () => ver('vEntrar'));
  $('cPedir').addEventListener('click', async e => {
    const b = e.target; b.disabled = true; aviso($('fCrear'));
    try{ await api('codigo'); aviso($('fCrear'), 'Código enviado. Vence en 15 minutos; revisa también el correo no deseado.', 'bien'); $('cCodigo').focus(); }catch(x){ aviso($('fCrear'), x.message); }
    setTimeout(() => { b.disabled = false; }, 5000);
  });
  $('fCrear').addEventListener('submit', e => { e.preventDefault(); enviar(e.target, async () => {
    if($('cClave').value !== $('cClave2').value) throw new Error('Las dos contraseñas no coinciden.');
    const d = { codigo: $('cCodigo').value, clave: $('cClave').value };
    if(modo === 'cambiar'){ entro(await api('cambiar', Object.assign(d, { totp: $('cTotp').value }))); return; }
    const r = await api('preparar', Object.assign(d, { usuario: $('cUsuario').value }));
    alta = { codigo: d.codigo };
    const img = new Image(); img.alt = 'Código QR para Google Authenticator'; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.qr);
    $('qr').replaceChildren(img); $('qrTxt').textContent = r.secreto; ver('vQr');
  }); });
  $('fQr').addEventListener('submit', e => { e.preventDefault(); enviar(e.target, async () => { entro(await api('activar', Object.assign({ totp: $('qTotp').value }, alta))); }); });
  $('salir').addEventListener('click', async () => { try{ await api('salir'); }catch(_){} fin('Sesión cerrada.'); });

  // ---------------------------------------------------------------- generar
  const NOMBRE = { producto: 'clave de producto', actualizacion: 'clave de actualización', whatsapp: 'clave para activar WhatsApp', multisucursal: 'clave para activar Multisucursal' };
  const MODS = { whatsapp: 'WhatsApp', multisucursal: 'Multisucursal' }, incluye = m => (m || '').split(',').filter(Boolean).map(x => MODS[x] || x).join(' y ');
  function abrir(t){
    tipo = t; const en = t === 'enlazar';
    $('dTitulo').textContent = en ? 'Enlazar una clave entregada' : 'Generar ' + NOMBRE[t];
    $('dClaveL').classList.toggle('oculto', !en); $('dClave').required = en; $('dOk').textContent = en ? 'Enlazar' : 'Generar'; $('dMods').classList.toggle('oculto', t !== 'producto');
    $('fClave').reset(); aviso($('fClave')); $('fClave').querySelectorAll('.mal').forEach(x => x.classList.remove('mal'));
    $('fClave').classList.remove('oculto'); $('dListo').classList.add('oculto'); $('dlg').showModal(); (en ? $('dClave') : $('dCorreo')).focus();
  }
  document.querySelectorAll('[data-tipo]').forEach(b => b.addEventListener('click', () => abrir(b.dataset.tipo)));
  $('enlazar').addEventListener('click', () => abrir('enlazar'));
  document.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', () => $('dlg').close()));
  const mensaje = r => 'Hola, esta es tu ' + NOMBRE[r.tipo] + ' de Mekka Fitness Control para ' + (r.gimnasio || 'tu gimnasio') + ':\n\n' + r.clave + '\n\n' + (r.tipo === 'producto' ? 'Escríbela cuando el instalador te la pida. Sirve para una computadora.' + (incluye(r.modulos) ? ' Incluye ' + incluye(r.modulos) + '.' : '') : r.tipo === 'actualizacion' ? 'Úsala en Mekka, en Configuración › General › Actualizaciones. Sirve una sola vez.' : 'Úsala en Mekka, en Configuración › ' + MODS[r.tipo] + ' › Ya tengo mi clave. Sirve para una computadora.');
  const wa = r => 'https://wa.me/' + r.telefono + '?text=' + encodeURIComponent(mensaje(r));
  $('fClave').addEventListener('submit', e => { e.preventDefault(); enviar(e.target, async () => {
    const d = { correo: $('dCorreo').value, gimnasio: $('dGym').value, telefono: $('dTel').value }, en = tipo === 'enlazar';
    const r = await api(en ? 'enlazar' : 'generar', Object.assign(d, en ? { clave: $('dClave').value } : { tipo, modulos: [...$('dMods').querySelectorAll('input:checked')].map(x => x.value) }));
    $('lTitulo').textContent = en ? 'Clave enlazada' : 'Clave lista'; $('lDe').textContent = r.gimnasio + ' · ' + r.correo + (incluye(r.modulos) ? ' · Incluye ' + incluye(r.modulos) : ''); $('lClave').textContent = r.clave;
    $('lAntes').classList.toggle('oculto', !r.antes); $('lAntes').textContent = r.antes ? 'Este correo ya tenía ' + r.antes + ' ' + (r.antes === 1 ? NOMBRE[r.tipo] : NOMBRE[r.tipo].replace(/^clave/, 'claves')) + ' antes de esta.' : '';
    $('lWa').href = wa(r); $('lCopiar').textContent = 'Copiar clave'; $('lCopiar').onclick = () => copiar(r.clave, $('lCopiar'));
    $('fClave').classList.add('oculto'); $('dListo').classList.remove('oculto'); $('lCopiar').focus();
  }); });
  async function copiar(t, b){
    const antes = b.textContent;
    try{ await navigator.clipboard.writeText(t); b.textContent = 'Copiada'; }catch(_){ b.textContent = 'Selecciónala y copia'; }
    setTimeout(() => { b.textContent = antes; }, 1800);
  }

  // ---------------------------------------------------------------- buscar
  const EST = { libre: 'Sin usar', reservada: 'Instalándose', activada: 'Instalada', usada: 'Usada', revocada: 'Desactivada' };
  const fecha = s => s ? new Date(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const tel = t => t && t.startsWith('52') && t.length === 12 ? t.slice(2, 4) + ' ' + t.slice(4, 8) + ' ' + t.slice(8) : (t || '');
  const el = (t, c, x) => { const n = document.createElement(t); if(c) n.className = c; if(x != null) n.textContent = x; return n; };
  $('fBuscar').addEventListener('submit', async e => {
    e.preventDefault(); const m = $('bMsg'), b = e.target.querySelector('button'); b.disabled = true; $('lista').textContent = ''; m.className = 'msg neutro'; m.textContent = 'Buscando…';
    try{
      const l = (await api('buscar', { q: $('q').value })).resultados;
      m.textContent = l.length ? '' : 'No hay claves con ese dato. Prueba con el correo, el número o el nombre del gimnasio.';
      l.forEach(r => {
        const c = el('article', 'res'), cab = el('div', 'cab'), e2 = r.estado || 'libre';
        cab.append(el('b', '', r.gimnasio || r.correo || 'Venta de la tienda'), el('span', 'est ' + (e2 === 'activada' ? 'usada' : e2), EST[e2] || e2));
        const N = NOMBRE[r.tipo]; c.append(cab, el('div', 'datos', [N.charAt(0).toUpperCase() + N.slice(1), incluye(r.modulos) ? 'Incluye ' + incluye(r.modulos) : '', r.gimnasio ? r.correo : '', tel(r.telefono), r.nota].filter(Boolean).join(' · ')),
          el('div', 'datos', 'Creada el ' + fecha(r.creada) + (r.usada ? ' · ' + (r.tipo === 'producto' ? 'Instalada' : 'Usada') + ' el ' + fecha(r.usada) : '')));
        const k = el('div', 'k');
        if(r.clave){ const cp = el('button', 'btn mini sec', 'Copiar'); cp.type = 'button'; cp.onclick = () => copiar(r.clave, cp); k.append(el('code', '', r.clave), cp);
          if(r.telefono){ const w = el('a', 'btn mini sec', 'WhatsApp'); w.href = wa(r); w.target = '_blank'; w.rel = 'noopener noreferrer'; k.append(w); } }
        else k.append(el('p', 'txt', 'La clave completa solo está en el correo que recibió el cliente. Si la tienes, enlázala abajo.'));
        c.append(k); $('lista').append(c);
      });
    }catch(x){ m.className = 'msg'; m.textContent = x.message; }
    b.disabled = false;
  });

  (async () => {
    if(sesion){ vigilar(); ver('vPanel'); return; }
    try{ (await api('estado')).configurado ? ver('vEntrar') : abrirCrear('crear'); }catch(x){ $('espera').textContent = x.message; }
  })();
})();
