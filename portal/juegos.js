(() => {
    "use strict";

    const supabase = window.supabaseClient;
    const $ = id => document.getElementById(id);

    const GAMES = {
        slots: {
            id: "J003",
            name: "TRAGAMONEDAS 777"
        },
        blackjack: {
            id: "J002",
            name: "BLACKJACK"
        },
        roulette: {
            id: "J001",
            name: "RULETA ATLANTIC"
        },
        poker: {
            id: "J004",
            name: "PÓKER"
        }
    };

    const SYMBOLS = [
        "🍒", "🍋", "🔔", "💎", "7️⃣"
    ];

    const RANKS = [
        "A", "2", "3", "4", "5", "6",
        "7", "8", "9", "10", "J", "Q", "K"
    ];

    const SUITS = ["♠", "♥", "♣", "♦"];

    const REDS = [
        1, 3, 5, 7, 9, 12, 14, 16, 18,
        19, 21, 23, 25, 27, 30, 32, 34, 36
    ];

    const WHEEL_ORDER = [
        0, 32, 15, 19, 4, 21, 2, 25,
        17, 34, 6, 27, 13, 36, 11,
        30, 8, 23, 10, 5, 24, 16,
        33, 1, 20, 14, 31, 9, 22,
        18, 29, 7, 28, 12, 35, 3, 26
    ];

    let currentGame = null;
    let state = {};
    let busy = false;
    let ready = false;
    let bet = 25;
    let option = "rojo";

    const selected = new Set();

    const wait = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    function money(value) {
        return Number(value || 0).toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN",
            minimumFractionDigits: 2
        });
    }

    function message(text, type = "") {
        const element = $("game-message");

        if (element) {
            element.textContent = text;
            element.className = "game-message " + type;
        }
    }

    function updateBalance(value) {

        if (!Number.isFinite(Number(value))) return;

        [
            "game-balance",
            "ac-balance",
            "saldo-amount",
            "saldo-amount-card"
        ].forEach(id => {

            const element = $(id);

            if (element) {
                element.textContent = money(value);
            }

        });
    }


    // =========================================
    // CARTAS
    // =========================================

    function card(value, index = 0, selectable = false) {

        if (value === -1) {
            return `
                <button
                    type="button"
                    class="ac-card ac-back"
                    disabled
                >
                    ♠
                </button>
            `;
        }

        const rank = RANKS[value % 13];
        const suit = SUITS[Math.floor(value / 13)];

        const red = suit === "♥" || suit === "♦";

        return `
            <button
                type="button"
                class="ac-card
                    ${red ? "ac-red" : ""}
                    ${selected.has(index) ? "ac-selected" : ""}
                "
                ${selectable
                    ? `data-card="${index}"
                       aria-pressed="${selected.has(index)}"`
                    : "disabled"
                }
            >
                <small>${rank}</small>
                <b>${suit}</b>
                <small>${rank}</small>
            </button>
        `;
    }

    function total(cards) {

        let points = cards.reduce(
            (sum, c) => sum + Math.min(c % 13 + 1, 10),
            0
        );

        if (
            points <= 11 &&
            cards.some(c => c % 13 === 0)
        ) {
            points += 10;
        }

        return points;
    }


    // =========================================
    // TRAGAMONEDAS
    // =========================================

    function renderSlots() {

        const reels = state.simbolos || [0, 4, 3];

        return `
            <div class="ac-slot-machine">

                <div class="ac-slot-title">
                    ATLANTIC 777
                </div>

                <div class="ac-reels">

                    ${reels.map(symbol => `
                        <div class="ac-reel">
                            ${SYMBOLS[symbol]}
                        </div>
                    `).join("")}

                </div>

                <div class="ac-slot-footer">
                    TRAGAMONEDAS DEMO
                </div>

            </div>
        `;
    }


    // =========================================
    // BLACKJACK
    // =========================================

    function renderBlackjack() {

        const dealer = state.dealer || [-1, -1];
        const player = state.mano || [-1, -1];

        return `
            <div class="ac-hand">

                <h3>
                    CRUPIER
                    ${dealer.includes(-1)
                        ? ""
                        : " · " + total(dealer)
                    }
                </h3>

                <div class="ac-cards">
                    ${dealer.map(c => card(c)).join("")}
                </div>

            </div>

            <div class="ac-table-divider">
                BLACKJACK · 21
            </div>

            <div class="ac-hand">

                <h3>
                    JUGADOR
                    ${player.includes(-1)
                        ? ""
                        : " · " + total(player)
                    }
                </h3>

                <div class="ac-cards">
                    ${player.map(c => card(c)).join("")}
                </div>

            </div>
        `;
    }


    // =========================================
    // RULETA
    // =========================================

    function rouletteColor(n) {

        if (n === 0) return "#16864b";

        return REDS.includes(n)
            ? "#b72c3b"
            : "#20232a";
    }

    function renderRoulette() {

        const step = 360 / 37;

        const gradient = WHEEL_ORDER.map((n, i) => {

            return `
                ${rouletteColor(n)}
                ${i * step}deg
                ${(i + 1) * step}deg
            `;

        }).join(",");

        const rotation = state.numero === undefined
            ? 0
            : -WHEEL_ORDER.indexOf(state.numero) * step;

        const options = [
            "rojo",
            "negro",
            "par",
            "impar",
            ...Array.from(
                { length: 37 },
                (_, i) => String(i)
            )
        ];

        return `
            <div class="ac-wheel-wrap">

                <div class="ac-pointer">▼</div>

                <div
                    class="ac-wheel"
                    style="
                        background: conic-gradient(
                            from -4.8649deg,
                            ${gradient}
                        );
                        transform: rotate(${rotation}deg);
                    "
                >

                    ${WHEEL_ORDER.map((n, i) => `
                        <span
                            style="
                                transform:
                                    rotate(${i * step}deg)
                                    translateY(-119px);
                            "
                        >
                            ${n}
                        </span>
                    `).join("")}

                </div>

                <b class="ac-wheel-center">
                    ${state.numero ?? "AC"}
                </b>

            </div>

            <p class="ac-selection">
                Selección: ${option.toUpperCase()}
            </p>

            <div class="ac-grid">

                ${options.map(n => `
                    <button
                        type="button"
                        data-option="${n}"
                        class="
                            ${option === n ? "ac-selected" : ""}
                            ${n === "rojo" || REDS.includes(+n)
                                ? "ac-rbet"
                                : n === "0"
                                    ? "ac-zero"
                                    : ""
                            }
                        "
                    >
                        ${n.toUpperCase()}
                    </button>
                `).join("")}

            </div>
        `;
    }


    // =========================================
    // PÓKER
    // =========================================

    function renderPoker() {

        const cards = state.mano || [
            -1, -1, -1, -1, -1
        ];

        return `
            <div class="ac-poker-title">
                ATLANTIC POKER
            </div>

            <div class="ac-cards">

                ${cards.map((c, i) =>
                    card(c, i + 1, state.activa)
                ).join("")}

            </div>

            <p class="ac-poker-status">

                ${state.activa
                    ? "Selecciona las cartas que quieres cambiar."
                    : state.combinacion || "Póker de cinco cartas"
                }

            </p>

            ${state.activa ? `
                <p>
                    Cartas seleccionadas: ${selected.size}
                </p>
            ` : ""}
        `;
    }


    // =========================================
    // REGLAS
    // =========================================

    const RULES = {

        slots:
            "Tres símbolos iguales: ×15. Tres sietes: ×40.",

        blackjack:
            "Acércate a 21 sin pasarte. El crupier se planta en 17. Blackjack natural 3:2.",

        roulette:
            "Número exacto ×36. Color o paridad ×2. El cero no paga color ni paridad.",

        poker:
            "Pareja alta ×1 · Doble pareja ×2 · Trío ×3 · Escalera ×4 · Color ×6 · Full ×9 · Póker ×25 · Escalera de color ×50."

    };


    // =========================================
    // MOSTRAR JUEGO
    // =========================================

    function render() {

        if (!currentGame) return;

        let stage = "";
        let actions = "";

        const active = state.activa;

        if (currentGame === "slots") {
            stage = renderSlots();
        }

        if (currentGame === "blackjack") {

            stage = renderBlackjack();

            if (active) {

                actions = `
                    <button data-action="pedir">
                        PEDIR CARTA
                    </button>

                    <button data-action="plantar">
                        PLANTARSE
                    </button>
                `;
            }
        }

        if (currentGame === "roulette") {
            stage = renderRoulette();
        }

        if (currentGame === "poker") {

            stage = renderPoker();

            if (active) {

                actions = `
                    <button data-action="cambiar">
                        CONFIRMAR CARTAS
                    </button>
                `;
            }
        }

        let actionLabel = "REPARTIR CARTAS";

        if (currentGame === "slots") {
            actionLabel = "GIRAR RODILLOS";
        }

        if (currentGame === "roulette") {
            actionLabel = "GIRAR RULETA";
        }

        let result = "ESPERANDO PARTIDA";

        if (active) {
            result = "PARTIDA ACTIVA";
        } else if (state.resultado) {

            result = `
                ${state.resultado}
                · Retorno ${money(state.premio)}
            `;

        }

        $("game-content").innerHTML = `

            <section class="ac-game">

                <header>

                    <span>MODO DEMOSTRACIÓN</span>

                    <h2>
                        ${GAMES[currentGame].name}
                    </h2>

                    <p>
                        Saldo disponible:

                        <strong id="ac-balance">
                            ${state.saldo_final === undefined
                                ? "—"
                                : money(state.saldo_final)
                            }
                        </strong>
                    </p>

                </header>

                <div class="ac-stage">
                    ${stage}
                </div>

                <p class="ac-rules">
                    ${RULES[currentGame]}
                </p>

                <div class="ac-controls">

                    ${active ? actions : `

                        <label>
                            Apuesta virtual S/

                            <input
                                id="ac-bet"
                                type="number"
                                min="0.01"
                                max="1000"
                                step="0.01"
                                value="${Number.isFinite(bet) ? bet : 25}"
                            >
                        </label>

                        <button data-action="iniciar">
                            ${busy ? "PROCESANDO..." : actionLabel}
                        </button>

                    `}

                </div>

                <div
                    class="ac-result"
                    aria-live="polite"
                >
                    ${result}
                </div>

            </section>
        `;

        $("game-content")
            .querySelectorAll(
                "button:not(.ac-card), input, button[data-card]"
            )
            .forEach(button => {
                button.disabled = busy || !ready;
            });

    }


    // =========================================
    // CONEXIÓN CON SUPABASE
    // =========================================

    async function rpc(action, extra = {}) {

        if (!supabase) {
            throw new Error("No existe conexión con Supabase.");
        }

        const { data, error } = await supabase.rpc(
            "ac_jugar",
            {
                p_juego: GAMES[currentGame].id,
                p_accion: action,
                ...extra
            }
        );

        if (error) throw error;

        return data;
    }


    // =========================================
    // ABRIR MODAL
    // =========================================

    async function openGame(game) {

        if (busy || !GAMES[game]) return;

        currentGame = game;
        state = {};

        selected.clear();

        ready = false;
        busy = true;

        $("game-modal").hidden = false;

        $("game-modal").setAttribute(
            "aria-hidden",
            "false"
        );

        document.body.classList.add(
            "game-modal-open"
        );

        $("current-game-label").textContent =
            GAMES[game].name;

        render();

        message("Consultando saldo de Supabase...");

        try {

            state = await rpc("estado");

            updateBalance(state.saldo_final);

            ready = true;

            message("Saldo virtual conectado.", "success");

        } catch (error) {

            message(error.message, "error");

        } finally {

            busy = false;

            render();

        }
    }


    // =========================================
    // PROCESAR PARTIDA
    // =========================================

    async function play(action) {

        if (busy || !ready || !currentGame) return;

        const input = $("ac-bet");

        if (input) {
            bet = Number(input.value);
        }

        if (
            action === "iniciar" &&
            (
                !Number.isFinite(bet) ||
                bet < 0.01 ||
                bet > 1000 ||
                Math.abs(
                    bet * 100 - Math.round(bet * 100)
                ) > 0.0000001
            )
        ) {

            message("Ingresa una apuesta válida.", "error");

            return;
        }

        busy = true;

        render();

        let timer;

        try {

            message("Procesando partida...");


            // ANIMACIÓN DE TRAGAMONEDAS

            if (currentGame === "slots") {

                timer = setInterval(() => {

                    document
                        .querySelectorAll(".ac-reel")
                        .forEach(reel => {

                            reel.textContent = SYMBOLS[
                                Math.floor(Math.random() * 5)
                            ];

                        });

                }, 85);

            }


            // RESULTADO DEL SERVIDOR

            const next = await rpc(

                action,

                action === "iniciar"

                    ? {
                        p_apuesta: bet,
                        p_opcion: option,
                        p_partida: crypto.randomUUID()
                    }

                    : {
                        p_partida: state.id_partida,
                        p_version: state.version,
                        p_cambios: [...selected]
                    }

            );


            // ANIMACIÓN DE RULETA

            if (currentGame === "roulette") {

                const wheel = document.querySelector(
                    ".ac-wheel"
                );

                if (wheel) {

                    wheel.style.transition =
                        "transform 2.2s cubic-bezier(.12,.65,.15,1)";

                    const angle =
                        1800 -
                        WHEEL_ORDER.indexOf(next.numero)
                        * 360 / 37;

                    wheel.style.transform =
                        `rotate(${angle}deg)`;

                    await wait(2250);

                }

            } else {

                await wait(
                    currentGame === "slots" ? 900 : 220
                );

            }


            // MOSTRAR RESULTADO REAL

            state = next;

            selected.clear();

            updateBalance(state.saldo_final);

            document.dispatchEvent(
                new CustomEvent(
                    "atlantic:balance-updated",
                    {
                        detail: {
                            saldo: state.saldo_final
                        }
                    }
                )
            );

            message(
                "Partida registrada en Supabase.",
                "success"
            );

        } catch (error) {

            ready = false;

            message(
                error.message +
                " — vuelve a abrir el juego para verificar el estado.",
                "error"
            );

        } finally {

            clearInterval(timer);

            busy = false;

            render();

        }
    }


    // =========================================
    // CERRAR MODAL
    // =========================================

    function closeGame() {

        if (busy) return;

        currentGame = null;

        $("game-modal").hidden = true;

        $("game-modal").setAttribute(
            "aria-hidden",
            "true"
        );

        document.body.classList.remove(
            "game-modal-open"
        );

    }


    // =========================================
    // EVENTOS
    // =========================================

    $("featured-games")?.addEventListener(
        "click",
        event => {

            const button = event.target.closest(
                "[data-game]"
            );

            if (button) {
                openGame(button.dataset.game);
            }

        }
    );

    $("game-content")?.addEventListener(
        "click",
        event => {

            if (busy || !ready) return;

            const button = event.target.closest("button");

            if (!button) return;


            // SELECCIONAR RULETA

            if (button.dataset.option) {

                bet = Number(
                    $("ac-bet")?.value || bet
                );

                option = button.dataset.option;

                render();

                return;
            }


            // SELECCIONAR CARTAS DE PÓKER

            if (button.dataset.card) {

                const index = Number(
                    button.dataset.card
                );

                if (selected.has(index)) {

                    selected.delete(index);

                } else {

                    selected.add(index);

                }

                render();

                return;
            }


            // EJECUTAR ACCIÓN

            if (button.dataset.action) {

                play(button.dataset.action);

            }

        }
    );

    $("back-to-games")?.addEventListener(
        "click",
        closeGame
    );

    $("game-modal")?.addEventListener(
        "click",
        event => {

            if (event.target.matches("[data-close-game]")) {
                closeGame();
            }

        }
    );

    document.addEventListener(
        "keydown",
        event => {

            if (event.key === "Escape" && currentGame) {
                closeGame();
            }

        }
    );

    if ($("reset-game-balance")) {

        $("reset-game-balance").hidden = true;

    }

    if ($("game-balance")) {

        $("game-balance").textContent = "—";

    }

    console.log(
        "Atlantic City: juegos de demostración inicializados."
    );

})();