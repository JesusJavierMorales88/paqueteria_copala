const API = '/seguimiento-paquetes-copala/public/api'; // ajusta si difiere

let estadoActual = 'pendiente';
let paqueteSeleccionado = null;

// === Utilidades ===
async function apiFetch(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Error');
  return data.data;
}

function fmtFecha(f) {
  if (!f) return '';
  const [y, m, d] = f.split(' ')[0].split('-');
  return `${d}/${m}/${y}`;
}

// === Tablas ===
async function cargarTabla() {
  const tbody = document.querySelector('#tabla tbody');
  tbody.innerHTML = '<tr><td colspan="7">Cargando...</td></tr>';
  
  try {
    const rows = await apiFetch(`${API}/paquetes?estado=${estadoActual}`);
    
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7">Sin registros</td></tr>';
    } else if (estadoActual === 'entregado') {
      // --- MAGIA: SEPARAR ENTREGADOS DE HOY Y ENTREGADOS DE REZAGO ---
      const hoyStr = new Date().toLocaleDateString('fr-CA');
      
      const entregadosHoy = rows.filter(r => r.fecha_registro === hoyStr);
      const entregadosRezago = rows.filter(r => r.fecha_registro < hoyStr);

      let html = '';
      if (entregadosHoy.length > 0) {
        html += `<tr><td colspan="7" style="background:#ecfdf5; font-weight:bold; color:#047857;">--- Entregados de la lista de HOY ---</td></tr>`;
        html += entregadosHoy.map(r => filaHTML(r)).join('');
      }
      if (entregadosRezago.length > 0) {
        html += `<tr><td colspan="7" style="background:#ccfbf1; font-weight:bold; color:#0f766e; border-top:2px solid #ccc;">--- Entregados de REZAGO (días anteriores) ---</td></tr>`;
        html += entregadosRezago.map(r => filaHTML(r)).join('');
      }
      
      tbody.innerHTML = html;
      
    } else {
      // Vista normal (pendientes y rezagos)
      tbody.innerHTML = rows.map(r => filaHTML(r)).join('');
    }
    
    // Enganchar botones
    tbody.querySelectorAll('[data-entregar]').forEach(btn => {
      btn.addEventListener('click', () => abrirModal(Number(btn.dataset.entregar), rows));
    });
    
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7">Error: ${e.message}</td></tr>`;
  }

  // Actualizamos los contadores
  await actualizarContadores();
}
/*
async function cargarTabla() {
  const tbody = document.querySelector('#tabla tbody');
  tbody.innerHTML = '<tr><td colspan="7">Cargando...</td></tr>';
  
  try {
    // 1. Cargar la tabla actual
    const rows = await apiFetch(`${API}/paquetes?estado=${estadoActual}`);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7">Sin registros</td></tr>';
    } else {
      tbody.innerHTML = rows.map(r => filaHTML(r)).join('');
      
      // Enganchar botones de Entregar y Revertir
      tbody.querySelectorAll('[data-entregar]').forEach(btn => {
        btn.addEventListener('click', () => abrirModal(Number(btn.dataset.entregar), rows));
      });
      tbody.querySelectorAll('[data-revertir]').forEach(btn => {
        btn.addEventListener('click', () => revertirEntrega(Number(btn.dataset.revertir)));
      });
    }

    // 2. Actualizar los contadores del dashboard
    await actualizarContadores();

  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7">Error: ${e.message}</td></tr>`;
  }
}
*/
// NUEVA FUNCIÓN PARA LOS CONTADORES
async function actualizarContadores() {
  try {
    const pendientes = await apiFetch(`${API}/paquetes?estado=pendiente`);
    const entregados = await apiFetch(`${API}/paquetes?estado=entregado`);
    const rezagos    = await apiFetch(`${API}/paquetes?estado=rezago`);

    const hoyStr = new Date().toLocaleDateString('fr-CA');

    // 1. Entregados que su fecha de REGISTRO es hoy
    const contEntHoy = entregados.filter(p => p.fecha_registro === hoyStr).length;

    // 2. Entregados que su fecha de REGISTRO es anterior a hoy (rezagos)
    const contEntRezago = entregados.filter(p => p.fecha_registro < hoyStr).length;

    document.getElementById('contadorPendientes').textContent = pendientes.length;
    document.getElementById('contadorEntregadosHoy').textContent = contEntHoy;
    document.getElementById('contadorRezagosEntregados').textContent = contEntRezago;
    document.getElementById('contadorRezagos').textContent = rezagos.length;

  } catch (e) {
    console.error('Error al actualizar contadores:', e);
  }
}
/*async function actualizarContadores() {
  try {
    // Traemos todos los pendientes, entregados y rezagos por separado
    const pendientes = await apiFetch(`${API}/paquetes?estado=pendiente`);
    const entregados = await apiFetch(`${API}/paquetes?estado=entregado`);
    const rezagos    = await apiFetch(`${API}/paquetes?estado=rezago`);

    // Contamos cuántos entregados son de HOY
    //const hoyStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const hoyStr = new Date().toLocaleDateString('fr-CA');
    const entregadosHoy = entregados.filter(p => p.fecha_entrega && p.fecha_entrega.startsWith(hoyStr)).length;

    // Pintamos los números en el HTML
    document.getElementById('contadorPendientes').textContent = pendientes.length;
    document.getElementById('contadorEntregados').textContent = entregadosHoy;
    document.getElementById('contadorRezagos').textContent = rezagos.length;

  } catch (e) {
    console.error('Error al actualizar contadores:', e);
  }
}
*/
/*async function cargarTabla() {
  const tbody = document.querySelector('#tabla tbody');
  tbody.innerHTML = '<tr><td colspan="7">Cargando...</td></tr>';
  try {
    const rows = await apiFetch(`${API}/paquetes?estado=${estadoActual}`);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7">Sin registros</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(r => filaHTML(r)).join('');
    tbody.querySelectorAll('[data-entregar]').forEach(btn => {
      btn.addEventListener('click', () => abrirModal(Number(btn.dataset.entregar), rows));
    });
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7">Error: ${e.message}</td></tr>`;
  }
}*/

