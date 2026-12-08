
(() => {
  "use strict";

  // ==========================================
  // 1. CONEXIÓN CON SUPABASE
  // ==========================================

  const supabase = window.supabaseClient;
  const $ = (id) => document.getElementById(id);

  let currentClientId = null;
  let currentUser = null;

  const anunciosPromociones = {
    P001: {
      etiqueta: "BONO DE BIENVENIDA",
      beneficio: "S/ 100",
      detalle: "Regalo de bienvenida",
      boton: "RECLAMAR MI BONO",
      imagen: "https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&w=1000&q=80"
    },
    P004: {
      etiqueta: "CLIENTE FRECUENTE",
      beneficio: "S/ 150 + 100 PUNTOS",
      detalle: "Beneficios para clientes frecuentes",
      boton: "RECLAMAR BENEFICIO",
      imagen: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1000&q=80"
    },
    P005: {
      etiqueta: "CLIENTE LEAL",
      beneficio: "S/ 250 + 250 PUNTOS",
      detalle: "Beneficios para clientes leales",
      boton: "RECLAMAR BENEFICIO",
      imagen: "https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&w=1000&q=80"
    },
    P006: {
      etiqueta: "CLIENTE VIP",
      beneficio: "S/ 500 + 500 PUNTOS",
      detalle: "Beneficios exclusivos VIP",
      boton: "RECLAMAR BENEFICIO",
      imagen: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1000&q=80"
    }
  };

  // ==========================================
  // 2. FUNCIONES GENERALES
  // ==========================================

  function showMessage(id, message, type = "") {
    const element = $(id);
    if (!element) return;

    element.textContent = message;
    element.className = "message " + type;
  }

  function setLoading(id, loading, text) {
    const button = $(id);
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? "Procesando..." : text;
  }

  function friendlyError(error) {
    const message = error?.message || "Ocurrió un error.";
    const lower = message.toLowerCase();

    if (lower.includes("already registered")) {
      return "Este correo ya está registrado. Inicia sesión.";
    }

    if (lower.includes("invalid login credentials")) {
      return "El correo o la contraseña son incorrectos.";
    }

    if (lower.includes("email not confirmed")) {
      return "Primero debes confirmar tu correo electrónico.";
    }

    if (lower.includes("duplicate key") || error?.code === "23505") {
      return "Ya existe un registro con esos datos.";
    }

    if (lower.includes("row-level security")) {
      return "No tienes permisos para realizar esta operación. Revisa las políticas de Supabase.";
    }

    return message;
  }

  // ==========================================
  // 3. CAMBIAR ENTRE LOGIN Y REGISTRO
  // ==========================================

  function showLogin() {
    if ($("auth-view")) $("auth-view").hidden = false;
    if ($("login-view")) $("login-view").hidden = false;
    if ($("register-view")) $("register-view").hidden = true;
    if ($("portal-view")) $("portal-view").hidden = true;
    if ($("logout-button")) $("logout-button").hidden = true;

    showMessage("login-message", "");
    showMessage("register-message", "");
  }

  function showRegister() {
    if ($("auth-view")) $("auth-view").hidden = false;
    if ($("login-view")) $("login-view").hidden = true;
    if ($("register-view")) $("register-view").hidden = false;
    if ($("portal-view")) $("portal-view").hidden = true;
    if ($("logout-button")) $("logout-button").hidden = true;

    showMessage("login-message", "");
    showMessage("register-message", "");
  }

  function showPortal() {
    if ($("auth-view")) $("auth-view").hidden = true;
    if ($("portal-view")) $("portal-view").hidden = false;
    if ($("logout-button")) $("logout-button").hidden = false;
  }

  // ==========================================
  // 4. CAMPOS SEGÚN MÉTODO DE RECARGA
  // ==========================================

  function setupMethodFields(
    selectId,
    mobileId,
    bankId,
    phoneId,
    bankSelectId,
    accountId
  ) {
    const select = $(selectId);
    if (!select) return;

    function updateFields() {
      const isMobile =
        select.value === "YAPE" ||
        select.value === "PLIN";

      const isBank = select.value === "TRANSFERENCIA";

      if ($(mobileId)) $(mobileId).hidden = !isMobile;
      if ($(bankId)) $(bankId).hidden = !isBank;

      if (phoneId && $(phoneId)) {
        $(phoneId).required = isMobile;
      }

      if (bankSelectId && $(bankSelectId)) {
        $(bankSelectId).required = isBank;
      }

      if (accountId && $(accountId)) {
        $(accountId).required = isBank;
      }
    }

    select.addEventListener("change", updateFields);
    updateFields();
  }

  // ==========================================
  // 5. REGISTRO DE USUARIO
  // ==========================================

  async function register(event) {
    event.preventDefault();

    const nombre = $("register-name").value.trim();
    const apellidos = $("register-lastname").value.trim();
    const tipo_documento = $("register-document-type").value;
    const dni = $("register-dni").value.trim().toUpperCase();
    const email = $("register-email").value.trim().toLowerCase();
    const password = $("register-password").value;

    const metodo = $("register-method").value;
    const titular = $("register-holder").value.trim();
    const telefono = $("register-phone").value.trim();
    const banco = $("register-bank").value;
    const cuenta = $("register-account").value.trim();

    if (!nombre || !apellidos || !email || !password) {
      showMessage("register-message", "Completa todos los campos.", "error");
      return;
    }

    const formatos = { DNI: /^[0-9]{8}$/, CE: /^[A-Z0-9]{9,12}$/, PASAPORTE: /^[A-Z0-9]{6,20}$/ };
    if (!formatos[tipo_documento]?.test(dni)) {
      showMessage("register-message", "Número de documento inválido para el tipo seleccionado.", "error");
      return;
    }

    if (password.length < 8) {
      showMessage("register-message", "La contraseña debe tener al menos 8 caracteres.", "error");
      return;
    }

    if (!metodo || !titular) {
      showMessage("register-message", "Selecciona un método de recarga e ingresa el titular.", "error");
      return;
    }

    if (
      (metodo === "YAPE" || metodo === "PLIN") &&
      !/^[0-9]{9}$/.test(telefono)
    ) {
      showMessage("register-message", "Ingresa un número de celular de 9 dígitos.", "error");
      return;
    }

    if (
      metodo === "TRANSFERENCIA" &&
      (!banco || !/^[0-9]{4}$/.test(cuenta))
    ) {
      showMessage("register-message", "Selecciona el banco e ingresa los últimos 4 dígitos de tu cuenta.", "error");
      return;
    }

    setLoading("register-button", true, "Crear mi cuenta");
    showMessage("register-message", "Registrando tu cuenta...");

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nombre,
            apellidos,
            tipo_documento,
            dni,
            metodo_recarga: metodo,
            titular_recarga: titular,
            telefono_recarga:
              metodo === "YAPE" || metodo === "PLIN" ? telefono : null,
            banco_recarga:
              metodo === "TRANSFERENCIA" ? banco : null,
            cuenta_recarga:
              metodo === "TRANSFERENCIA" ? cuenta : null
          }
        }
      });

      if (error) throw error;

      if (data.session?.user) {
        showMessage("register-message", "Cuenta creada correctamente.", "success");
        await loadPortal(data.session.user);
      } else {
        showMessage(
          "register-message",
          "Tu cuenta fue creada. Confirma tu correo electrónico y después inicia sesión.",
          "success"
        );
      }
    } catch (error) {
      console.error("Error de registro:", error);
      showMessage("register-message", friendlyError(error), "error");
    } finally {
      setLoading("register-button", false, "Crear mi cuenta");
    }
  }

  // ==========================================
  // 6. INICIO DE SESIÓN
  // ==========================================

  async function routeUser(user, role) {
    const {data: admin, error} = await supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (role === 'admin' || (!role && admin)) {
      if (!admin) throw new Error('No tienes permisos administrativos.');
      location.replace('../admin.html'); return;
    }
    const {data: cliente, error: e} = await supabase.from('cliente').select('id_cliente').eq('id_usuario',user.id).maybeSingle();
    if (e) throw e;
    if (!cliente) throw new Error('No tienes un perfil de cliente.');
    await loadPortal(user);
  }

  async function login(event) {
    event.preventDefault();

    const email = $("email").value.trim().toLowerCase();
    const password = $("password").value;

    setLoading("login-button", true, "Iniciar sesión");
    showMessage("login-message", "Verificando tus datos...");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      const role = document.querySelector('input[name="login-role"]:checked')?.value || 'cliente';
      try { await routeUser(data.user, role); }
      catch (e) { await supabase.auth.signOut(); throw e; }
    } catch (error) {
      console.error("Error de inicio de sesión:", error);
      showMessage("login-message", friendlyError(error), "error");
    } finally {
      setLoading("login-button", false, "Iniciar sesión");
    }
  }

  // ==========================================
  // 7. CARGAR SALDO DEL CLIENTE
  // ==========================================

  async function loadBalance(idCliente) {
    if (!idCliente) return;

    const amount = $("saldo-amount");
    const updated = $("saldo-updated");

    if (amount) amount.textContent = "Consultando...";

    try {
      const { data, error } = await supabase
        .from("saldo_cliente")
        .select("saldo, actualizado_en")
        .eq("id_cliente", idCliente)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        if (amount) amount.textContent = "S/ 0.00";
        if (updated) updated.textContent = "No hay saldo registrado.";
        return;
      }

      const saldo = Number(data.saldo);

      if (!Number.isFinite(saldo)) {
        throw new Error("El saldo recibido no es válido.");
      }

      if (amount) {
        amount.textContent = saldo.toLocaleString("es-PE", {
          style: "currency",
          currency: "PEN",
          minimumFractionDigits: 2
        });
      }

      if (updated) {
        updated.textContent = data.actualizado_en
          ? "Actualizado: " + new Date(data.actualizado_en).toLocaleString("es-PE")
          : "Saldo disponible";
      }
    } catch (error) {
      console.error("Error al consultar saldo:", error);

      if (amount) amount.textContent = "No disponible";
      if (updated) updated.textContent = "No se pudo consultar tu saldo.";
    }
  }

  // ==========================================
  // 8. HISTORIAL DE MOVIMIENTOS
  // ==========================================

  async function loadWalletHistory() {
    const body = $("wallet-history-body");

    if (!body || !currentClientId) return;

    body.innerHTML = '<tr><td colspan="4">Cargando movimientos...</td></tr>';

    try {
      const { data, error } = await supabase
        .from("movimientos_demo")
        .select("id_movimiento, tipo, monto, descripcion, creado_en")
        .eq("id_cliente", currentClientId)
        .order("creado_en", { ascending: false })
        .limit(30);

      if (error) throw error;

      body.innerHTML = "";

      if (!data || data.length === 0) {
        body.innerHTML = '<tr><td colspan="4">Todavía no tienes movimientos.</td></tr>';
        return;
      }

      const labels = {
        RECARGA: "Recarga",
        RETIRO: "Retiro",
        APUESTA: "Apuesta",
        PREMIO: "Premio"
      };

      data.forEach((item) => {
        const row = document.createElement("tr");

        const fecha = item.creado_en
          ? new Date(item.creado_en).toLocaleString("es-PE")
          : "-";

        const tipo = labels[item.tipo] || item.tipo || "Movimiento";

        const montoNumero = Number(item.monto);
        const monto = (Number.isFinite(montoNumero) ? montoNumero : 0)
          .toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN"
          });

        const estado = item.descripcion || "Registrado";

        [fecha, tipo, monto, estado].forEach((value) => {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });

        body.appendChild(row);
      });
    } catch (error) {
      console.error("Error al consultar historial:", error);

      body.innerHTML = '<tr><td colspan="4">No se pudo cargar el historial.</td></tr>';

      showMessage("wallet-history-message", friendlyError(error), "error");
    }
  }

  // ==========================================
  // 9. RECARGAS Y RETIROS DE DEMOSTRACIÓN
  // ==========================================

  async function walletOperation(tipo, event) {
    event.preventDefault();

    const isDeposit = tipo === "RECARGA";

    const amountInput = $(isDeposit ? "deposit-amount" : "withdraw-amount");
    const messageId = isDeposit ? "deposit-message" : "withdraw-message";
    const buttonId = isDeposit ? "deposit-button" : "withdraw-button";

    const buttonText = isDeposit
      ? "Continuar recarga"
      : "Solicitar retiro";

    const amount = Number(amountInput?.value);

    if (!Number.isFinite(amount) || amount < 1 || amount > 2000) {
      showMessage(messageId, "Ingresa un monto entre S/ 1 y S/ 2,000.", "error");
      return;
    }

    if (!currentUser || !currentClientId) {
      showMessage(messageId, "Debes iniciar sesión y tener un perfil de cliente.", "error");
      return;
    }

    let method = "SIMULADO";

    if (isDeposit) {
      method = $("deposit-method")?.value || "";

      if (!method) {
        showMessage(messageId, "Selecciona un método de recarga.", "error");
        return;
      }

      if (
        (method === "YAPE" || method === "PLIN") &&
        !/^[0-9]{9}$/.test($("deposit-phone")?.value.trim() || "")
      ) {
        showMessage(messageId, "Ingresa un celular válido de 9 dígitos.", "error");
        return;
      }

      if (method === "TRANSFERENCIA" && !$("deposit-bank")?.value) {
        showMessage(messageId, "Selecciona el banco.", "error");
        return;
      }
    }

    setLoading(buttonId, true, buttonText);
    showMessage(messageId, "Registrando operación de demostración...");

    try {
      const rpcName = isDeposit
        ? "recargar_saldo_demo"
        : "retirar_saldo_demo";

      const { data, error } = await supabase.rpc(rpcName, {
        p_monto: amount,
        p_metodo: method
      });

      if (error) throw error;

      if (!data || data.exito !== true) {
        throw new Error(data?.mensaje || "No se pudo registrar la operación.");
      }

      const nuevoSaldo = Number(data.saldo_nuevo);

      showMessage(
        messageId,
        `${isDeposit ? "Recarga" : "Retiro"} de demostración registrada. Saldo: ${nuevoSaldo.toLocaleString("es-PE", {
          style: "currency",
          currency: "PEN"
        })}`,
        "success"
      );

      amountInput.value = "";

      await loadBalance(currentClientId);
      await loadWalletHistory();
    } catch (error) {
      console.error("Error en operación de billetera:", error);
      showMessage(messageId, friendlyError(error), "error");
    } finally {
      setLoading(buttonId, false, buttonText);
    }
  }

  // ==========================================
  // 10. CONFIGURAR FORMULARIOS DE BILLETERA
  // ==========================================

  document.addEventListener("atlantic:balance-updated", async () => {
    if (!currentClientId) return;

    await loadBalance(currentClientId);
    await loadWalletHistory();
  });

  function setupWallet() {
    if ($("deposit-form")) {
      $("deposit-form").addEventListener("submit", (event) => {
        walletOperation("RECARGA", event);
      });
    }

    if ($("withdraw-form")) {
      $("withdraw-form").addEventListener("submit", (event) => {
        walletOperation("RETIRO", event);
      });
    }

    if ($("refresh-wallet")) {
      $("refresh-wallet").addEventListener("click", async () => {
        if (!currentClientId) return;

        await loadBalance(currentClientId);
        await loadWalletHistory();
      });
    }
  }

  // ==========================================
  // 11. FECHA DE LIMA
  // ==========================================

  function fechaEnLima(fecha) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date(fecha));
  }

  // ==========================================
  // 12. MOSTRAR ANUNCIO DE RECOMPENSA
  // ==========================================

  function showRewardAnnouncement(idPromocion, recompensa) {
    const anuncio = anunciosPromociones[idPromocion];

    if (!anuncio) return;

    const monto = Number(recompensa.bono || 0);
    const puntos = Number(recompensa.puntos || 0);

    if (!Number.isFinite(monto) || !Number.isFinite(puntos)) {
      console.error("Recompensa no válida.");
      return;
    }

    const oldOverlay = $("reward-announcement");
    if (oldOverlay) oldOverlay.remove();

    const overlay = document.createElement("div");
    overlay.id = "reward-announcement";
    overlay.className = "reward-overlay";

    const panel = document.createElement("div");
    panel.className = "reward-panel";

    const title = document.createElement("h2");
    title.textContent = "¡Felicidades!";

    const subtitle = document.createElement("p");
    subtitle.textContent = "Tu beneficio ha sido registrado.";

    const bonus = document.createElement("div");
    bonus.className = "reward-bonus";

    const bonusLabel = document.createElement("span");
    bonusLabel.textContent = "BONO ACREDITADO";

    const bonusAmount = document.createElement("strong");
    bonusAmount.textContent = "S/ " + monto.toFixed(2);

    bonus.append(bonusLabel, bonusAmount);

    const points = document.createElement("p");
    points.textContent = "Puntos obtenidos: " + puntos;

    const promotion = document.createElement("p");
    promotion.textContent = anuncio.etiqueta;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "primary-button";
    button.textContent = "CONTINUAR AL PORTAL";

    button.addEventListener("click", () => {
      overlay.remove();
      document.body.style.overflow = "";
    });

    panel.append(title, subtitle, bonus, points, promotion, button);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    document.body.style.overflow = "hidden";
  }

  // ==========================================
  // 13. CARGAR PROMOCIONES
  // ==========================================

  async function loadPromotions(idCliente, fechaCreacion) {
    const container = $("promotions-list");

    if (!container) return;

    container.textContent = "Cargando promociones...";

    try {
      const [promotionsResult, claimsResult] = await Promise.all([
        supabase
          .from("cliente_promocion")
          .select("id_promocion, promocion(*)")
          .eq("id_cliente", idCliente),

        supabase
          .from("solicitudes_beneficio")
          .select("id_promocion, estado")
          .eq("id_cliente", idCliente)
      ]);

      if (promotionsResult.error) throw promotionsResult.error;
      if (claimsResult.error) throw claimsResult.error;

      const estados = {};

      (claimsResult.data || []).forEach((item) => {
        estados[item.id_promocion] = item.estado;
      });

      const permitidas = ["P001", "P004", "P005", "P006"];

      let promociones = (promotionsResult.data || [])
        .filter((item) => permitidas.includes(item.id_promocion))
        .filter((item) => item.promocion)
        .filter(item => !["aprobada", "canjeada"].includes(String(estados[item.id_promocion]).toLowerCase()))
        .filter((item, i, arr) => arr.findIndex(x => x.id_promocion === item.id_promocion) === i);

      if (
        fechaCreacion &&
        fechaEnLima(fechaCreacion) !== fechaEnLima(new Date())
      ) {
        promociones = promociones.filter(
          (item) => item.id_promocion !== "P001"
        );
      }

      container.innerHTML = "";

      if (promociones.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "Por ahora no tienes promociones disponibles.";
        container.appendChild(empty);
        return;
      }

      promociones.forEach((item) => {
        const id = item.id_promocion;

        const promocion = Array.isArray(item.promocion)
          ? item.promocion[0]
          : item.promocion;

        const anuncio = anunciosPromociones[id];

        if (!anuncio || !promocion) return;

        const card = document.createElement("article");
        card.className = "promotion-ad";

        const imageBox = document.createElement("div");
        imageBox.className = "promotion-ad-image";

        const image = document.createElement("img");
        image.src = anuncio.imagen;
        image.alt = anuncio.etiqueta;
        image.loading = "lazy";

        image.onerror = () => {
          imageBox.classList.add("promotion-image-error");
        };

        imageBox.appendChild(image);

        const content = document.createElement("div");
        content.className = "promotion-ad-content";

        const label = document.createElement("span");
        label.className = "promotion-ad-label";
        label.textContent = anuncio.etiqueta;

        const title = document.createElement("h3");
        title.textContent = promocion.nombre || "Promoción exclusiva";

        const description = document.createElement("p");
        description.textContent = promocion.descripcion || anuncio.detalle;

        const prize = document.createElement("div");
        prize.className = "promotion-ad-prize";
        prize.textContent = anuncio.beneficio;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "claim-button";

        const estado = estados[id];

        if (estado === "Aprobada") {
          button.textContent = "BENEFICIO APROBADO";
          button.disabled = true;
        } else if (estado === "Canjeada") {
          button.textContent = "BENEFICIO CANJEADO";
          button.disabled = true;
        } else if (estado === "Rechazada") {
          button.textContent = "SOLICITUD RECHAZADA";
          button.disabled = true;
        } else {
          button.textContent = anuncio.boton;

          button.addEventListener("click", () => {
            requestBenefit(
              idCliente,
              id,
              button,
              fechaCreacion
            );
          });
        }

        content.append(label, title, description, prize, button);
        card.append(imageBox, content);

        container.appendChild(card);
      });
    } catch (error) {
      console.error("Error al cargar promociones:", error);
      container.textContent = "No se pudieron cargar las promociones.";
    }
  }

  // ==========================================
  // 14. RECLAMAR UNA PROMOCIÓN
  // ==========================================

  async function requestBenefit(
    idCliente,
    idPromocion,
    button,
    fechaCreacion
  ) {
    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "PROCESANDO...";

    try {
      let recompensa;

      if (idPromocion === "P001") {
        const { data, error } = await supabase.rpc(
          "reclamar_bono_bienvenida"
        );

        if (error) throw error;

        recompensa = {
          bono: Number(data),
          puntos: 0
        };
      } else {
        const { data, error } = await supabase.rpc(
          "reclamar_beneficio_automatico",
          {
            p_id_promocion: idPromocion
          }
        );

        if (error) throw error;

        recompensa = {
          bono: Number(data?.bono),
          puntos: Number(data?.puntos)
        };
      }

      if (
        !Number.isFinite(recompensa.bono) ||
        !Number.isFinite(recompensa.puntos)
      ) {
        throw new Error("No se pudo verificar la recompensa.");
      }

      await loadBalance(idCliente);
      await loadPromotions(idCliente, fechaCreacion);

      showRewardAnnouncement(idPromocion, recompensa);
    } catch (error) {
      console.error("Error al reclamar beneficio:", error);

      button.disabled = false;
      button.textContent = originalText;

      showMessage(
        "portal-message",
        "No se pudo reclamar el beneficio: " + friendlyError(error),
        "error"
      );

      await loadPromotions(idCliente, fechaCreacion);
    }
  }

  // ==========================================
  // 15. MI PERFIL
  // SOLO SE MUESTRAN LOS DATOS IMPORTANTES
  // ==========================================

  async function loadProfile(user, cliente) {
    const profile = $("profile-info");

    if (!profile) return;

    profile.innerHTML = "";

    // Estos son los únicos datos que aparecerán en Mi perfil.
    const fields = [
      ["Código de cliente", cliente.id_cliente],
      ["Tipo de documento", ({DNI: "DNI", CE: "Carné de extranjería", PASAPORTE: "Pasaporte"})[cliente.tipo_documento] || "DNI"],
      ["Número de documento", cliente.dni],
      ["Nombres", cliente.nombre],
      ["Apellidos", cliente.apellidos],
      ["Correo electrónico", cliente.correo || user.email]
    ];

    fields.forEach(([label, value]) => {
      const row = document.createElement("div");
      row.className = "data-row";

      const strong = document.createElement("strong");
      strong.textContent = label;

      const span = document.createElement("span");
      span.textContent = value || "No registrado";

      row.append(strong, span);
      profile.appendChild(row);
    });
  }

  // ==========================================
  // 16. CARGAR TODO EL PORTAL
  // ==========================================

  async function cargarMisReportes() {
    const panel = $("report-history");
    if (!panel || !currentClientId) return;
    const cliente = currentClientId;
    panel.textContent = "Cargando reportes...";
    try {
      const { data, error } = await supabase.from("incidencia")
        .select("id_incidencia,tipo,descripcion,estado,solucion,fecha_hora")
        .eq("id_cliente", cliente).order("fecha_hora", { ascending: false }).limit(50);
      if (cliente !== currentClientId) return;
      if (error) throw error;
      panel.replaceChildren();
      if (!data.length) panel.textContent = "Todavía no tienes reportes.";
      for (const r of data) {
        const card = document.createElement("article");
        card.className = "report-ticket";
        for (const [tag, value] of [["h4", r.id_incidencia + " · " + r.tipo], ["p", "Estado: " + r.estado], ["p", new Date(r.fecha_hora).toLocaleString("es-PE")], ["p", r.descripcion || "Sin descripción"], ["p", "Respuesta: " + (r.solucion || "Pendiente de respuesta")]]) {
          const el = document.createElement(tag); el.textContent = value; card.append(el);
        }
        panel.append(card);
      }
    } catch (error) {
      if (cliente === currentClientId) panel.textContent = "No se pudieron consultar los reportes: " + error.message;
    }
  }

  async function enviarReporte(event) {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type="submit"]');
    if (button.disabled) return;
    if (!currentClientId) { showMessage("report-message", "Debes iniciar sesión como cliente.", "error"); return; }
    const tipo = $("report-category").value;
    const descripcion = $("report-description").value.trim();
    if (!tipo || descripcion.length < 5 || descripcion.length > 2000) {
      showMessage("report-message", "Selecciona una categoría y escribe entre 5 y 2000 caracteres.", "error"); return;
    }
    const cliente = currentClientId;
    button.disabled = true;
    try {
      const { data, error } = await supabase.rpc("ac_reportar_problema", { p_tipo: tipo, p_descripcion: descripcion });
      if (error) throw error;
      if (cliente !== currentClientId) return;
      $("report-form").reset();
      showMessage("report-message", "Reporte " + data + " enviado correctamente.", "success");
      await cargarMisReportes();
    } catch (error) {
      if (cliente === currentClientId) showMessage("report-message", error.message, "error");
    } finally { button.disabled = false; }
  }

  async function loadPortal(user) {
    currentUser = user;

    showPortal();

    if ($("welcome-name")) {
      $("welcome-name").textContent =
        user.user_metadata?.nombre || user.email || "cliente";
    }

    if ($("profile-info")) {
      $("profile-info").textContent = "Cargando perfil...";
    }

    if ($("promotions-list")) {
      $("promotions-list").textContent = "Cargando promociones...";
    }

    try {
      const { data: cliente, error } = await supabase
        .from("cliente")
        .select(
          "id_cliente, tipo_documento, dni, nombre, apellidos, telefono, correo, created_at"
        )
        .eq("id_usuario", user.id)
        .maybeSingle();

      if (error) throw error;

      if (!cliente) {
        currentClientId = null;

        if ($("profile-info")) {
          $("profile-info").textContent =
            "No se encontró un perfil de cliente vinculado a esta cuenta.";
        }

        if ($("promotions-list")) {
          $("promotions-list").textContent =
            "No hay promociones disponibles hasta que se vincule tu perfil.";
        }

        if ($("saldo-amount")) {
          $("saldo-amount").textContent = "S/ --.--";
        }

        return;
      }

      currentClientId = cliente.id_cliente;
      cargarMisReportes();

      if ($("welcome-name")) {
        $("welcome-name").textContent =
          cliente.nombre || user.email || "cliente";
      }

      // Cargar únicamente los cinco datos del perfil.
      await loadProfile(user, cliente);

      await loadBalance(cliente.id_cliente);
      await loadWalletHistory();

      // Verificar asignación de promociones.
      const { error: promoError } = await supabase.rpc(
        "asignar_promociones_cliente"
      );

      if (promoError) {
        console.error(
          "No se pudieron verificar promociones:",
          promoError
        );
      }

      await loadPromotions(
        cliente.id_cliente,
        cliente.created_at
      );

      showMessage("portal-message", "");
    } catch (error) {
      console.error("Error al cargar portal:", error);

      if ($("profile-info")) {
        $("profile-info").textContent =
          "No se pudo cargar el perfil: " + friendlyError(error);
      }

      showMessage(
        "portal-message",
        friendlyError(error),
        "error"
      );
    }
  }

  // ==========================================
  // 17. RECUPERAR CONTRASEÑA
  // ==========================================

  async function forgotPassword() {
    const email = $("email").value.trim().toLowerCase();

    if (!email) {
      showMessage(
        "login-message",
        "Escribe tu correo electrónico primero.",
        "error"
      );

      $("email").focus();
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);

      if (error) throw error;

      showMessage(
        "login-message",
        "Si el correo está registrado, recibirás instrucciones para recuperar tu contraseña.",
        "success"
      );
    } catch (error) {
      console.error("Error al recuperar contraseña:", error);

      showMessage(
        "login-message",
        friendlyError(error),
        "error"
      );
    }
  }

  // ==========================================
  // 18. CERRAR SESIÓN
  // ==========================================

  async function logout() {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      currentUser = null;
      currentClientId = null;

      const overlay = $("reward-announcement");

      if (overlay) overlay.remove();

      document.body.style.overflow = "";

      if ($("login-form")) $("login-form").reset();
      if ($("register-form")) $("register-form").reset();

      showLogin();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);

      showMessage(
        "portal-message",
        friendlyError(error),
        "error"
      );
    }
  }

  // ==========================================
  // 19. CONFIGURACIÓN INICIAL
  // ==========================================

  function start() {
    if (!supabase) {
      console.error(
        "No se encontró window.supabaseClient. Revisa config.js."
      );

      document.body.innerHTML = `
        <main style="padding:40px;color:white">
          <h2>Error de conexión</h2>
          <p>No se encontró la configuración de Supabase.</p>
          <p>Revisa el archivo config.js.</p>
        </main>
      `;

      return;
    }

    // Cambiar entre login y registro.
    if ($("show-register")) {
      $("show-register").addEventListener("click", showRegister);
    }

    if ($("show-login")) {
      $("show-login").addEventListener("click", showLogin);
    }

    // Formularios.
    if ($("register-form")) {
      $("register-form").addEventListener("submit", register);
    }

    if ($("login-form")) {
      $("login-form").addEventListener("submit", login);
    }

    $("report-form")?.addEventListener("submit", enviarReporte);
    $("refresh-reports")?.addEventListener("click", cargarMisReportes);

    // Recuperar contraseña.
    if ($("forgot-password")) {
      $("forgot-password").addEventListener("click", forgotPassword);
    }

    // Cerrar sesión.
    if ($("logout-button")) {
      $("logout-button").addEventListener("click", logout);
    }

    // Campos dinámicos de registro.
    setupMethodFields(
      "register-method",
      "register-mobile-fields",
      "register-bank-fields",
      "register-phone",
      "register-bank",
      "register-account"
    );

    // Campos dinámicos de recarga.
    setupMethodFields(
      "deposit-method",
      "deposit-mobile-fields",
      "deposit-bank-fields",
      "deposit-phone",
      "deposit-bank",
      null
    );

    // Configurar formularios de billetera.
    setupWallet();

    // Validación dinámica de documentos.
    const tipoDoc = $("register-document-type");
    const numeroDoc = $("register-dni");
    if (tipoDoc && numeroDoc) {
      const reglas = {
        DNI: [8, "numeric", "Número de DNI", "Ingresa los 8 dígitos"],
        CE: [12, "text", "Número de carné de extranjería", "Entre 9 y 12 caracteres"],
        PASAPORTE: [20, "text", "Número de pasaporte", "Entre 6 y 20 caracteres"]
      };
      function ajustarDocumento() {
        const [max, modo, etiqueta, ejemplo] = reglas[tipoDoc.value];
        numeroDoc.maxLength = max;
        numeroDoc.inputMode = modo;
        numeroDoc.placeholder = ejemplo;
        $("register-document-label").textContent = etiqueta;
        numeroDoc.value = numeroDoc.value.toUpperCase().replace(tipoDoc.value === "DNI" ? /[^0-9]/g : /[^A-Z0-9]/g, "").slice(0, max);
      }
      tipoDoc.addEventListener("change", () => { numeroDoc.value = ""; ajustarDocumento(); });
      numeroDoc.addEventListener("input", ajustarDocumento);
      ajustarDocumento();
    }

    // Recuperar sesión guardada.
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;

        if (data.session?.user) {
          return routeUser(data.session.user);
        } else {
          showLogin();
        }
      })
      .catch((error) => {
        console.error("Error al recuperar sesión:", error);
        showLogin();
      });

    // Detectar cierre de sesión.
    supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        currentUser = null;
        currentClientId = null;
        $("report-history")?.replaceChildren();
        $("report-form")?.reset();
        showMessage("report-message", "");
        showLogin();
      }
    });

    console.log("Portal Atlantic City iniciado correctamente.");
  }

  // ==========================================
  // 20. EJECUTAR EL SISTEMA
  // ==========================================

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();

