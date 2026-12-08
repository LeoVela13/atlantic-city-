
/* =========================================================
   ATLANTIC CITY - CRM
   Archivo: admin/js/app.js
   Supabase + Dashboard + CRUD
========================================================= */

(() => {
  "use strict";

  // -------------------------------------------------------
  // 1. CONEXIÓN
  // -------------------------------------------------------

  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
    console.error("No se encontró la configuración de Supabase.");
    return;
  }

  const db = window.supabaseClient;

  const pageContent = document.getElementById("page-content");
  const pageTitle = document.getElementById("page-title");
  const crumb = document.getElementById("crumb");
  const navigation = document.getElementById("navigation");
  const recordDialog = document.getElementById("record-dialog");
  const recordForm = document.getElementById("record-form");
  const dialogTitle = document.getElementById("dialog-title");
  const formFields = document.getElementById("form-fields");
  const toast = document.getElementById("toast");

  if (!pageContent || !navigation) {
    console.error("No se encontraron los elementos principales del CRM.");
    return;
  }

  let currentPage = "dashboard";
  let currentTable = null;
  let editingRecord = null;
  let toastTimer = null;

  // -------------------------------------------------------
  // 2. CONFIGURACIÓN DE MÓDULOS
  // -------------------------------------------------------

  const modules = {
    cliente: {
      title: "Clientes",
      table: "cliente",
      id: "id_cliente",
      prefix: "CLI",
      columns: [
        ["id_cliente", "Código"],
        ["tipo_documento", "Tipo de documento"],
        ["dni", "Número de documento"],
        ["nombre", "Nombre"],
        ["apellidos", "Apellidos"],
        ["telefono", "Teléfono"],
        ["correo", "Correo"]
      ],
      fields: [
        { name: "tipo_documento", label: "Tipo de documento", type: "select", options: ["DNI", "CE", "PASAPORTE"], required: true },
        { name: "dni", label: "Número de documento", required: true },
        { name: "nombre", label: "Nombre", required: true },
        { name: "apellidos", label: "Apellidos", required: true },
        { name: "telefono", label: "Teléfono" },
        { name: "correo", label: "Correo", type: "email" },
        { name: "direccion", label: "Dirección" }
      ],
      search: ["tipo_documento", "dni", "nombre", "apellidos", "correo", "telefono"]
    },

    visita: {
      title: "Visitas",
      table: "visita",
      id: "id_visita",
      prefix: "VIS",
      columns: [
        ["id_visita", "Código"],
        ["id_cliente", "Cliente"],
        ["fecha", "Fecha"],
        ["hora", "Hora"],
        ["observaciones", "Observaciones"]
      ],
      fields: [
        {
          name: "id_cliente",
          label: "Cliente",
          type: "relation",
          table: "cliente",
          value: "id_cliente",
          text: row => `${row.nombre} ${row.apellidos}`
        },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "hora", label: "Hora", type: "time" },
        { name: "observaciones", label: "Observaciones", type: "textarea" }
      ],
      search: ["id_visita", "id_cliente", "observaciones"]
    },

    promocion: {
      title: "Promociones",
      table: "promocion",
      id: "id_promocion",
      prefix: "PRO",
      columns: [
        ["id_promocion", "Código"],
        ["nombre", "Nombre"],
        ["tipo", "Tipo"],
        ["estado", "Estado"],
        ["fecha_inicio", "Inicio"],
        ["fecha_fin", "Fin"]
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true },
        { name: "tipo", label: "Tipo", required: true },
        { name: "descripcion", label: "Descripción", type: "textarea" },
        { name: "criterio", label: "Criterio", type: "textarea" },
        { name: "fecha_inicio", label: "Fecha de inicio", type: "date" },
        { name: "fecha_fin", label: "Fecha de fin", type: "date" },
        {
          name: "estado",
          label: "Estado",
          type: "select",
          options: ["Activa", "Inactiva", "Finalizada"]
        }
      ],
      search: ["nombre", "tipo", "estado", "descripcion"]
    },

    segmento: {
      title: "Segmentos",
      table: "segmento",
      id: "id_segmento",
      prefix: "SEG",
      columns: [
        ["id_segmento", "Código"],
        ["nombre", "Nombre"],
        ["id_segmento_padre", "Segmento padre"],
        ["vigencia", "Vigencia"],
        ["descripcion", "Descripción"]
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true },
        {
          name: "id_segmento_padre",
          label: "Segmento padre",
          type: "relation",
          table: "segmento",
          value: "id_segmento",
          text: row => row.nombre,
          nullable: true
        },
        { name: "descripcion", label: "Descripción", type: "textarea" },
        { name: "criterios", label: "Criterios", type: "textarea" },
        { name: "vigencia", label: "Vigencia (días)", type: "number" }
      ],
      search: ["nombre", "descripcion", "criterios"]
    },

    interaccion: {
      title: "Interacciones",
      table: "interaccion",
      id: "id_interaccion",
      prefix: "INT",
      columns: [
        ["id_interaccion", "Código"],
        ["id_cliente", "Cliente"],
        ["id_empleado", "Empleado"],
        ["fecha_hora", "Fecha y hora"],
        ["descripcion", "Descripción"]
      ],
      fields: [
        {
          name: "id_cliente",
          label: "Cliente",
          type: "relation",
          table: "cliente",
          value: "id_cliente",
          text: row => `${row.nombre} ${row.apellidos}`
        },
        {
          name: "id_empleado",
          label: "Empleado",
          type: "relation",
          table: "empleado",
          value: "id_empleado",
          text: row => `${row.nombre} ${row.apellidos}`
        },
        {
          name: "fecha_hora",
          label: "Fecha y hora",
          type: "datetime-local",
          required: true
        },
        {
          name: "descripcion",
          label: "Descripción",
          type: "textarea",
          required: true
        }
      ],
      search: ["id_interaccion", "descripcion"]
    },

    incidencia: {
      title: "Incidencias",
      table: "incidencia",
      id: "id_incidencia",
      prefix: "INC",
      columns: [
        ["id_incidencia", "Código"],
        ["id_cliente", "Cliente"],
        ["id_empleado", "Empleado"],
        ["fecha_hora", "Fecha y hora"],
        ["tipo", "Tipo"],
        ["descripcion", "Descripción"],
        ["estado", "Estado"],
        ["solucion", "Solución"]
      ],
      fields: [
        {
          name: "id_cliente",
          label: "Cliente",
          type: "relation",
          table: "cliente",
          value: "id_cliente",
          text: row => `${row.nombre} ${row.apellidos}`
        },
        {
          name: "id_empleado",
          label: "Empleado",
          type: "relation",
          table: "empleado",
          value: "id_empleado",
          text: row => `${row.nombre} ${row.apellidos}`
        },
        {
          name: "fecha_hora",
          label: "Fecha y hora",
          type: "datetime-local",
          required: true
        },
        { name: "tipo", label: "Tipo", required: true },
        { name: "descripcion", label: "Descripción", type: "textarea" },
        {
          name: "estado",
          label: "Estado",
          type: "select",
          options: ["Pendiente", "En proceso", "Resuelta"],
          required: true
        },
        { name: "solucion", label: "Solución", type: "textarea" }
      ],
      search: ["id_incidencia", "tipo", "descripcion", "estado", "solucion", "id_cliente"]
    },

    empleado: {
      title: "Empleados",
      table: "empleado",
      id: "id_empleado",
      prefix: "EMP",
      columns: [
        ["id_empleado", "Código"],
        ["nombre", "Nombre"],
        ["apellidos", "Apellidos"],
        ["dni", "DNI"],
        ["id_cargo", "Cargo"],
        ["telefono", "Teléfono"],
        ["correo", "Correo"]
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true },
        { name: "apellidos", label: "Apellidos", required: true },
        { name: "dni", label: "DNI" },
        {
          name: "id_cargo",
          label: "Cargo",
          type: "relation",
          table: "cargo",
          value: "id_cargo",
          text: row => row.nombre
        },
        { name: "telefono", label: "Teléfono" },
        { name: "correo", label: "Correo", type: "email" }
      ],
      search: ["nombre", "apellidos", "dni", "correo", "telefono"]
    },

    juego: {
      title: "Juegos",
      table: "juego",
      id: "id_juego",
      prefix: "JUE",
      columns: [
        ["id_juego", "Código"],
        ["nombre", "Nombre"],
        ["id_tipo_juego", "Tipo de juego"],
        ["descripcion", "Descripción"]
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true },
        {
          name: "id_tipo_juego",
          label: "Tipo de juego",
          type: "relation",
          table: "tipo_juego",
          value: "id_tipo_juego",
          text: row => row.nombre
        },
        { name: "descripcion", label: "Descripción", type: "textarea" }
      ],
      search: ["nombre", "descripcion"]
    },

    cargo: {
      title: "Cargos",
      table: "cargo",
      id: "id_cargo",
      prefix: "CAR",
      columns: [
        ["id_cargo", "Código"],
        ["nombre", "Nombre"],
        ["descripcion", "Descripción"],
        ["salario_base", "Salario base"]
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true },
        { name: "descripcion", label: "Descripción", type: "textarea" },
        { name: "salario_base", label: "Salario base", type: "number" }
      ],
      search: ["nombre", "descripcion"]
    },

    tipo_juego: {
      title: "Tipos de juego",
      table: "tipo_juego",
      id: "id_tipo_juego",
      prefix: "TIP",
      columns: [
        ["id_tipo_juego", "Código"],
        ["nombre", "Nombre"],
        ["descripcion", "Descripción"]
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true },
        { name: "descripcion", label: "Descripción", type: "textarea" }
      ],
      search: ["nombre", "descripcion"]
    }
  };

  // -------------------------------------------------------
  // 3. FUNCIONES GENERALES
  // -------------------------------------------------------

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function showToast(message, type = "normal") {
    if (!toast) {
      alert(message);
      return;
    }

    toast.textContent = message;
    toast.style.display = "block";
    toast.dataset.type = type;

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.style.display = "none";
    }, 3500);
  }

  function generateId(prefix) {
    const time = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}-${time}-${random}`;
  }

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("es-PE");
  }

  function formatDateTime(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("es-PE");
  }

  function displayValue(column, value) {
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    if (column.includes("fecha") && !column.includes("hora")) {
      return formatDate(value);
    }

    if (column === "fecha_hora") {
      return formatDateTime(value);
    }

    return String(value);
  }

  function setPageHeading(title) {
    if (pageTitle) pageTitle.textContent = title;
    if (crumb) crumb.textContent = title;
  }

  async function getRows(table, columns = "*") {
    const { data, error } = await db
      .from(table)
      .select(columns);

    if (error) throw error;
    return data || [];
  }

  // -------------------------------------------------------
  // 4. NAVEGACIÓN
  // -------------------------------------------------------

  function setActiveNavigation(page) {
    navigation.querySelectorAll(".nav-item").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.page === page
      );
    });
  }

  navigation.addEventListener("click", event => {
    const button = event.target.closest(".nav-item");
    if (!button) return;

    const page = button.dataset.page;
    if (!page) return;

    navigate(page);
  });

  async function navigate(page) {
    currentPage = page;
    setActiveNavigation(page);

    if (page === "dashboard") {
      setPageHeading("Dashboard");
      await renderDashboard();
      return;
    }

    if (page === "reportes") {
      setPageHeading("Reportes");
      await renderReports();
      return;
    }

    if (page === "solicitudes") {
      setPageHeading("Solicitudes de beneficios");
      await renderRequests();
      return;
    }

    if (!modules[page]) {
      pageContent.innerHTML = `
        <div class="card">
          <h3>Módulo no disponible</h3>
          <p>Este módulo todavía no está configurado.</p>
        </div>
      `;
      return;
    }

    setPageHeading(modules[page].title);
    await renderModule(page);
  }

  // -------------------------------------------------------
  // 5. DASHBOARD
  // -------------------------------------------------------

  async function countRows(table) {
    const { count, error } = await db
      .from(table)
      .select("*", { count: "exact", head: true });

    if (error) throw error;
    return count || 0;
  }

  async function renderDashboard() {
    pageContent.innerHTML = `
      <div class="loading">Cargando indicadores...</div>
    `;

    try {
      const tables = [
        "cliente",
        "visita",
        "promocion",
        "empleado",
        "incidencia",
        "juego"
      ];

      const counts = await Promise.all(
        tables.map(table => countRows(table))
      );

      const stats = [
        ["Clientes registrados", counts[0], "Usuarios en la base de datos"],
        ["Visitas registradas", counts[1], "Historial de visitas"],
        ["Promociones", counts[2], "Promociones registradas"],
        ["Empleados", counts[3], "Personal registrado"],
        ["Incidencias", counts[4], "Incidencias registradas"],
        ["Juegos", counts[5], "Juegos configurados"]
      ];

      const recentClients = await db
        .from("cliente")
        .select("id_cliente,nombre,apellidos,correo,created_at")
        .order("created_at", { ascending: false })
        .limit(5);

      if (recentClients.error) throw recentClients.error;

      pageContent.innerHTML = `
        <div class="dashboard-intro">
          <div>
            <p class="eyebrow">ATLANTIC CITY · ADMINISTRACIÓN</p>
            <h2>Resumen general</h2>
            <p style="color:#8290a3;margin-top:7px">
              Consulta el estado general de tu sistema CRM.
            </p>
          </div>
          <button class="btn btn-primary" id="refreshDashboard">
            ↻ Actualizar
          </button>
        </div>

        <div class="stats-grid" style="
          display:grid;
          grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
          gap:16px;
          margin-top:22px
        ">
          ${stats.map((stat, index) => `
            <div class="stat-card">
              <div class="label">${escapeHTML(stat[0])}</div>
              <div class="value">${stat[1]}</div>
              <div class="detail">${escapeHTML(stat[2])}</div>
            </div>
          `).join("")}
        </div>

        <div class="panel" style="margin-top:23px">
          <h3>Últimos clientes registrados</h3>

          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Registro</th>
                </tr>
              </thead>
              <tbody>
                ${(recentClients.data || []).length
                  ? recentClients.data.map(client => `
                    <tr>
                      <td>${escapeHTML(client.id_cliente)}</td>
                      <td>${escapeHTML(client.nombre)} ${escapeHTML(client.apellidos)}</td>
                      <td>${escapeHTML(client.correo || "—")}</td>
                      <td>${formatDateTime(client.created_at)}</td>
                    </tr>
                  `).join("")
                  : `<tr><td colspan="4">Todavía no hay clientes registrados.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById("refreshDashboard")
        ?.addEventListener("click", renderDashboard);

    } catch (error) {
      console.error("Error en dashboard:", error);
      pageContent.innerHTML = `
        <div class="card">
          <h3>No se pudo cargar el dashboard</h3>
          <p>${escapeHTML(error.message)}</p>
          <button class="btn btn-primary" id="retryDashboard">Reintentar</button>
        </div>
      `;

      document.getElementById("retryDashboard")
        ?.addEventListener("click", renderDashboard);
    }
  }

  // -------------------------------------------------------
  // 6. LISTADO Y BÚSQUEDA
  // -------------------------------------------------------

  async function renderModule(page, searchTerm = "") {
    const config = modules[page];
    if (!config) return;

    currentTable = config.table;

    pageContent.innerHTML = `
      <div class="loading">Cargando ${escapeHTML(config.title.toLowerCase())}...</div>
    `;

    try {
      let query = db
        .from(config.table)
        .select("*")
        .order("created_at", { ascending: false });

      const { data, error } = await query;

      if (error) throw error;

      let rows = data || [];

      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();

        rows = rows.filter(row =>
          config.search.some(field =>
            String(row[field] ?? "").toLowerCase().includes(term)
          )
        );
      }

      pageContent.innerHTML = `
        <div class="module-toolbar" style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:12px;
          flex-wrap:wrap;
          margin-bottom:18px
        ">
          <div>
            <h2>${escapeHTML(config.title)}</h2>
            <p style="color:#8290a3;margin-top:5px;font-size:11px">
              ${rows.length} registro(s)
            </p>
          </div>

          <div style="display:flex;gap:9px;flex-wrap:wrap">
            <input
              id="moduleSearch"
              type="search"
              placeholder="Buscar..."
              value="${escapeHTML(searchTerm)}"
              style="
                min-width:190px;
                padding:10px 12px;
                border:1px solid #e5eaf1;
                border-radius:8px;
                outline:none
              "
            >
            <button class="btn btn-primary" id="newRecord">
              + Nuevo registro
            </button>
          </div>
        </div>

        <div class="table-container">
          <table>
            <thead>
              <tr>
                ${config.columns.map(column =>
                  `<th>${escapeHTML(column[1])}</th>`
                ).join("")}
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              ${rows.length
                ? rows.map(row => `
                  <tr>
                    ${config.columns.map(column => `
                      <td>${escapeHTML(displayValue(column[0], row[column[0]]))}</td>
                    `).join("")}

                    <td>
                      <div style="display:flex;gap:6px">
                        <button
                          class="btn btn-light edit-record"
                          data-id="${escapeHTML(row[config.id])}"
                          title="Editar"
                        >Editar</button>

                        <button
                          class="btn btn-danger delete-record"
                          data-id="${escapeHTML(row[config.id])}"
                          title="Eliminar"
                        >Eliminar</button>
                      </div>
                    </td>
                  </tr>
                `).join("")
                : `<tr><td colspan="${config.columns.length + 1}" style="text-align:center;padding:30px">
                    No se encontraron registros.
                  </td></tr>`
              }
            </tbody>
          </table>
        </div>
      `;

      document.getElementById("newRecord")
        ?.addEventListener("click", () => openForm(page));

      document.getElementById("moduleSearch")
        ?.addEventListener("input", event => {
          renderModule(page, event.target.value);
        });

      pageContent.querySelectorAll(".edit-record").forEach(button => {
        button.addEventListener("click", () => {
          const record = rows.find(row =>
            String(row[config.id]) === button.dataset.id
          );

          if (record) openForm(page, record);
        });
      });

      pageContent.querySelectorAll(".delete-record").forEach(button => {
        button.addEventListener("click", () => {
          deleteRecord(page, button.dataset.id);
        });
      });

    } catch (error) {
      console.error(`Error cargando ${config.table}:`, error);

      pageContent.innerHTML = `
        <div class="card">
          <h3>Error al cargar ${escapeHTML(config.title)}</h3>
          <p>${escapeHTML(error.message)}</p>
          <button class="btn btn-primary" id="retryModule">Reintentar</button>
        </div>
      `;

      document.getElementById("retryModule")
        ?.addEventListener("click", () => renderModule(page));
    }
  }

  // -------------------------------------------------------
  // 7. FORMULARIOS DINÁMICOS
  // -------------------------------------------------------

  async function buildField(field, value = "") {
    const required = field.required ? "required" : "";
    const label = escapeHTML(field.label);
    const name = escapeHTML(field.name);
    const currentValue = value ?? "";

    if (field.type === "relation") {
      const { data, error } = await db
        .from(field.table)
        .select("*")
        .order(field.value);

      if (error) throw error;

      const options = data || [];

      return `
        <div class="form-group">
          <label for="field-${name}">${label}</label>
          <select id="field-${name}" name="${name}" ${required}>
            <option value="">${field.nullable ? "Sin asignar" : "Seleccionar..."}</option>
            ${options.map(row => {
              const optionValue = row[field.value];
              const optionText = field.text(row);

              return `
                <option
                  value="${escapeHTML(optionValue)}"
                  ${String(currentValue) === String(optionValue) ? "selected" : ""}
                >
                  ${escapeHTML(optionText)}
                </option>
              `;
            }).join("")}
          </select>
        </div>
      `;
    }

    if (field.type === "select") {
      return `
        <div class="form-group">
          <label for="field-${name}">${label}</label>
          <select id="field-${name}" name="${name}" ${required}>
            <option value="">Seleccionar...</option>
            ${field.options.map(option => `
              <option value="${escapeHTML(option)}"
                ${String(currentValue) === option ? "selected" : ""}>
                ${escapeHTML(option)}
              </option>
            `).join("")}
          </select>
        </div>
      `;
    }

    if (field.type === "textarea") {
      return `
        <div class="form-group">
          <label for="field-${name}">${label}</label>
          <textarea
            id="field-${name}"
            name="${name}"
            ${required}
          >${escapeHTML(currentValue)}</textarea>
        </div>
      `;
    }

    let inputValue = currentValue;

    if (field.type === "datetime-local" && currentValue) {
      inputValue = String(currentValue).slice(0, 16);
    }

    return `
      <div class="form-group">
        <label for="field-${name}">${label}</label>
        <input
          id="field-${name}"
          name="${name}"
          type="${escapeHTML(field.type || "text")}"
          value="${escapeHTML(inputValue)}"
          ${field.type === "number" ? 'step="any"' : ""}
          ${required}
        >
      </div>
    `;
  }

  async function openForm(page, record = null) {
    const config = modules[page];

    if (!recordDialog || !recordForm || !formFields) {
      showToast("No se encontró la ventana de formulario.", "error");
      return;
    }

    editingRecord = record;
    currentPage = page;

    dialogTitle.textContent = record
      ? `Editar ${config.title}`
      : `Nuevo registro: ${config.title}`;

    formFields.innerHTML = `<p class="loading">Preparando formulario...</p>`;

    if (typeof recordDialog.showModal === "function") {
      recordDialog.showModal();
    } else {
      recordDialog.setAttribute("open", "");
    }

    try {
      const html = await Promise.all(
        config.fields.map(field =>
          buildField(field, record ? record[field.name] : "")
        )
      );

      formFields.innerHTML = html.join("");

    } catch (error) {
      console.error(error);
      formFields.innerHTML = `
        <p style="color:#dc5555">
          No se pudieron cargar los campos: ${escapeHTML(error.message)}
        </p>
      `;
    }
  }

  // -------------------------------------------------------
  // 8. GUARDAR REGISTRO
  // -------------------------------------------------------

  recordForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const config = modules[currentPage];
    if (!config) return;

    const submitButton = recordForm.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      const formData = new FormData(recordForm);
      const payload = {};

      for (const field of config.fields) {
        let value = formData.get(field.name);

        if (value === "") {
          value = null;
        }

        if (field.type === "number" && value !== null) {
          value = Number(value);

          if (!Number.isFinite(value)) {
            throw new Error(`El campo ${field.label} debe ser numérico.`);
          }
        }

        if (field.type === "datetime-local" && value) {
          value = new Date(value).toISOString();
        }

        payload[field.name] = value;
      }

      if (!editingRecord) {
        payload[config.id] = generateId(config.prefix);
      }

      let result;

      if (editingRecord) {
        result = await db
          .from(config.table)
          .update(payload)
          .eq(config.id, editingRecord[config.id]);
      } else {
        result = await db
          .from(config.table)
          .insert(payload);
      }

      if (result.error) throw result.error;

      closeDialog();
      showToast(
        editingRecord
          ? "Registro actualizado correctamente."
          : "Registro creado correctamente.",
        "success"
      );

      await renderModule(currentPage);

    } catch (error) {
      console.error("Error guardando registro:", error);
      showToast(error.message || "No se pudo guardar el registro.", "error");

    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  // -------------------------------------------------------
  // 9. ELIMINAR REGISTRO
  // -------------------------------------------------------

  async function deleteRecord(page, id) {
    const config = modules[page];

    const confirmed = confirm(
      `¿Seguro que deseas eliminar este registro de ${config.title}?\n\nEsta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    try {
      const { error } = await db
        .from(config.table)
        .delete()
        .eq(config.id, id);

      if (error) throw error;

      showToast("Registro eliminado correctamente.", "success");
      await renderModule(page);

    } catch (error) {
      console.error("Error eliminando:", error);
      showToast(
        `No se pudo eliminar. Puede tener registros relacionados. ${error.message}`,
        "error"
      );
    }
  }

  // -------------------------------------------------------
  // 10. CERRAR MODAL
  // -------------------------------------------------------

  function closeDialog() {
    if (!recordDialog) return;

    if (typeof recordDialog.close === "function") {
      recordDialog.close();
    } else {
      recordDialog.removeAttribute("open");
    }

    recordForm?.reset();
    editingRecord = null;
  }

  document.getElementById("close-dialog")
    ?.addEventListener("click", closeDialog);

  document.getElementById("cancel-dialog")
    ?.addEventListener("click", closeDialog);

  recordDialog?.addEventListener("click", event => {
    if (event.target === recordDialog) closeDialog();
  });

  // -------------------------------------------------------
  // 11. SOLICITUDES DE BENEFICIOS
  // -------------------------------------------------------

 
  // -------------------------------------------------------
  // 11. SOLICITUDES DE BENEFICIOS
  // -------------------------------------------------------

  async function renderRequests() {
    pageContent.innerHTML = `
      <div class="loading">Cargando solicitudes de beneficios...</div>
    `;

    try {
      // Obtener solicitudes
      const { data: requests, error: requestError } = await db
        .from("solicitudes_beneficio")
        .select(`
          id_cliente,
          id_promocion,
          estado,
          solicitado_en,
          actualizado_en
        `)
        .order("solicitado_en", { ascending: false });

      if (requestError) throw requestError;

      const rows = requests || [];

      // Obtener clientes y promociones para mostrar sus nombres
      const [clientsResult, promotionsResult] = await Promise.all([
        db.from("cliente").select(
          "id_cliente,nombre,apellidos,dni,tipo_documento"
        ),
        db.from("promocion").select(
          "id_promocion,nombre,descripcion,tipo"
        )
      ]);

      if (clientsResult.error) throw clientsResult.error;
      if (promotionsResult.error) throw promotionsResult.error;

      // Crear mapas para relacionar códigos con nombres
      const clientsMap = new Map(
        (clientsResult.data || []).map(client => [
          client.id_cliente,
          client
        ])
      );

      const promotionsMap = new Map(
        (promotionsResult.data || []).map(promotion => [
          promotion.id_promocion,
          promotion
        ])
      );

      pageContent.innerHTML = `
        <div class="panel">
          <div style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:12px;
            margin-bottom:18px
          ">
            <div>
              <h2>Solicitudes de beneficios</h2>
              <p style="color:#8290a3;margin-top:7px">
                Revisa las solicitudes y administra los beneficios de tus clientes.
              </p>
            </div>

            <button class="btn btn-light" id="refreshRequests">
              ↻ Actualizar
            </button>
          </div>

          <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(140px,1fr));
            gap:12px;
            margin-bottom:20px
          ">
            <div class="stat-card">
              <div class="label">Total solicitudes</div>
              <div class="value">${rows.length}</div>
            </div>

            <div class="stat-card">
              <div class="label">Pendientes</div>
              <div class="value">
                ${rows.filter(r => r.estado === "Pendiente").length}
              </div>
            </div>

            <div class="stat-card">
              <div class="label">Aprobadas</div>
              <div class="value">
                ${rows.filter(r => r.estado === "Aprobada").length}
              </div>
            </div>
          </div>

          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Beneficio solicitado</th>
                  <th>Estado</th>
                  <th>Fecha de solicitud</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                ${rows.length ? rows.map(row => {
                  const client = clientsMap.get(row.id_cliente);
                  const promotion = promotionsMap.get(row.id_promocion);

                  const clientName = client
                    ? `${client.nombre} ${client.apellidos}`
                    : "Cliente no encontrado";

                  const promotionName = promotion
                    ? promotion.nombre
                    : "Promoción no encontrada";

                  const isProcessed = row.estado !== "Pendiente";

                  return `
                    <tr>
                      <td>
                        <strong>${escapeHTML(clientName)}</strong>
                        <br>
                        <small style="color:#8290a3">
                          Código: ${escapeHTML(row.id_cliente)}
                          ${client?.dni
                            ? ` · ${escapeHTML(client.tipo_documento || "DNI")}: ${escapeHTML(client.dni)}`
                            : ""}
                        </small>
                      </td>

                      <td>
                        <strong>${escapeHTML(promotionName)}</strong>
                        <br>
                        <small style="color:#8290a3">
                          Código: ${escapeHTML(row.id_promocion)}
                        </small>
                        ${promotion?.descripcion
                          ? `<br><small>${escapeHTML(promotion.descripcion)}</small>`
                          : ""}
                      </td>

                      <td>
                        <span class="badge">
                          ${escapeHTML(row.estado)}
                        </span>
                      </td>

                      <td>${formatDateTime(row.solicitado_en)}</td>

                      <td>
                        ${row.estado === "Pendiente" ? `
                          <div style="
                            display:flex;
                            gap:7px;
                            flex-wrap:wrap;
                            align-items:center
                          ">
                            <select
                              class="request-status"
                              data-client="${escapeHTML(row.id_cliente)}"
                              data-promotion="${escapeHTML(row.id_promocion)}"
                            >
                              <option value="Pendiente">Pendiente</option>
                              <option value="Aprobada">Aprobada (+ S/ 100)</option>
                              <option value="Rechazada">Rechazada</option>
                            </select>

                            <button
                              class="btn btn-primary save-request"
                              data-client="${escapeHTML(row.id_cliente)}"
                              data-promotion="${escapeHTML(row.id_promocion)}"
                            >
                              Guardar
                            </button>
                          </div>
                        ` : `
                          <span style="color:#8290a3;font-size:12px">
                            Solicitud procesada
                          </span>
                        `}
                      </td>
                    </tr>
                  `;
                }).join("") : `
                  <tr>
                    <td colspan="5" style="
                      text-align:center;
                      padding:30px;
                      color:#8290a3
                    ">
                      No hay solicitudes registradas todavía.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>

          <p style="
            margin-top:15px;
            font-size:12px;
            color:#8290a3
          ">
            Importante: aprobar una solicitud pendiente abona S/ 100
            al saldo del cliente. Cada solicitud solo puede abonarse una vez.
          </p>
        </div>
      `;

      // Actualizar pantalla
      document.getElementById("refreshRequests")
        ?.addEventListener("click", renderRequests);

      // Guardar cambios
      pageContent.querySelectorAll(".save-request").forEach(button => {
        button.addEventListener("click", async () => {
          const clientId = button.dataset.client;
          const promotionId = button.dataset.promotion;

          const select = pageContent.querySelector(
            `.request-status[data-client="${CSS.escape(clientId)}"][data-promotion="${CSS.escape(promotionId)}"]`
          );

          if (!select) return;

          const newStatus = select.value;

          if (newStatus === "Pendiente") {
            showToast("Selecciona Aprobada o Rechazada.", "error");
            return;
          }

          const confirmed = confirm(
            newStatus === "Aprobada"
              ? "¿Aprobar este beneficio y abonar S/ 100 al saldo del cliente?"
              : "¿Seguro que deseas rechazar esta solicitud?"
          );

          if (!confirmed) return;

          button.disabled = true;
          button.textContent = "Procesando...";

          try {
            if (newStatus === "Aprobada") {
              // Aprobar y abonar mediante la función de Supabase
              const { error } = await db.rpc(
                "aprobar_beneficio_100",
                {
                  p_id_cliente: clientId,
                  p_id_promocion: promotionId
                }
              );

              if (error) throw error;

              showToast(
                "¡Beneficio aprobado! Se abonaron S/ 100 al saldo del cliente.",
                "success"
              );

            } else if (newStatus === "Rechazada") {
              // Rechazar sin modificar el saldo
              const { data, error } = await db
                .from("solicitudes_beneficio")
                .update({
                  estado: "Rechazada",
                  actualizado_en: new Date().toISOString()
                })
                .eq("id_cliente", clientId)
                .eq("id_promocion", promotionId)
                .eq("estado", "Pendiente")
                .select();

              if (error) throw error;

              if (!data || data.length === 0) {
                throw new Error(
                  "La solicitud ya fue procesada o no se encontró."
                );
              }

              showToast(
                "La solicitud fue rechazada.",
                "success"
              );
            }

            await renderRequests();

          } catch (error) {
            console.error("Error procesando beneficio:", error);

            showToast(
              error.message || "No se pudo procesar la solicitud.",
              "error"
            );

            button.disabled = false;
            button.textContent = "Guardar";
          }
        });
      });

    } catch (error) {
      console.error("Error cargando solicitudes:", error);

      pageContent.innerHTML = `
        <div class="card">
          <h3>No se pudieron cargar las solicitudes</h3>
          <p>${escapeHTML(error.message)}</p>

          <button class="btn btn-primary" id="retryRequests">
            Reintentar
          </button>
        </div>
      `;

      document.getElementById("retryRequests")
        ?.addEventListener("click", renderRequests);
    }
  }


  // -------------------------------------------------------
  // 12. REPORTES
  // -------------------------------------------------------

  async function renderReports() {
    pageContent.innerHTML = `
      <div class="loading">Generando reportes...</div>
    `;

    try {
      const [
        clients,
        visits,
        promotions,
        incidents,
        employees
      ] = await Promise.all([
        countRows("cliente"),
        countRows("visita"),
        countRows("promocion"),
        countRows("incidencia"),
        countRows("empleado")
      ]);

      const { data: incidentRows, error } = await db
        .from("incidencia")
        .select("estado");

      if (error) throw error;

      const pending = (incidentRows || []).filter(row =>
        ["pendiente", "en proceso"].includes(
          String(row.estado).toLowerCase()
        )
      ).length;

      pageContent.innerHTML = `
        <div class="panel">
          <h2>Reportes generales</h2>
          <p style="color:#8290a3;margin:7px 0 20px">
            Indicadores generales de la información registrada.
          </p>

          <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
            gap:15px
          ">
            ${[
              ["Clientes", clients],
              ["Visitas", visits],
              ["Promociones", promotions],
              ["Empleados", employees],
              ["Incidencias", incidents],
              ["Incidencias pendientes", pending]
            ].map(item => `
              <div class="stat-card">
                <div class="label">${escapeHTML(item[0])}</div>
                <div class="value">${item[1]}</div>
              </div>
            `).join("")}
          </div>

          <div style="margin-top:22px">
            <button class="btn btn-primary" id="printReport">
              Imprimir reporte
            </button>
          </div>
        </div>
      `;

      document.getElementById("printReport")
        ?.addEventListener("click", () => window.print());

    } catch (error) {
      console.error(error);
      pageContent.innerHTML = `
        <div class="card">
          <h3>Error generando reportes</h3>
          <p>${escapeHTML(error.message)}</p>
        </div>
      `;
    }
  }

  // -------------------------------------------------------
  // 13. INICIO
  // -------------------------------------------------------

  async function initializeCRM() {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      if (!data.session) {
        window.location.replace("login.html");
        return;
      }

      // Segunda comprobación de administrador.
      const { data: admin, error: adminError } = await db
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.session.user.id)
        .maybeSingle();

      if (adminError || !admin) {
        await db.auth.signOut();
        window.location.replace("login.html");
        return;
      }

      const emailElement = document.getElementById("userEmail");
      if (emailElement) {
        emailElement.textContent = data.session.user.email || "Administrador";
      }

      await navigate("dashboard");

    } catch (error) {
      console.error("Error iniciando CRM:", error);

      pageContent.innerHTML = `
        <div class="card">
          <h3>No se pudo iniciar el CRM</h3>
          <p>${escapeHTML(error.message)}</p>
        </div>
      `;
    }
  }

  // -------------------------------------------------------
  // 14. CERRAR SESIÓN
  // -------------------------------------------------------

  document.getElementById("logoutButton")
    ?.addEventListener("click", async () => {
      const confirmed = confirm("¿Deseas cerrar sesión?");

      if (!confirmed) return;

      const { error } = await db.auth.signOut();

      if (error) {
        showToast("No se pudo cerrar la sesión: " + error.message, "error");
        return;
      }

      window.location.replace("login.html");
    });

  initializeCRM();

})();
