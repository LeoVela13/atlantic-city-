
/* =====================================================
   ATLANTIC CITY
   CONEXION DE SALDO, RECARGAS, RETIROS Y JUEGOS
   ===================================================== */

// Utiliza el cliente que ya tienes configurado.
const db = window.supabaseClient;

// Comprobar conexión
if (!db) {
    console.error("No se encontró el cliente de Supabase.");
}

// =====================================================
// 1. OBTENER SALDO DEL CLIENTE
// =====================================================

async function obtenerSaldo() {
    const { data: { user }, error: authError } =
        await db.auth.getUser();

    if (authError || !user) {
        throw new Error("Debes iniciar sesión.");
    }

    const { data: cliente, error: clienteError } =
        await db
            .from("cliente")
            .select("id_cliente")
            .eq("id_usuario", user.id)
            .single();

    if (clienteError) throw clienteError;

    const { data, error } = await db
        .from("saldo_cliente")
        .select("saldo")
        .eq("id_cliente", cliente.id_cliente)
        .single();

    if (error) throw error;

    return Number(data.saldo);
}

// =====================================================
// 2. MOSTRAR SALDO EN LA PAGINA
// =====================================================

async function actualizarSaldo() {
    try {
        const saldo = await obtenerSaldo();

        const elementos = document.querySelectorAll(
            "#saldoCliente, #saldo, .saldo-cliente"
        );

        elementos.forEach(elemento => {
            elemento.textContent =
                "S/ " + saldo.toFixed(2);
        });

        return saldo;

    } catch (error) {
        console.error("Error al obtener saldo:", error);
        throw error;
    }
}

// =====================================================
// 3. RECARGAR SALDO
// =====================================================

async function recargarSaldo(monto, metodo = "SIMULADO") {
    try {
        const { data, error } = await db.rpc(
            "recargar_saldo_demo",
            {
                p_monto: Number(monto),
                p_metodo: metodo
            }
        );

        if (error) throw error;

        await actualizarSaldo();

        alert(
            "Recarga simulada correctamente.\n" +
            "Nuevo saldo: S/ " +
            Number(data.saldo_nuevo).toFixed(2)
        );

        return data;

    } catch (error) {
        alert(error.message);
        throw error;
    }
}

// =====================================================
// 4. RETIRAR SALDO
// =====================================================

async function retirarSaldo(monto, metodo = "SIMULADO") {
    try {
        const { data, error } = await db.rpc(
            "retirar_saldo_demo",
            {
                p_monto: Number(monto),
                p_metodo: metodo
            }
        );

        if (error) throw error;

        await actualizarSaldo();

        alert(
            "Retiro simulado correctamente.\n" +
            "Nuevo saldo: S/ " +
            Number(data.saldo_nuevo).toFixed(2)
        );

        return data;

    } catch (error) {
        alert(error.message);
        throw error;
    }
}

// =====================================================
// 5. JUGAR
// =====================================================

async function jugar(idJuego, apuesta) {
    try {
        const { data, error } = await db.rpc(
            "jugar_demo",
            {
                p_id_juego: idJuego,
                p_apuesta: Number(apuesta)
            }
        );

        if (error) throw error;

        await actualizarSaldo();

        if (data.resultado === "GANADA") {
            alert(
                "¡Felicidades, ganaste!\n" +
                "Premio: S/ " +
                Number(data.premio).toFixed(2) +
                "\nSaldo: S/ " +
                Number(data.saldo_final).toFixed(2)
            );
        } else {
            alert(
                "Esta vez perdiste.\n" +
                "Apuesta: S/ " +
                Number(data.apuesta).toFixed(2) +
                "\nSaldo: S/ " +
                Number(data.saldo_final).toFixed(2)
            );
        }

        return data;

    } catch (error) {
        alert(error.message);
        throw error;
    }
}

// =====================================================
// 6. HISTORIAL DE MOVIMIENTOS
// =====================================================

async function obtenerMovimientos() {
    const { data: { user }, error: authError } =
        await db.auth.getUser();

    if (authError || !user) {
        throw new Error("Debes iniciar sesión.");
    }

    const { data: cliente, error: clienteError } =
        await db
            .from("cliente")
            .select("id_cliente")
            .eq("id_usuario", user.id)
            .single();

    if (clienteError) throw clienteError;

    const { data, error } = await db
        .from("movimientos_demo")
        .select("*")
        .eq("id_cliente", cliente.id_cliente)
        .order("creado_en", { ascending: false });

    if (error) throw error;

    return data;
}

// =====================================================
// 7. HISTORIAL DE APUESTAS
// =====================================================

async function obtenerApuestas() {
    const { data, error } = await db
        .from("apuestas_demo")
        .select(`
            id_apuesta,
            apuesta,
            premio,
            resultado,
            creado_en,
            juego:id_juego(nombre)
        `)
        .order("creado_en", { ascending: false });

    if (error) throw error;

    return data;
}

// =====================================================
// 8. INICIALIZAR
// =====================================================

document.addEventListener("DOMContentLoaded", async () => {
    try {
        await actualizarSaldo();
    } catch (error) {
        console.error(error.message);
    }
});
