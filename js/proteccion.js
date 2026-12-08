
(async function () {
  "use strict";

  const LOGIN_URL = "portal/portal.html";
  const APP_SCRIPT = "js/app.js";

  const connection = document.getElementById("connection");
  const content = document.getElementById("page-content");
  const logoutButton = document.getElementById("logoutButton");

  let client = null;
  let logoutInProgress = false;

  // -----------------------------------------
  // UTILIDADES
  // -----------------------------------------

  function setConnection(message, status = "loading") {
    if (!connection) return;

    connection.textContent = message;
    connection.dataset.status = status;
  }

  function showLoading(message) {
    if (!content) return;

    content.setAttribute("aria-busy", "true");
    content.innerHTML = `
      <div class="loading">${message}</div>
    `;
  }

  function redirectToLogin() {
    window.location.replace(LOGIN_URL);
  }

  function showFatalError(message) {
    if (content) {
      content.setAttribute("aria-busy", "false");
      content.innerHTML = `
        <div class="card">
          <h2>No se pudo cargar el CRM</h2>
          <p>${message}</p>
          <button class="btn btn-primary" onclick="location.reload()">
            Reintentar
          </button>
        </div>
      `;
    }

    setConnection("Error del sistema", "error");
  }

  // -----------------------------------------
  // 1. VERIFICAR CONFIGURACIÓN
  // -----------------------------------------

  if (
    !window.supabase ||
    !window.SUPABASE_URL ||
    !window.SUPABASE_ANON_KEY
  ) {
    console.error("Falta la configuración de Supabase.");

    showFatalError(
      "No se encontró la configuración de Supabase. Revisa config.js."
    );

    return;
  }

  // -----------------------------------------
  // 2. INICIAR SUPABASE
  // -----------------------------------------

  try {
    client = window.supabaseClient;

    window.supabaseClient = client;

  } catch (error) {
    console.error("Error iniciando Supabase:", error);

    showFatalError("No se pudo iniciar la conexión con la base de datos.");
    return;
  }

  setConnection("Verificando sesión...", "loading");
  showLoading("Verificando acceso al sistema...");

  // -----------------------------------------
  // 3. COMPROBAR SESIÓN
  // -----------------------------------------

  let user;

  try {
    const { data, error } = await client.auth.getSession();

    if (error) throw error;

    if (!data.session || !data.session.user) {
      redirectToLogin();
      return;
    }

    user = data.session.user;

  } catch (error) {
    console.error("Error verificando sesión:", error);

    showFatalError(
      "No se pudo comprobar tu sesión. Recarga la página o vuelve a iniciar sesión."
    );

    return;
  }

  // -----------------------------------------
  // 4. COMPROBAR PERMISOS DE ADMINISTRADOR
  // -----------------------------------------

  setConnection("Verificando permisos...", "loading");

  try {
    const { data: admin, error } = await client
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (!admin) {
      await client.auth.signOut();
      alert("No tienes autorización para acceder al CRM.");
      redirectToLogin();
      return;
    }

  } catch (error) {
    console.error("Error verificando administrador:", error);

    showFatalError(
      "No se pudieron verificar tus permisos. Comprueba tu conexión e inténtalo nuevamente."
    );

    return;
  }

  // -----------------------------------------
  // 5. MOSTRAR USUARIO Y ESTADO
  // -----------------------------------------

  const userEmail = document.getElementById("userEmail");

  if (userEmail) {
    userEmail.textContent = user.email || "Administrador";
    userEmail.title = user.email || "";
  }

  setConnection("Conectado a Supabase", "success");

  // -----------------------------------------
  // 6. CARGAR APP.JS
  // -----------------------------------------

  if (window.crmAppLoaded) {
    console.info("La aplicación CRM ya fue cargada.");
  } else {
    const script = document.createElement("script");

    script.src = APP_SCRIPT;
    script.async = true;

    script.onload = function () {
      window.crmAppLoaded = true;

      console.info("Atlantic City CRM iniciado.");

      if (content) {
        content.setAttribute("aria-busy", "false");
      }
    };

    script.onerror = function () {
      console.error("No se pudo cargar:", APP_SCRIPT);

      showFatalError(
        "No se encontró js/app.js o no se pudo ejecutar. Comprueba que el archivo exista."
      );
    };

    document.body.appendChild(script);
  }

  // -----------------------------------------
  // 7. CERRAR SESIÓN
  // -----------------------------------------

  if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
      if (logoutInProgress) return;

      logoutInProgress = true;
      logoutButton.disabled = true;
      logoutButton.textContent = "Cerrando sesión...";

      try {
        const { error } = await client.auth.signOut();

        if (error) throw error;

        redirectToLogin();

      } catch (error) {
        console.error("Error cerrando sesión:", error);

        alert("No se pudo cerrar la sesión. Intenta nuevamente.");

        logoutInProgress = false;
        logoutButton.disabled = false;
        logoutButton.textContent = "Cerrar sesión";
      }
    });
  }

})();