(function () {

    function iniciarHistorialDesplegable() {

        const titulos = document.querySelectorAll(
            "h1, h2, h3, h4, h5, h6"
        );

        const titulo = Array.from(titulos).find(
            elemento =>
                elemento.textContent.trim().toLowerCase()
                === "historial de movimientos"
        );

        if (!titulo) return;

        // Localizar el contenedor del historial
        let panel = titulo.parentElement;

        while (panel && !panel.querySelector("table")) {
            panel = panel.parentElement;
        }

        if (!panel || panel === document.body) return;

        if (panel.querySelector(".history-toggle")) {
            return;
        }

        const tabla = panel.querySelector("table");

        if (!tabla) return;

        panel.classList.add("history-collapsible");

        // Crear botón
        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "history-toggle";

        // Recuperar preferencia guardada
        let oculto =
            localStorage.getItem("atlantic-history-hidden")
            === "true";

        function actualizarHistorial() {

            tabla.classList.toggle(
                "history-table-hidden",
                oculto
            );

            panel.classList.toggle(
                "history-is-collapsed",
                oculto
            );

            boton.setAttribute(
                "aria-expanded",
                String(!oculto)
            );

            boton.innerHTML = oculto
                ? `
                    <span>Mostrar historial</span>
                    <span class="history-arrow">⌄</span>
                  `
                : `
                    <span>Ocultar historial</span>
                    <span class="history-arrow">⌃</span>
                  `;

            localStorage.setItem(
                "atlantic-history-hidden",
                String(oculto)
            );
        }

        boton.addEventListener("click", function () {

            oculto = !oculto;

            actualizarHistorial();

        });

        panel.appendChild(boton);

        actualizarHistorial();
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            iniciarHistorialDesplegable
        );

    } else {

        iniciarHistorialDesplegable();

    }

})();