function filaHTML(r) {
  const antig = r.estado === 'rezago'
    ? `<span style="color:#b45309;font-weight:600">${r.dias_antiguedad} días</span>`
    : '';
  const estadoTxt = r.estado === 'entregado'
    ? `Entregado ${fmtFecha(r.fecha_entrega)}<br><small>${r.guia_entrega || 'sin guía'}</small>`
    : '';
  const boton = r.estado !== 'entregado'
    ? `<button class="btn btn-ok" data-entregar="${r.id}">Entregar</button>`
    : '';
  return `<tr class="${r.estado}">
    <td>${r.folio}</td>
    <td>${r.nombre}</td>
    <td>${r.telefono || ''}</td>
    <td>${fmtFecha(r.fecha_registro)}</td>
    <td>${antig}</td>
    <td>${estadoTxt}</td>
    <td>${boton}</td>
  </tr>`;
}

// === Tabs ===
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    estadoActual = tab.dataset.estado;
    cargarTabla();
  });
});

// === Buscador ===
// === Buscador ===
/*const inputBuscar = document.getElementById('inputBuscar');
const contResultados = document.getElementById('resultadosBusqueda');
let timerBuscar = null;

inputBuscar.addEventListener('input', () => {
  clearTimeout(timerBuscar);
  const q = inputBuscar.value.trim();

  if (q.length < 2) {
    contResultados.innerHTML = '';
    contResultados.style.display = 'none';
    return;
  }

  timerBuscar = setTimeout(async () => {
    contResultados.style.display = 'block'; // Mostrar el contenedor
    contResultados.innerHTML = '<p style="padding:10px;">Buscando...</p>';
    
    try {
      const rows = await apiFetch(`${API}/buscar?nombre=${encodeURIComponent(q)}`);
      
      if (!rows.length) {
        contResultados.innerHTML = '<p style="padding:10px;">Sin coincidencias</p>';
        return;
      }

      // Aquí generamos la lista
      contResultados.innerHTML = '<h3 style="padding:10px; margin:0; border-bottom:1px solid #ccc;">Resultados</h3>' + rows.map(r => `
        <div style="padding:12px; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; background:#fff;">
          <div>
            <strong>${r.nombre}</strong> <small>(${r.estado})</small><br>
            <small style="color:#666;">Folio ${r.folio} · ${fmtFecha(r.fecha_registro)}</small>
          </div>
          <button class="btn btn-ok" data-entregar="${r.id}">Entregar</button>
        </div>
      `).join('');

      // Agregar evento a los botones
      contResultados.querySelectorAll('[data-entregar]').forEach(btn => {
        btn.addEventListener('click', () => {
          abrirModal(Number(btn.dataset.entregar), rows);
          contResultados.style.display = 'none'; // Ocultar al seleccionar
          inputBuscar.value = '';
        });
      });
    } catch (e) {
      contResultados.innerHTML = `<p style="padding:10px; color:red;">Error: ${e.message}</p>`;
    }
  }, 300);
});*/
/* NUEVA MODIFICACION */

// === Buscador ===
/*const inputBuscar = document.getElementById('inputBuscar');
const contResultados = document.getElementById('resultadosBusqueda');
let timerBuscar = null;

if (!inputBuscar) {
  console.error('❌ No se encontró #inputBuscar en el HTML');
}
if (!contResultados) {
  console.error('❌ No se encontró #resultadosBusqueda en el HTML');
}

inputBuscar.addEventListener('input', () => {
  clearTimeout(timerBuscar);
  const q = inputBuscar.value.trim();

  if (q.length < 2) {
    contResultados.innerHTML = '';
    return;
  }

  timerBuscar = setTimeout(async () => {
    contResultados.innerHTML = '<p>Buscando...</p>';
    try {
      const url = `${API}/buscar?nombre=${encodeURIComponent(q)}`;
      console.log('🔍 GET', url);
      const rows = await apiFetch(url);
      console.log('✅ Resultados:', rows);

      if (!rows.length) {
        contResultados.innerHTML = '<p>Sin coincidencias</p>';
        return;
      }

      contResultados.innerHTML = '<h3>Resultados</h3>' + rows.map(r => `
        <div class="resultado-item">
          <div>
            <strong>${r.nombre}</strong>
            <span class="badge ${r.estado}">${r.estado}</span><br>
            <small>Folio ${r.folio} · ${fmtFecha(r.fecha_registro)}</small>
          </div>
          <button class="btn btn-ok" data-entregar="${r.id}">Entregar</button>
        </div>
      `).join('');

      contResultados.querySelectorAll('[data-entregar]').forEach(btn => {
        btn.addEventListener('click', () => abrirModal(Number(btn.dataset.entregar), rows));
      });
    } catch (e) {
      console.error('❌ Error en búsqueda:', e);
      contResultados.innerHTML = `<p style="color:red">Error: ${e.message}</p>`;
    }
  }, 300);
});*/
/*
const inputBuscar = document.getElementById('inputBuscar');
let timerBuscar = null;
inputBuscar.addEventListener('input', () => {
  clearTimeout(timerBuscar);
  const q = inputBuscar.value.trim();
  const cont = document.getElementById('resultadosBusqueda');
  if (q.length < 2) { cont.innerHTML = ''; return; }
  timerBuscar = setTimeout(async () => {
    try {
      const rows = await apiFetch(`${API}/buscar?nombre=${encodeURIComponent(q)}`);
      if (!rows.length) { cont.innerHTML = '<p>Sin coincidencias</p>'; return; }
      cont.innerHTML = '<h3>Resultados</h3>' + rows.map(r =>
        `<div style="background:#fff;padding:10px;margin:6px 0;border-radius:6px;">
          <strong>${r.nombre}</strong> — ${fmtFecha(r.fecha_registro)} (${r.estado})
          <button class="btn btn-ok" data-entregar="${r.id}" style="float:right">Entregar</button>
        </div>`
      ).join('');
      cont.querySelectorAll('[data-entregar]').forEach(btn => {
        btn.addEventListener('click', () => abrirModal(Number(btn.dataset.entregar), rows));
      });
    } catch (e) {
      cont.innerHTML = `<p>Error: ${e.message}</p>`;
    }
  }, 300);
});
*/
/*BUSCADOR */
// === Buscador ===
const inputBuscar = document.getElementById('inputBuscar');
const contResultados = document.getElementById('resultadosBusqueda');
let timerBuscar = null;

inputBuscar.addEventListener('input', () => {
  clearTimeout(timerBuscar);
  const q = inputBuscar.value.trim();

  if (q.length < 2) {
    contResultados.innerHTML = '';
    contResultados.style.display = 'none';
    return;
  }

  timerBuscar = setTimeout(async () => {
    contResultados.style.display = 'block'; 
    contResultados.innerHTML = '<p style="padding:10px;">Buscando...</p>';
    
    try {
      const rows = await apiFetch(`${API}/buscar?nombre=${encodeURIComponent(q)}`);
      
      if (!rows.length) {
        contResultados.innerHTML = '<p style="padding:10px;">Sin coincidencias</p>';
        return;
      }

      // AQUÍ ESTÁ EL CÓDIGO QUE FALTABA
      contResultados.innerHTML = '<h3 style="padding:10px; margin:0; border-bottom:1px solid #ccc;">Resultados</h3>' + rows.map(r => `
        <div style="padding:12px; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; background:#fff;">
          <div>
            <strong>${r.nombre}</strong> <small>(${r.estado})</small><br>
            <small style="color:#666;">Folio ${r.folio} · ${fmtFecha(r.fecha_registro)}</small>
          </div>
          ${r.estado !== 'entregado' 
            ? `<button class="btn btn-ok" data-entregar="${r.id}">Entregar</button>` 
            : `<span style="color:#059669; font-size:0.85rem; font-weight:bold;">✅ Entregado</span>`
          }
        </div>
      `).join('');

      // Agregar evento a los botones
      contResultados.querySelectorAll('[data-entregar]').forEach(btn => {
        btn.addEventListener('click', () => {
          abrirModal(Number(btn.dataset.entregar), rows);
          contResultados.style.display = 'none'; 
          inputBuscar.value = '';
        });
      });
    } catch (e) {
      contResultados.innerHTML = `<p style="padding:10px; color:red;">Error: ${e.message}</p>`;
    }
  }, 300);
});
// === Modal entrega ===
function abrirModal(id, rows) {
  const p = rows.find(r => r.id === id);
  if (!p) return;
  paqueteSeleccionado = p;
  document.getElementById('mFolio').textContent = p.folio;
  document.getElementById('mNombre').textContent = p.nombre;
  document.getElementById('mFecha').textContent = fmtFecha(p.fecha_registro);
  document.getElementById('mGuia').value = '';
  document.getElementById('modalEntrega').classList.remove('hidden');
  setTimeout(() => document.getElementById('mGuia').focus(), 100);
}

document.getElementById('btnCancelar').addEventListener('click', () => {
  document.getElementById('modalEntrega').classList.add('hidden');
  paqueteSeleccionado = null;
});


/*AGREGARMOS CAMBIO PARA QUE SE VAYAN A REZAGO */
document.getElementById('btnConfirmar').addEventListener('click', async () => {
  if (!paqueteSeleccionado) return;
  const guia = document.getElementById('mGuia').value.trim();
  
  // Capturamos el tipo de entrega
  const tipo = document.querySelector('input[name="tipoEntrega"]:checked').value;

  if (!guia && !confirm('No escaneaste guía. ¿Continuar sin guía?')) return;

  try {
    await apiFetch(`${API}/entregar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        id: paqueteSeleccionado.id, 
        guia: guia,
        tipo_entrega: tipo 
      })
    });
    
    document.getElementById('modalEntrega').classList.add('hidden');
    paqueteSeleccionado = null;
    inputBuscar.value = '';
    contResultados.innerHTML = '';
    cargarTabla();
  } catch (e) {
    alert('Error: ' + e.message);
  }
});

// document.getElementById('btnConfirmar').addEventListener('click', async () => {
//   if (!paqueteSeleccionado) return;
//   const guia = document.getElementById('mGuia').value.trim();
//   if (!guia && !confirm('No escaneaste guía. ¿Continuar sin guía?')) return;
//   try {
//     await apiFetch(`${API}/entregar`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ id: paqueteSeleccionado.id, guia })
//     });
//     document.getElementById('modalEntrega').classList.add('hidden');
//     paqueteSeleccionado = null;
//     inputBuscar.value = '';
//     document.getElementById('resultadosBusqueda').innerHTML = '';
//     cargarTabla();
//   } catch (e) {
//     alert('Error: ' + e.message);
//   }
// });

document.getElementById('mGuia').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('btnConfirmar').click();
});

// === Importar Excel ===
document.getElementById('btnImportar').addEventListener('click', () => {
  document.getElementById('fileExcel').click();
});
document.getElementById('fileExcel').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const form = new FormData();
  form.append('archivo', file);
  try {
    const res = await fetch(`${API}/import`, { method: 'POST', body: form });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    const r = data.data;
    let msg = `✅ Importados: ${r.importados}`;
    if (r.rechazados.length) msg += `\n⚠️ Rechazados:\n` + r.rechazados.join('\n');
    alert(msg);
    cargarTabla();
  } catch (e) {
    alert('Error: ' + e.message);
  } finally {
    e.target.value = '';
  }
});

// === Cerrar día ===
document.getElementById('btnCerrarDia').addEventListener('click', async () => {
  if (!confirm('¿Cerrar el día? Los pendientes de días anteriores pasarán a rezago.')) return;
  try {
    const r = await apiFetch(`${API}/cerrar-dia`, { method: 'POST' });
    alert(`Día cerrado. Paquetes movidos a rezago: ${r.movidos}`);
    cargarTabla();
  } catch (e) {
    alert('Error: ' + e.message);
  }
});

// === Init ===
cargarTabla();