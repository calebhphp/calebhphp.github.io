// LunchBox, static demo. Same screens, texts and rules as the PHP app (event-kiosk), but the
// "database" is a JSON object in localStorage, so it runs on any static host. Every tab of the
// demo reads the same object; the storage event and a BroadcastChannel tell the other tabs
// (TV, buffet, dashboard) to redraw when something changes.
(() => {
    'use strict';

    const KEY = 'lunchbox-demo.v1';
    const UNLOCK_KEY = 'lunchbox-demo.v1.unlock';
    const GUEST_KEY = 'lunchbox-demo.v1.guest';
    const CHANNEL = 'lunchbox-demo';
    const EVENT_NAME = 'Congresso Vértice de Cardiologia 2027';
    const SLOT_HOURS = 3;
    const LOW_STOCK = 10;
    const IDLE_SECONDS = 60;
    const RETURN_SECONDS = 30;
    const PINS = { kitchen: '1234', dashboard: '4321' };

    // Fictional event day. The demo clock starts at 13:10 and runs with the real one, but stops
    // at 14:55 so the lunch menu stays on screen however long the page is left open.
    const at = (h, m = 0, s = 0) => new Date(2027, 4, 14, h, m, s).getTime();
    const BASE = at(13, 10);
    const CAP = at(14, 55) - BASE;
    const MIN = 60000;

    const body = document.body;
    const page = body.dataset.page;
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Storage that never throws (private windows, blocked storage) ----------------------
    function storage(kind) {
        const memory = {};
        const area = () => window[kind];
        return {
            get(key) {
                if (key in memory) return memory[key];
                try { return area().getItem(key); } catch { return null; }
            },
            set(key, value) {
                try { area().setItem(key, value); delete memory[key]; } catch { memory[key] = value; }
            },
            del(key) {
                delete memory[key];
                try { area().removeItem(key); } catch { /* nothing stored */ }
            },
        };
    }
    const ls = storage('localStorage');
    const ss = storage('sessionStorage');

    let channel = null;
    try { channel = new BroadcastChannel(CHANNEL); } catch { channel = null; }

    // ---- Texts (from src/lang/pt-BR.php) ------------------------------------------------------
    const T = {
        'a11y.skip': 'Pular para o conteúdo',
        'nav.cancel': 'Cancelar',
        'nav.home': 'Voltar ao início',
        'nav.finish': 'Concluir',
        'nav.lock': 'Bloquear',
        'step.of': 'Passo {n} de 3',
        'period.dawn': 'Madrugada',
        'period.morning': 'Manhã',
        'period.lunch': 'Almoço',
        'period.afternoon': 'Tarde',
        'period.evening': 'Noite',
        'tag.veg': 'Vegetariano',
        'tag.vegan': 'Vegano',
        'tag.sg': 'Sem glúten',
        'tag.sl': 'Sem lactose',
        'attract.title': 'Início',
        'attract.now': 'Agora: {period}, das {from}h às {to}h.',
        'attract.combos_one': '1 combo disponível',
        'attract.combos_many': '{n} combos disponíveis',
        'attract.headline': 'Peça sua refeição aqui',
        'attract.sub': 'Leva menos de um minuto. Você escolhe o combo e retira no balcão quando sua senha for chamada.',
        'attract.cta': 'Toque para começar',
        'attract.step1': 'Faça seu cadastro',
        'attract.step2': 'Escolha o combo',
        'attract.step3': 'Retire com a senha',
        'reg.title': 'Cadastro',
        'reg.headline': 'Quem vai retirar o pedido?',
        'reg.sub': 'Seu nome sai na etiqueta do pedido, para a equipe do balcão chamar você.',
        'reg.privacy_title': 'Como usamos seus dados (LGPD)',
        'reg.privacy_text': 'Nome e e-mail servem para organizar a retirada neste evento. Você pode pedir a exclusão a qualquer momento no balcão.',
        'reg.name': 'Nome e sobrenome',
        'reg.email': 'E-mail',
        'reg.professional_id': 'Registro profissional (CRM, COREN)',
        'reg.optional': '(opcional)',
        'reg.required': '(obrigatório)',
        'reg.consent_privacy': 'Li o aviso de privacidade e aceito o uso dos meus dados para este pedido.',
        'reg.consent_marketing': 'Quero receber novidades do patrocinador por e-mail.',
        'reg.submit': 'Ver o cardápio',
        'reg.error_summary': 'Faltou alguma coisa. Confira os campos marcados.',
        'reg.error_name': 'Digite seu nome (até 80 letras).',
        'reg.error_email': 'Digite um e-mail válido, como nome@exemplo.com.',
        'reg.error_professional_id': 'O registro tem até 20 caracteres.',
        'reg.error_privacy': 'Para continuar, marque que leu o aviso de privacidade.',
        'menu.title': 'Cardápio',
        'menu.headline': '{name}, escolha seu combo',
        'menu.slot': '{period}, das {from}h às {to}h',
        'menu.filter_label': 'Mostrar só',
        'menu.filter_all': 'Tudo',
        'menu.filter_empty': 'Nenhum combo deste horário tem essa marcação. Toque em "Tudo" para ver o cardápio inteiro.',
        'menu.left': 'Restam {n}',
        'menu.last_few': 'Últimas {n} unidades',
        'menu.last_one': 'Última unidade',
        'menu.sold_out': 'Esgotado',
        'menu.picked': 'Escolhido',
        'menu.pick_hint': 'Toque em um combo para escolher.',
        'menu.confirm': 'Confirmar pedido',
        'menu.just_ended': '{name} acabou de esgotar. Escolha outro combo.',
        'menu.empty_title': 'Os combos deste horário acabaram',
        'menu.empty_text': 'O próximo cardápio abre às {to}h. Volte daqui a pouco.',
        'done.title': 'Pedido confirmado',
        'done.headline': 'Pedido feito, {name}',
        'done.text': 'Guarde o número da sua senha. Ela aparece no telão ao lado do balcão.',
        'done.how_preparing': 'Em "Preparando", seu combo está sendo montado.',
        'done.how_ready': 'Em "Pronto", é só retirar no balcão.',
        'done.code_label': 'Sua senha',
        'done.return': 'Esta tela volta ao início em',
        'idle.title': 'Ainda está aí?',
        'idle.text': 'Por segurança dos seus dados, esta tela volta ao início em',
        'idle.stay': 'Continuar meu pedido',
        'tv.title': 'Painel de senhas',
        'tv.preparing': 'Preparando',
        'tv.ready': 'Pronto, retire no balcão',
        'tv.preparing_empty': 'Nenhum pedido na fila.',
        'tv.ready_empty': 'Nenhuma senha chamada no momento.',
        'tv.more': 'e mais {n} na fila',
        'tv.foot': 'Ainda não pediu? Use o totem do estande.',
        'pin.label': 'PIN de acesso',
        'pin.open': 'Entrar',
        'pin.wrong': 'PIN incorreto. Tente de novo.',
        'kitchen.title': 'Balcão',
        'kitchen.summary': '{queued} na fila, {ready} prontos, {delivered} entregues hoje',
        'kitchen.open_tv': 'Abrir painel de senhas',
        'kitchen.queued': 'Preparando',
        'kitchen.ready': 'Prontos para retirar',
        'kitchen.queued_empty': 'Fila vazia. Novos pedidos aparecem aqui sozinhos.',
        'kitchen.ready_empty': 'Nenhum pedido esperando retirada.',
        'kitchen.since': '{time} (há {min} min)',
        'kitchen.mark_ready': 'Marcar pronto',
        'kitchen.mark_delivered': 'Entregar',
        'kitchen.print': 'Etiqueta',
        'kitchen.stock': 'Estoque das {from}h às {to}h',
        'kitchen.low_stock': 'Estoque baixo',
        'ticket.title': 'Etiqueta {code}',
        'ticket.foot': 'Pedido às {time}. Bom apetite!',
        'ticket.print': 'Imprimir',
        'ticket.close': 'Fechar',
        'dashboard.title': 'Painel do patrocinador',
        'dashboard.sub': 'Somente números somados. Nenhum dado pessoal aparece aqui.',
        'dashboard.export': 'Baixar resumo em CSV',
        'dashboard.orders': 'Pedidos',
        'dashboard.signups': 'Cadastros',
        'dashboard.opt_in': 'Aceitaram novidades',
        'dashboard.opt_in_note': '{n} de {total} cadastros',
        'dashboard.peak': 'Horário de pico',
        'dashboard.peak_note': '{n} pedidos nessa hora',
        'dashboard.peak_mark': '(pico)',
        'dashboard.wait': 'Tempo até ficar pronto',
        'dashboard.stock_left': 'Estoque restante',
        'dashboard.sold_out_note': '{n} combos esgotados',
        'dashboard.sold_out_one': '1 combo esgotado',
        'dashboard.by_hour': 'Pedidos por hora',
        'dashboard.chart_label': 'Gráfico de barras com os pedidos de cada hora. Pico às {hour}h, com {n} pedidos.',
        'dashboard.top': 'Combos mais pedidos',
        'dashboard.no_orders': 'Ainda não há pedidos.',
        'dashboard.stock': 'Estoque por combo',
        'dashboard.col_combo': 'Combo',
        'dashboard.col_slot': 'Horário',
        'dashboard.col_left': 'Restam',
        'dashboard.col_initial': 'Inicial',
        'ai.title': 'Relatório e perguntas',
        'ai.privacy': 'O relatório recebe apenas os números somados desta página. Nomes, e-mails e registros nunca são usados.',
        'ai.source_demo': 'Modo demonstração (sem IA)',
        'ai.demo_hint': 'Nesta demonstração, os textos saem de modelos fixos preenchidos com os números da página. No evento, o mesmo relatório pode ser escrito por IA a partir dos mesmos números somados.',
        'ai.report_title': 'Relatório pós-evento',
        'ai.report_button': 'Gerar relatório',
        'ai.report_again': 'Gerar de novo',
        'ai.ask_title': 'Pergunte aos dados',
        'ai.ask_label': 'Sua pergunta',
        'ai.ask_placeholder': 'Ex.: qual foi o horário de pico?',
        'ai.ask_button': 'Perguntar',
    };

    function t(key, vars = {}) {
        let text = T[key] ?? key;
        for (const [name, value] of Object.entries(vars)) text = text.split('{' + name + '}').join(String(value));
        return text;
    }

    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const te = (key, vars) => esc(t(key, vars));

    // ---- Icons (src/icons.php) ------------------------------------------------------------
    const ICONS = {
        lunchbox: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M9 9V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V9M3 13.5h18M12 12v3"/>',
        arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        x: '<path d="M6 6l12 12M18 6L6 18"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        veg: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14zM5 19l7-7"/>',
        vegan: '<path d="M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3 2-5 7-5 0 4-3 5-7 5z"/>',
        sg: '<path d="M12 5v15M12 9c-2 0-3-1-3-3M12 9c2 0 3-1 3-3M12 14c-2 0-3-1-3-3M12 14c2 0 3-1 3-3M4 4l16 16"/>',
        sl: '<path d="M8 4h8l-1 16H9L8 4zM8.4 10h7.2M4 4l16 16"/>',
        alert: '<path d="M12 4l9 16H3L12 4zM12 10v4M12 17h.01"/>',
        bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2zM10 20a2 2 0 0 0 4 0"/>',
        pot: '<path d="M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6zM3 10h18M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>',
        printer: '<path d="M7 8V4h10v4M7 17H5a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/>',
        lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
        download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
        box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4V8zM4 8l8 4 8-4M12 12v8"/>',
        chat: '<path d="M4 5h16v11H9l-5 4V5z"/>',
        doc: '<path d="M7 3h7l4 4v14H7V3zM14 3v4h4M10 12h5M10 16h5"/>',
        trend: '<path d="M4 17l5-6 4 4 7-9M15 6h5v5"/>',
        screen: '<rect x="3" y="5" width="18" height="12" rx="1"/><path d="M8 21h8M12 17v4"/>',
        touch: '<path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V8.5a1.5 1.5 0 0 1 3 0V11M15 11v-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4.5a1.4 1.4 0 0 1 2.2-1.7L9 14"/>',
    };
    const icon = (name) => '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" '
        + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
        + (ICONS[name] || '') + '</svg>';

    // ---- Demo menu (database/menus.php, theme cardio): [slot, name, description, tags, stock] --
    const MENU = [
        [0, 'Lanche da madrugada', 'Misto quente e suco de laranja', '', 30],
        [1, 'Lanche da madrugada', 'Misto quente e suco de laranja', '', 30],
        [2, 'Pão na chapa', 'Pão na chapa, ovos mexidos e café', 'veg', 40],
        [2, 'Iogurte com granola', 'Iogurte natural, granola e frutas da estação', 'veg', 30],
        [2, 'Tapioca de coco', 'Tapioca com coco fresco e suco de uva integral', 'vegan,sg,sl', 25],
        [3, 'Sanduíche natural', 'Frango desfiado, cenoura e suco de laranja', '', 45],
        [3, 'Salada de frutas', 'Frutas picadas com castanhas e mel de agave', 'vegan,sg,sl', 35],
        [3, 'Pão de queijo', 'Três pães de queijo e café coado', 'veg,sg', 40],
        [4, 'Frango grelhado', 'Frango grelhado, arroz integral e legumes no vapor', 'sg,sl', 90],
        [4, 'Lasanha de berinjela', 'Berinjela, molho de tomate e queijo gratinado', 'veg', 60],
        [4, 'Bowl de grão-de-bico', 'Grão-de-bico, quinoa e legumes assados', 'vegan,sg,sl', 40],
        [4, 'Escondidinho de carne', 'Carne desfiada com purê de mandioca', 'sg', 70],
        [5, 'Wrap de atum', 'Wrap integral de atum e chá gelado', '', 50],
        [5, 'Brownie com café', 'Brownie de chocolate meio amargo e café', 'veg', 50],
        [5, 'Frutas secas', 'Mix de frutas secas, castanhas e água de coco', 'vegan,sg,sl', 40],
        [6, 'Quiche de alho-poró', 'Quiche com salada verde', 'veg', 40],
        [6, 'Caldo de abóbora', 'Caldo de abóbora com gengibre', 'vegan,sg,sl', 40],
        [6, 'Wrap de frango', 'Wrap de frango com água com gás', '', 40],
        [7, 'Lanche da noite', 'Mini pizza de muçarela e refrigerante', 'veg', 30],
    ];
    const TAGS = ['veg', 'vegan', 'sg', 'sl'];
    const SLOT_COUNT = 8;

    // ---- Fictional event day (tools/seed-demo.php) -----------------------------------------
    function rng(seed) {
        return () => {
            seed = (seed + 0x6D2B79F5) | 0;
            let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
            return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
        };
    }

    function uuid(random = Math.random) {
        const bytes = new Uint8Array(16);
        if (random === Math.random && window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
        else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(random() * 256);
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }

    const pickupCode = (orderId) => String(100 + ((orderId - 1) % 900));

    function seed() {
        const random = rng(2027);
        const between = (min, max) => min + Math.floor(random() * (max - min + 1));
        const first = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Karina', 'Lucas',
            'Marina', 'Nelson', 'Olívia', 'Paulo', 'Renata', 'Sérgio', 'Tatiana', 'Vítor', 'Yara', 'Otávio', 'Lívia', 'Caio'];
        const last = ['Almeida', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Freitas', 'Gouveia', 'Lacerda', 'Moraes', 'Nogueira',
            'Pacheco', 'Queiroz', 'Ramos', 'Siqueira', 'Teixeira', 'Vasconcelos'];

        const combos = MENU.map(([slot, name, desc, tags, stock], i) => ({
            id: i + 1, slot, name, desc, tags: tags ? tags.split(',') : [], stock, initial: stock,
        }));

        const now = BASE;
        const currentSlot = Math.floor(13 / SLOT_HOURS);
        const firstSlot = Math.floor(7 / SLOT_HOURS); // doors open at 7:00
        // Share of each combo's stock sold, by position inside the slot. In the current slot the
        // second combo is left with 6 units and the third one sells out.
        const pastShare = [0.85, 0.7, 0.9, 0.6];
        const plan = {};
        for (const combo of combos) {
            if (combo.slot < firstSlot || combo.slot > currentSlot) continue;
            const list = (plan[combo.slot] ||= []);
            const position = list.length;
            const s = combo.stock;
            const sold = combo.slot === currentSlot
                ? ([Math.round(s * 0.6), s - 6, s, Math.round(s * 0.3)][position] ?? 0)
                : Math.round(s * (pastShare[position] ?? 0.5));
            list.push({ id: combo.id, sold });
        }

        const orderTimes = [];
        for (const [slotKey, list] of Object.entries(plan)) {
            const slot = Number(slotKey);
            const start = at(Math.max(7, slot * SLOT_HOURS), 0);
            const end = slot === currentSlot ? now : at(Math.min(23, (slot + 1) * SLOT_HOURS - 1), 59);
            const span = Math.max(60, Math.floor((end - start) / 1000));
            for (const item of list) {
                for (let i = 0; i < item.sold; i++) orderTimes.push([start + between(0, span - 30) * 1000, item.id]);
            }
        }
        orderTimes.sort((a, b) => a[0] - b[0]);

        const guests = [];
        const orders = [];
        const open = 9; // the last orders stay on the buffet screen: 5 queued, 4 ready
        const total = orderTimes.length;
        orderTimes.forEach(([time, comboId], n) => {
            const f = first[between(0, first.length - 1)];
            const l = last[between(0, last.length - 1)];
            const email = `${f}.${l}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() + (n + 1) + '@example.com';
            const guestId = n + 1;
            guests.push({ id: guestId, name: `${f} ${l}`, email, pid: null, optIn: between(1, 100) <= 62, at: time - 40000 });
            const combo = combos[comboId - 1];
            combo.stock -= 1;
            const order = {
                id: n + 1, uuid: uuid(random), code: pickupCode(n + 1), guestId, comboId,
                status: 'queued', at: time, readyAt: null, deliveredAt: null,
            };
            const left = total - n;
            if (left > open) {
                const ready = Math.min(now, time + between(2, 6) * MIN);
                order.status = 'delivered';
                order.readyAt = ready;
                order.deliveredAt = Math.min(now, ready + between(1, 4) * MIN);
            } else if (left > 5) {
                order.status = 'ready';
                order.readyAt = Math.min(now, time + 3 * MIN);
            }
            orders.push(order);
        });

        return { v: 1, seededAt: Date.now(), combos, guests, orders };
    }

    // ---- State ------------------------------------------------------------------------------
    function load() {
        const raw = ls.get(KEY);
        if (raw) {
            try {
                const state = JSON.parse(raw);
                if (state && state.v === 1 && Array.isArray(state.orders) && Array.isArray(state.combos)) return state;
            } catch { /* broken JSON: seed again */ }
        }
        const state = seed();
        save(state);
        return state;
    }

    function save(state) {
        ls.set(KEY, JSON.stringify(state));
        try { channel?.postMessage('changed'); } catch { /* channel closed */ }
    }

    const now = (state) => BASE + Math.min(CAP, Math.max(0, Date.now() - state.seededAt));
    const pad = (n) => String(n).padStart(2, '0');
    const hm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
    const currentSlot = (state) => Math.floor(new Date(now(state)).getHours() / SLOT_HOURS);
    const slotWindow = (state) => { const start = currentSlot(state) * SLOT_HOURS; return [start, Math.min(24, start + SLOT_HOURS)]; };
    const forSlot = (state) => state.combos.filter((c) => c.slot === currentSlot(state) % SLOT_COUNT);
    const firstName = (name) => String(name).trim().split(/\s+/)[0];

    function periodLabel(startHour) {
        if (startHour < 6) return t('period.dawn');
        if (startHour < 12) return t('period.morning');
        if (startHour < 15) return t('period.lunch');
        if (startHour < 18) return t('period.afternoon');
        return t('period.evening');
    }

    /** Places an order and takes one unit from stock. Reads the latest state first (other tabs). */
    function placeOrder(guestId, comboId) {
        const state = load();
        const combo = state.combos.find((c) => c.id === comboId);
        if (!combo || combo.stock <= 0) return { ok: false, error: 'sold_out' };
        if (!state.guests.some((g) => g.id === guestId)) return { ok: false, error: 'guest' };
        combo.stock -= 1;
        const id = state.orders.reduce((max, o) => Math.max(max, o.id), 0) + 1;
        const order = {
            id, uuid: uuid(), code: pickupCode(id), guestId, comboId,
            status: 'queued', at: now(state), readyAt: null, deliveredAt: null,
        };
        state.orders.push(order);
        save(state);
        return { ok: true, uuid: order.uuid };
    }

    /** Moves an order one step forward (queued, ready, delivered). */
    function advance(orderId, from) {
        const state = load();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order || order.status !== from) return;
        if (from === 'queued') {
            order.status = 'ready';
            order.readyAt = now(state);
        } else if (from === 'ready') {
            order.status = 'delivered';
            order.deliveredAt = now(state);
        }
        save(state);
    }

    function unlocked(area) {
        try { return Boolean(JSON.parse(ls.get(UNLOCK_KEY) || '{}')[area]); } catch { return false; }
    }
    function setUnlocked(area, value) {
        let all = {};
        try { all = JSON.parse(ls.get(UNLOCK_KEY) || '{}') || {}; } catch { all = {}; }
        all[area] = value;
        ls.set(UNLOCK_KEY, JSON.stringify(all));
    }

    /** Runs fn when another tab changes the demo data. Skips repeats (storage event + channel). */
    function subscribe(fn) {
        let last = ls.get(KEY) + '|' + ls.get(UNLOCK_KEY);
        const check = () => {
            const current = ls.get(KEY) + '|' + ls.get(UNLOCK_KEY);
            if (current === last) return;
            last = current;
            fn();
        };
        window.addEventListener('storage', (event) => {
            if (event.key === null || event.key.startsWith('lunchbox-demo')) check();
        });
        if (channel) channel.onmessage = check;
        return () => { last = ls.get(KEY) + '|' + ls.get(UNLOCK_KEY); };
    }

    // ---- Aggregates (src/Stats.php) -----------------------------------------------------------
    function aggregates(state) {
        const orders = state.orders;
        const total = orders.length;
        const signups = state.guests.length;
        const optIns = state.guests.filter((g) => g.optIn).length;

        const counts = {};
        for (const o of orders) {
            const h = new Date(o.at).getHours();
            counts[h] = (counts[h] || 0) + 1;
        }
        const hoursSeen = Object.keys(counts).map(Number);
        const byHour = [];
        if (hoursSeen.length) {
            for (let h = Math.min(...hoursSeen); h <= Math.max(...hoursSeen); h++) byHour.push([h, counts[h] || 0]);
        }
        let peakHour = null;
        let peakOrders = 0;
        for (const [h, n] of byHour) if (n > peakOrders) { peakOrders = n; peakHour = h; }

        const perCombo = {};
        for (const o of orders) perCombo[o.comboId] = (perCombo[o.comboId] || 0) + 1;
        const ranked = state.combos
            .map((c) => ({ ...c, orders: perCombo[c.id] || 0 }))
            .sort((a, b) => b.orders - a.orders || a.id - b.id);

        const top = [];
        let dietary = 0;
        for (const c of ranked) {
            if (c.orders > 0 && top.length < 5) {
                top.push({ name: c.name, orders: c.orders, share: total ? Math.round(c.orders / total * 1000) / 10 : 0 });
            }
            if (c.tags.length) dietary += c.orders;
        }
        const stock = ranked
            .map((c) => ({ name: c.name, slot: c.slot, initial: c.initial, left: c.stock }))
            .sort((a, b) => a.slot - b.slot || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

        const status = { queued: 0, ready: 0, delivered: 0 };
        for (const o of orders) status[o.status] += 1;

        const waits = orders.filter((o) => o.readyAt !== null).map((o) => (o.readyAt - o.at) / MIN);
        const wait = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length * 10) / 10 : null;

        return {
            event: EVENT_NAME,
            orders_total: total,
            orders_by_hour: byHour,
            peak_hour: peakHour,
            peak_orders: peakOrders,
            top_combos: top,
            signups,
            marketing_opt_ins: optIns,
            opt_in_rate: signups ? Math.round(optIns / signups * 1000) / 10 : 0,
            dietary_orders: dietary,
            dietary_share: total ? Math.round(dietary / total * 1000) / 10 : 0,
            avg_minutes_ready: wait,
            orders_by_status: status,
            stock,
            stock_left_total: stock.reduce((sum, s) => sum + s.left, 0),
            sold_out: stock.filter((s) => s.left === 0).map((s) => s.name),
        };
    }

    function csvRows(a) {
        const rows = [
            ['section', 'item', 'value'],
            ['summary', 'event', a.event],
            ['summary', 'orders_total', a.orders_total],
            ['summary', 'signups', a.signups],
            ['summary', 'marketing_opt_ins', a.marketing_opt_ins],
            ['summary', 'opt_in_rate_percent', a.opt_in_rate],
            ['summary', 'peak_hour', a.peak_hour === null ? '' : `${pad(a.peak_hour)}:00`],
            ['summary', 'peak_orders', a.peak_orders],
            ['summary', 'dietary_share_percent', a.dietary_share],
            ['summary', 'avg_minutes_ready', a.avg_minutes_ready ?? ''],
            ['summary', 'stock_left_total', a.stock_left_total],
        ];
        for (const [hour, count] of a.orders_by_hour) rows.push(['orders_by_hour', `${pad(hour)}:00`, count]);
        for (const c of a.top_combos) rows.push(['top_combos', c.name, c.orders]);
        for (const s of a.stock) rows.push(['stock_left', s.name, s.left]);
        return rows;
    }

    const csvCell = (value) => {
        const text = String(value);
        return /[",\s]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    };

    // ---- Demo report (src/Ai/DemoClient.php): fixed sentences filled with the numbers --------
    const num = (value) => value === null || value === undefined ? '-' : Number(value).toFixed(1).replace('.', ',').replace(/,0$/, '');
    const joinList = (items) => items.length > 1 ? items.slice(0, -1).join(', ') + ' e ' + items[items.length - 1] : (items[0] || '');

    const say = {
        total: (a) => `Foram ${a.orders_total} pedidos no total.`,
        signups: (a) => `Foram ${a.signups} cadastros no totem.`,
        peak: (a) => a.peak_hour === null
            ? 'Ainda não há pedidos para calcular o horário de pico.'
            : `O pico foi entre ${a.peak_hour}h e ${a.peak_hour + 1}h, com ${a.peak_orders} pedidos (${num(a.peak_orders / Math.max(1, a.orders_total) * 100)}% do total).`,
        top: (a) => a.top_combos.length
            ? 'Combos mais pedidos: ' + joinList(a.top_combos.slice(0, 3).map((c) => `${c.name} (${c.orders} pedidos, ${num(c.share)}%)`)) + '.'
            : 'Ainda não há pedidos para apontar o combo mais pedido.',
        optIn: (a) => `${a.marketing_opt_ins} de ${a.signups} pessoas aceitaram receber novidades: opt-in de ${num(a.opt_in_rate)}%.`,
        dietary: (a) => `${a.dietary_orders} pedidos (${num(a.dietary_share)}%) foram de opções com marcação alimentar (vegetariano, vegano, sem glúten ou sem lactose).`,
        wait: (a) => a.avg_minutes_ready === null
            ? 'Ainda não há pedidos prontos para medir o tempo de preparo.'
            : `Do pedido até ficar pronto: ${num(a.avg_minutes_ready)} minutos em média.`,
        stock: (a) => `Sobraram ${a.stock_left_total} unidades em estoque, somando todos os horários.`
            + (a.sold_out.length ? ' Esgotou: ' + joinList(a.sold_out) + '.' : ''),
    };

    function demoReport(a) {
        if (a.orders_total === 0) return `Ainda não há pedidos registrados em ${a.event}.`;
        const lines = [
            `${a.event}: ${a.orders_total} pedidos e ${a.signups} cadastros no estande.`,
            say.peak(a), say.top(a), say.optIn(a), say.dietary(a),
        ];
        if (a.avg_minutes_ready !== null) lines.push(say.wait(a));
        lines.push(say.stock(a));
        const tips = [];
        if (a.sold_out.length) tips.push('Reforçar o estoque de ' + joinList(a.sold_out) + ', que acabou antes do fim.');
        if (a.peak_hour !== null) tips.push(`Ter mais gente no balcão perto das ${a.peak_hour}h, o horário mais cheio.`);
        if (a.opt_in_rate < 50) tips.push('Explicar melhor no totem o que a pessoa recebe ao aceitar novidades: menos da metade aceitou.');
        if (tips.length) lines.push('Para a próxima edição:\n- ' + tips.join('\n- '));
        return lines.join('\n\n');
    }

    function demoAsk(question, a) {
        const q = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const topics = [
            ['peak', ['pico', 'horario', 'hora', 'movimento', 'cheio', 'quando']],
            ['top', ['combo', 'mais pedido', 'mais vendido', 'preferido', 'campeao', 'popular', 'prato']],
            ['optIn', ['opt', 'marketing', 'novidade', 'aceit', 'consentimento', 'contato']],
            ['signups', ['cadastro', 'inscri', 'lead', 'visitante', 'pessoas']],
            ['stock', ['estoque', 'sobr', 'esgot', 'acab', 'falt']],
            ['wait', ['espera', 'demor', 'tempo', 'minuto', 'fila']],
            ['dietary', ['vegetarian', 'vegan', 'gluten', 'lactose', 'restri', 'dieta']],
            ['total', ['total', 'quantos pedidos', 'pedidos', 'volume']],
        ];
        for (const [topic, words] of topics) {
            if (words.some((word) => q.includes(word))) return say[topic](a);
        }
        return 'O modo demonstração responde sobre: horário de pico, combos mais pedidos, cadastros, '
            + 'opt-in de marketing, estoque, tempo de preparo e opções com restrição alimentar.';
    }

    // ---- Page frame: demo bar, top bar, main ---------------------------------------------------
    function frame(screen, title) {
        document.title = `${title} | LunchBox, demonstração`;
        body.dataset.screen = screen;
        const links = [
            ['kiosk', 'index.html', 'Totem', ''],
            ['tv', 'tv.html', 'TV', ''],
            ['kitchen', 'cozinha.html', 'Cozinha', PINS.kitchen],
            ['dashboard', 'painel.html', 'Painel do patrocinador', PINS.dashboard],
        ].map(([id, href, label, pin]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ''}>${label}`
            + (pin ? ` <span class="demo-pin">PIN ${pin}</span>` : '') + '</a>').join('');
        body.innerHTML = `<a class="skip" href="#main" data-skip>${te('a11y.skip')}</a>`
            + '<div class="demo-bar" role="region" aria-label="Sobre esta demonstração">'
            + '<p class="demo-note"><b>Demonstração:</b> dados fictícios, ficam só neste navegador</p>'
            + `<nav class="demo-links" aria-label="Telas da demonstração">${links}</nav>`
            + '<button type="button" class="demo-reset" data-demo-reset>Recomeçar demo</button></div>'
            + `<header class="top"><span class="brand">${icon('lunchbox')}<b>LunchBox</b></span>`
            + `<span class="event">${esc(EVENT_NAME)}</span>`
            + '<span class="top-right"><span class="clock" data-clock></span></span></header>'
            + '<main id="main" tabindex="-1"></main>';

        $('[data-skip]').addEventListener('click', (event) => {
            event.preventDefault();
            $('#main').focus();
        });
        $('[data-demo-reset]').addEventListener('click', () => {
            ls.del(UNLOCK_KEY);
            ss.del(GUEST_KEY);
            save(seed()); // overwrite in one write, so other tabs never see an empty demo
            window.location.href = 'index.html';
        });

        const clock = $('[data-clock]');
        const tick = () => { clock.textContent = hm(now(load())); };
        tick();
        setInterval(tick, 10000);
        return $('#main');
    }

    // ---- Rolling digits ---------------------------------------------------------------------
    function roll(el, to, from = '') {
        to = String(to);
        if (still || !el.animate) {
            el.textContent = to;
            return;
        }
        const wheel = document.createElement('span');
        wheel.className = 'roll';
        wheel.setAttribute('aria-hidden', 'true');
        const strips = [...to].map((digit, i) => {
            const box = document.createElement('span');
            const strip = document.createElement('span');
            box.className = 'roll-d';
            const start = Number(from[from.length - to.length + i] ?? (Number(digit) + 5) % 10);
            const steps = ((Number(digit) - start + 10) % 10 || (from ? 0 : 10)) + 1;
            for (let n = 0; n < steps; n++) {
                const cell = document.createElement('i');
                cell.textContent = (start + n) % 10;
                strip.append(cell);
            }
            box.append(strip);
            wheel.append(box);
            return [strip, steps];
        });
        el.textContent = '';
        el.setAttribute('aria-label', to);
        el.append(wheel);
        const runs = strips.map(([strip, steps], i) => strip.animate(
            [{ transform: 'translateY(0)' }, { transform: `translateY(-${steps - 1}em)` }],
            { duration: 620 + i * 140, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'forwards' },
        ).finished);
        Promise.all(runs).then(() => {
            if (wheel.isConnected) {
                el.textContent = to;
                el.removeAttribute('aria-label');
            }
        }, () => {});
    }

    // ---- Kiosk (index.html): attract, registration, menu, confirmation ---------------------
    function kiosk() {
        const main = frame('kiosk', t('attract.title'));
        let leave = [];
        const show = (view, ...args) => {
            leave.forEach((fn) => fn());
            leave = [];
            main.scrollTop = 0;
            window.scrollTo(0, 0);
            view(...args);
        };
        const onLeave = (fn) => leave.push(fn);
        const goHome = () => {
            if (location.hash) history.pushState(null, '', location.pathname + location.search);
            show(attract);
        };
        const later = (fn, ms) => { const id = setTimeout(fn, ms); onLeave(() => clearTimeout(id)); };
        const every = (fn, ms) => { const id = setInterval(fn, ms); onLeave(() => clearInterval(id)); };
        const listen = (target, type, fn, options) => {
            target.addEventListener(type, fn, options);
            onLeave(() => target.removeEventListener(type, fn, options));
        };

        const route = () => {
            const hash = decodeURIComponent(location.hash.slice(1));
            if (hash === 'cadastro') return show(register, {}, {});
            if (hash === 'cardapio') return show(menu);
            if (hash.startsWith('senha=')) return show(done, hash.slice(6));
            return show(attract);
        };
        window.addEventListener('hashchange', route);
        route();

        function idleDialog() {
            return '<div class="overlay" data-idle-dialog hidden role="alertdialog" aria-modal="true" aria-labelledby="idle-title">'
                + `<div class="overlay-box">${icon('clock')}<h2 id="idle-title">${te('idle.title')}</h2>`
                + `<p>${te('idle.text')} <b data-idle-count>10</b> s.</p>`
                + `<button type="button" class="btn btn-big" data-idle-stay>${te('idle.stay')}</button></div></div>`;
        }

        // "Are you still there?" after IDLE_SECONDS without a touch, then back to the start.
        function watchIdle() {
            const dialog = $('[data-idle-dialog]', main);
            const stay = $('[data-idle-stay]', dialog);
            let idleTimer = 0;
            let countdown = 0;
            const arm = () => {
                clearTimeout(idleTimer);
                idleTimer = setTimeout(ask, IDLE_SECONDS * 1000);
            };
            const ask = () => {
                let left = 10;
                const count = $('[data-idle-count]', dialog);
                count.textContent = left;
                dialog.hidden = false;
                stay.focus();
                countdown = setInterval(() => {
                    left -= 1;
                    count.textContent = left;
                    if (left <= 0) goHome();
                }, 1000);
            };
            stay.addEventListener('click', () => {
                clearInterval(countdown);
                dialog.hidden = true;
                arm();
            });
            const activity = () => { if (dialog.hidden) arm(); };
            ['pointerdown', 'keydown', 'input'].forEach((type) => listen(document, type, activity, { passive: true }));
            onLeave(() => { clearTimeout(idleTimer); clearInterval(countdown); });
            arm();
        }

        function attract() {
            ss.del(GUEST_KEY); // arriving here always starts a clean visit
            document.title = `${t('attract.title')} | LunchBox, demonstração`;
            const state = load();
            const [from, to] = slotWindow(state);
            const available = forSlot(state).filter((c) => c.stock > 0).length;
            main.innerHTML = '<a class="attract" href="#cadastro" draggable="false" data-attract>'
                + '<canvas class="attract-bg" data-attract-bg aria-hidden="true"></canvas>'
                + '<div class="attract-copy">'
                + `<p class="attract-now">${icon('clock')}${te('attract.now', { period: periodLabel(from), from, to })}`
                + ` <span>${te(available === 1 ? 'attract.combos_one' : 'attract.combos_many', { n: available })}</span></p>`
                + `<h1>${te('attract.headline')}</h1><p class="lead">${te('attract.sub')}</p>`
                + `<span class="btn btn-big attract-cta">${icon('touch')}${te('attract.cta')}</span></div>`
                + '<div class="attract-side"><div class="attract-art" aria-hidden="true"><div class="stub">'
                + `<span class="stub-label">${te('done.code_label')}</span><span class="stub-code" data-roll-loop>247</span>`
                + '<span class="stub-foot">LunchBox</span></div></div>'
                + `<ol class="steps"><li><b>1</b><span>${te('attract.step1')}</span></li>`
                + `<li><b>2</b><span>${te('attract.step2')}</span></li>`
                + `<li><b>3</b><span>${te('attract.step3')}</span></li></ol></div></a>`;
            attractBackground();
        }

        // Dot grid that swells under the finger and ripples on a tap. A tap still starts the order
        // at once: only a drag across the screen is kept for the background.
        function attractBackground() {
            const stage = $('[data-attract]', main);
            const canvas = $('[data-attract-bg]', stage);
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const fx = getComputedStyle(body).getPropertyValue('--fx').trim() || '196, 236, 224';
            const pointer = { x: 0, y: 0, on: false };
            let pings = [];
            let width = 0;
            let height = 0;
            let frameId = 0;

            const resize = () => {
                const box = canvas.getBoundingClientRect();
                const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
                width = box.width;
                height = box.height;
                canvas.width = Math.max(1, Math.round(width * ratio));
                canvas.height = Math.max(1, Math.round(height * ratio));
                ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            };
            const draw = (ms) => {
                const t = ms / 1000;
                pings = pings.filter((ping) => t - ping.at < 1.6);
                ctx.clearRect(0, 0, width, height);
                const gap = 34;
                for (let y = gap / 2; y < height; y += gap) {
                    for (let x = gap / 2; x < width; x += gap) {
                        let s = 0.16 + 0.14 * Math.sin(t * 0.9 - (x + y) * 0.011);
                        if (pointer.on) s += Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 170);
                        for (const ping of pings) {
                            const age = t - ping.at;
                            const edge = Math.abs(Math.hypot(x - ping.x, y - ping.y) - age * 430);
                            s += Math.max(0, 1 - edge / 46) * Math.max(0, 1 - age / 1.5);
                        }
                        s = Math.min(1, s);
                        ctx.fillStyle = `rgba(${fx}, ${0.16 + s * 0.74})`;
                        ctx.beginPath();
                        ctx.arc(x, y, 1.5 + s * 4, 0, 6.2832);
                        ctx.fill();
                    }
                }
            };
            const loop = (ms) => {
                draw(ms);
                frameId = document.hidden ? 0 : requestAnimationFrame(loop);
            };
            const place = (event) => {
                const box = canvas.getBoundingClientRect();
                pointer.x = event.clientX - box.left;
                pointer.y = event.clientY - box.top;
                pointer.on = true;
            };

            resize();
            if (still) {
                draw(1000);
            } else {
                let downAt = null;
                let dragged = false;
                frameId = requestAnimationFrame(loop);
                onLeave(() => cancelAnimationFrame(frameId));
                listen(window, 'resize', resize);
                listen(document, 'visibilitychange', () => {
                    if (!document.hidden && !frameId) frameId = requestAnimationFrame(loop);
                });
                stage.addEventListener('pointerdown', (event) => {
                    place(event);
                    downAt = [event.clientX, event.clientY];
                    dragged = false;
                    pings.push({ x: pointer.x, y: pointer.y, at: performance.now() / 1000 });
                });
                stage.addEventListener('pointermove', (event) => {
                    place(event);
                    if (downAt && Math.hypot(event.clientX - downAt[0], event.clientY - downAt[1]) > 14) dragged = true;
                });
                ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => stage.addEventListener(type, (event) => {
                    downAt = null;
                    if (event.pointerType !== 'mouse' || type === 'pointerleave') pointer.on = false;
                }));
                stage.addEventListener('click', (event) => { if (dragged) event.preventDefault(); });
                stage.addEventListener('dragstart', (event) => event.preventDefault());

                // the sample code on the ticket moves on, like a queue being served
                const sample = $('[data-roll-loop]', stage);
                let code = 247;
                every(() => {
                    if (document.hidden) return;
                    const next = code >= 999 ? 100 : code + 1;
                    roll(sample, next, String(code));
                    code = next;
                }, 4200);
            }
        }

        function register(old, errors) {
            document.title = `${t('reg.title')} | LunchBox, demonstração`;
            const has = Object.keys(errors).length > 0;
            const invalid = (field) => errors[field] ? ` aria-invalid="true" aria-describedby="err-${field}"` : '';
            const fieldError = (field) => errors[field]
                ? `<p class="field-error" id="err-${field}">${icon('alert')}${esc(errors[field])}</p>` : '';
            main.innerHTML = '<div class="split"><section class="split-intro">'
                + `<p class="step-of">${te('step.of', { n: 1 })}</p><h1>${te('reg.headline')}</h1><p class="lead">${te('reg.sub')}</p>`
                + `<div class="privacy-note"><h2>${icon('lock')}${te('reg.privacy_title')}</h2><p>${te('reg.privacy_text')}</p></div>`
                + `<a class="btn btn-ghost" href="#" data-home>${icon('back')}${te('nav.cancel')}</a></section>`
                + '<form class="form" novalidate data-register>'
                + (has ? `<p class="notice notice-error" role="alert">${icon('alert')}${te('reg.error_summary')}</p>` : '')
                + `<div class="field"><label for="name">${te('reg.name')}</label>`
                + `<input id="name" name="name" value="${esc(old.name)}" maxlength="80" required autocomplete="off" autocapitalize="words"${invalid('name')}>`
                + fieldError('name') + '</div>'
                + `<div class="field"><label for="email">${te('reg.email')}</label>`
                + `<input id="email" name="email" type="email" inputmode="email" value="${esc(old.email)}" maxlength="120" required autocomplete="off" autocapitalize="none"${invalid('email')}>`
                + fieldError('email') + '</div>'
                + `<div class="field"><label for="professional_id">${te('reg.professional_id')} <span class="optional">${te('reg.optional')}</span></label>`
                + `<input id="professional_id" name="professional_id" value="${esc(old.pid)}" maxlength="20" autocomplete="off"${invalid('professional_id')}>`
                + fieldError('professional_id') + '</div>'
                + `<label class="check"><input type="checkbox" name="privacy" value="1" required${old.privacy ? ' checked' : ''}${invalid('privacy')}>`
                + `<span class="check-box">${icon('check')}</span>`
                + `<span>${te('reg.consent_privacy')} <b class="required">${te('reg.required')}</b></span></label>`
                + fieldError('privacy')
                + `<label class="check"><input type="checkbox" name="marketing" value="1"${old.marketing ? ' checked' : ''}>`
                + `<span class="check-box">${icon('check')}</span>`
                + `<span>${te('reg.consent_marketing')} <span class="optional">${te('reg.optional')}</span></span></label>`
                + `<button class="btn btn-big">${te('reg.submit')}${icon('arrow')}</button></form></div>`
                + idleDialog();

            $('[data-home]', main).addEventListener('click', (event) => { event.preventDefault(); goHome(); });
            const form = $('[data-register]', main);
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                const data = {
                    name: $('#name', form).value.trim(),
                    email: $('#email', form).value.trim(),
                    pid: $('#professional_id', form).value.trim(),
                    privacy: form.elements.namedItem('privacy').checked,
                    marketing: form.elements.namedItem('marketing').checked,
                };
                const found = {};
                if (data.name === '' || data.name.length > 80) found.name = t('reg.error_name');
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 120) found.email = t('reg.error_email');
                if (data.pid.length > 20) found.professional_id = t('reg.error_professional_id');
                if (!data.privacy) found.privacy = t('reg.error_privacy');
                if (Object.keys(found).length) {
                    show(register, data, found);
                    const first = $('[aria-invalid="true"]', main);
                    if (first) first.focus();
                    return;
                }
                const state = load();
                const id = state.guests.reduce((max, g) => Math.max(max, g.id), 0) + 1;
                state.guests.push({ id, name: data.name, email: data.email, pid: data.pid || null, optIn: data.marketing, at: now(state) });
                save(state);
                ss.set(GUEST_KEY, String(id));
                location.hash = 'cardapio';
            });
            watchIdle();
        }

        function menu() {
            document.title = `${t('menu.title')} | LunchBox, demonstração`;
            const state = load();
            const guest = state.guests.find((g) => String(g.id) === ss.get(GUEST_KEY));
            if (!guest) {
                goHome();
                return;
            }
            const combos = forSlot(state);
            const [from, to] = slotWindow(state);
            const anyLeft = combos.some((c) => c.stock > 0);
            const usedTags = TAGS.filter((tag) => combos.some((c) => c.tags.includes(tag)));

            let html = '<div class="menu" data-menu><div class="menu-head"><div>'
                + `<p class="step-of">${te('step.of', { n: 2 })}</p><h1>${te('menu.headline', { name: firstName(guest.name) })}</h1></div>`
                + `<p class="slot-chip">${icon('clock')}${te('menu.slot', { period: periodLabel(from), from, to })}</p></div>`;
            if (!anyLeft) {
                html += `<div class="state">${icon('box')}<h2>${te('menu.empty_title')}</h2><p>${te('menu.empty_text', { to })}</p>`
                    + `<a class="btn btn-big" href="#" data-home>${icon('back')}${te('nav.home')}</a></div>`;
            } else {
                if (usedTags.length) {
                    html += `<div class="filters" role="group" aria-label="${te('menu.filter_label')}"><span class="filters-label">${te('menu.filter_label')}</span>`
                        + `<button type="button" class="chip" data-filter="" aria-pressed="true"><span class="chip-check">${icon('check')}</span>${te('menu.filter_all')}</button>`
                        + usedTags.map((tag) => `<button type="button" class="chip" data-filter="${tag}" aria-pressed="false"><span class="chip-check">${icon('check')}</span>${icon(tag)}${te('tag.' + tag)}</button>`).join('')
                        + '</div>';
                }
                html += `<p class="notice notice-error" data-menu-error hidden role="alert">${icon('alert')}<span></span></p><div class="grid">`;
                for (const combo of combos) {
                    const soldOut = combo.stock === 0;
                    const low = !soldOut && combo.stock <= LOW_STOCK;
                    const stockText = soldOut
                        ? icon('x') + te('menu.sold_out')
                        : low
                            ? icon('alert') + te(combo.stock === 1 ? 'menu.last_one' : 'menu.last_few', { n: combo.stock })
                            : icon('box') + te('menu.left', { n: combo.stock });
                    html += `<button type="button" class="combo${soldOut ? ' is-sold-out' : ''}" data-combo="${combo.id}" data-name="${esc(combo.name)}" data-tags="${combo.tags.join(' ')}" aria-pressed="false"${soldOut ? ' disabled' : ''}>`
                        + `<span class="combo-picked">${icon('check')}${te('menu.picked')}</span>`
                        + `<strong>${esc(combo.name)}</strong><span class="combo-desc">${esc(combo.desc)}</span>`
                        + `<span class="tags">${combo.tags.map((tag) => `<span class="tag">${icon(tag)}${te('tag.' + tag)}</span>`).join('')}</span>`
                        + `<span class="combo-stock${low ? ' is-low' : ''}" data-stock>${stockText}</span>`
                        + '<svg class="meter" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="meter-track" width="100" height="6"/>'
                        + `<rect class="meter-fill" width="${combo.initial ? Math.round(combo.stock / combo.initial * 100) : 0}" height="6"/></svg></button>`;
                }
                html += `</div><p class="state state-inline" data-filter-empty hidden>${te('menu.filter_empty')}</p>`
                    + `<div class="confirm-bar"><a class="btn btn-ghost" href="#" data-home>${icon('back')}${te('nav.cancel')}</a>`
                    + `<p data-pick-hint>${te('menu.pick_hint')}</p>`
                    + `<button type="button" class="btn btn-big" data-confirm disabled>${te('menu.confirm')}${icon('arrow')}</button></div>`;
            }
            main.innerHTML = html + '</div>' + idleDialog();
            $$('[data-home]', main).forEach((link) => link.addEventListener('click', (event) => { event.preventDefault(); goHome(); }));
            watchIdle();
            if (!anyLeft) return;

            const box = $('[data-menu]', main);
            const confirm = $('[data-confirm]', box);
            const buttons = $$('[data-combo]', box);
            const hint = $('[data-pick-hint]', box);
            const error = $('[data-menu-error]', box);
            let picked = null;

            const pick = (button) => {
                picked = button;
                buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
                confirm.disabled = !button;
                if (button) {
                    hint.textContent = button.dataset.name;
                    hint.classList.remove('is-picked');
                    void hint.offsetWidth; // restart the small entrance of the name
                    hint.classList.add('is-picked');
                } else {
                    hint.textContent = t('menu.pick_hint');
                    hint.classList.remove('is-picked');
                }
            };
            buttons.forEach((button) => button.addEventListener('click', () => pick(button)));

            $$('[data-filter]', box).forEach((chip) => chip.addEventListener('click', () => {
                const tag = chip.dataset.filter;
                $$('[data-filter]', box).forEach((other) => other.setAttribute('aria-pressed', String(other === chip)));
                let shown = 0;
                buttons.forEach((b) => {
                    const match = !tag || b.dataset.tags.split(' ').includes(tag);
                    b.hidden = !match;
                    shown += match ? 1 : 0;
                    if (!match && b === picked) pick(null);
                });
                $('[data-filter-empty]', box).hidden = shown > 0;
            }));

            confirm.addEventListener('click', () => {
                if (!picked) return;
                confirm.disabled = true;
                error.hidden = true;
                const result = placeOrder(guest.id, Number(picked.dataset.combo));
                if (result.ok) {
                    location.hash = 'senha=' + result.uuid;
                    return;
                }
                if (result.error === 'sold_out') {
                    const stock = $('[data-stock]', picked);
                    picked.disabled = true;
                    picked.classList.add('is-sold-out');
                    stock.classList.remove('is-low');
                    stock.innerHTML = icon('x') + te('menu.sold_out');
                    error.lastElementChild.textContent = t('menu.just_ended', { name: picked.dataset.name });
                    error.hidden = false;
                    pick(null);
                } else {
                    goHome(); // registration no longer valid (demo restarted in another tab)
                }
            });
        }

        function done(orderUuid) {
            document.title = `${t('done.title')} | LunchBox, demonstração`;
            const state = load();
            const order = state.orders.find((o) => o.uuid === orderUuid);
            if (!order) {
                goHome();
                return;
            }
            const guest = state.guests.find((g) => g.id === order.guestId);
            const combo = state.combos.find((c) => c.id === order.comboId);
            main.innerHTML = '<div class="done"><div class="done-copy">'
                + `<span class="done-seal" aria-hidden="true">${icon('check')}</span>`
                + `<p class="step-of">${te('step.of', { n: 3 })}</p>`
                + `<h1>${te('done.headline', { name: firstName(guest ? guest.name : '') })}</h1>`
                + `<p class="lead">${te('done.text')}</p>`
                + `<ul class="done-how"><li>${icon('pot')}<span>${te('done.how_preparing')}</span></li>`
                + `<li>${icon('bell')}<span>${te('done.how_ready')}</span></li></ul>`
                + `<a class="btn btn-big" href="#" data-home>${te('nav.finish')}${icon('arrow')}</a>`
                + `<p class="return-note">${te('done.return')} <b data-return-count>${RETURN_SECONDS}</b> s</p>`
                + `<p class="demo-hint">${icon('screen')}<span>Na demonstração: abra a <a href="tv.html" target="_blank" rel="noopener">TV</a>`
                + ` e a <a href="cozinha.html" target="_blank" rel="noopener">Cozinha</a> (PIN ${PINS.kitchen}) em outras abas.`
                + ` Marque a senha ${esc(order.code)} como pronta e veja ela mudar de coluna na TV.</span></p></div>`
                + '<div class="done-print"><div class="stub stub-big">'
                + `<span class="stub-label">${te('done.code_label')}</span>`
                + `<span class="stub-code" data-roll>${esc(order.code)}</span>`
                + `<span class="stub-foot">${esc(combo ? combo.name : '')}</span></div></div></div>`;
            $('[data-home]', main).addEventListener('click', (event) => { event.preventDefault(); goHome(); });
            const code = $('[data-roll]', main);
            later(() => roll(code, order.code), 450);

            const count = $('[data-return-count]', main);
            let left = RETURN_SECONDS;
            every(() => {
                left -= 1;
                count.textContent = Math.max(0, left);
                if (left <= 0) goHome();
            }, 1000);
        }
    }

    // ---- Call screen (tv.html) ---------------------------------------------------------------
    function tv() {
        const main = frame('tv', t('tv.title'));
        main.innerHTML = `<div class="board" data-board></div><p class="board-foot">${icon('touch')}${te('tv.foot')}</p>`;
        const board = $('[data-board]', main);
        let previous = null;

        const draw = () => {
            const state = load();
            const queued = state.orders.filter((o) => o.status === 'queued').sort((a, b) => a.id - b.id).map((o) => o.code);
            // Most recently called first, so a new code appears at the top left.
            const ready = state.orders.filter((o) => o.status === 'ready')
                .sort((a, b) => b.readyAt - a.readyAt || b.id - a.id).slice(0, 12).map((o) => o.code);
            const html = '<section class="board-col board-preparing" aria-labelledby="b-prep">'
                + `<h2 id="b-prep">${icon('pot')}${te('tv.preparing')} <span class="count">${queued.length}</span></h2>`
                + (queued.length ? '' : `<p class="board-empty">${te('tv.preparing_empty')}</p>`)
                + `<ul>${queued.slice(0, 20).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`
                + (queued.length > 20 ? `<p class="board-more">${te('tv.more', { n: queued.length - 20 })}</p>` : '')
                + '</section><section class="board-col board-ready" aria-labelledby="b-ready" aria-live="polite">'
                + `<h2 id="b-ready">${icon('bell')}${te('tv.ready')} <span class="count">${ready.length}</span></h2>`
                + (ready.length ? '' : `<p class="board-empty">${te('tv.ready_empty')}</p>`)
                + `<ul>${ready.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></section>`;
            if (html === previous) return;

            // Codes that were not on the board a moment ago arrive with rolling digits.
            const seen = { ready: new Set(), preparing: new Set() };
            const counts = {};
            for (const lane of ['ready', 'preparing']) {
                $$(`.board-${lane} li`, board).forEach((item) => seen[lane].add(item.textContent));
                counts[lane] = $(`.board-${lane} .count`, board)?.textContent;
            }
            board.innerHTML = html;
            if (previous !== null) {
                for (const lane of ['ready', 'preparing']) {
                    $$(`.board-${lane} li`, board).forEach((item) => {
                        if (seen[lane].has(item.textContent)) return;
                        item.classList.add('is-new');
                        if (lane === 'ready') roll(item, item.textContent);
                    });
                    const count = $(`.board-${lane} .count`, board);
                    if (count && counts[lane] !== count.textContent) roll(count, count.textContent, counts[lane] || '');
                }
            }
            previous = html;
        };
        draw();
        subscribe(draw);
        setInterval(draw, 5000);
    }

    // ---- PIN gate for the staff screens ----------------------------------------------------------
    function pinForm(main, area, title, onOpen, failed = false) {
        main.innerHTML = '<form class="pin" data-pin>'
            + `<span class="pin-icon">${icon('lock')}</span><h1>${esc(title)}</h1>`
            + `<label for="pin">${te('pin.label')}</label>`
            + '<input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="off" required>'
            + (failed ? `<p class="notice notice-error" role="alert">${icon('alert')}${te('pin.wrong')}</p>` : '')
            + `<p class="pin-hint">Demonstração: o PIN é <b>${PINS[area]}</b>.</p>`
            + `<button class="btn">${te('pin.open')}${icon('arrow')}</button></form>`;
        const form = $('[data-pin]', main);
        const input = $('#pin', form);
        input.focus({ preventScroll: true });
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            if (input.value.trim() === PINS[area]) {
                setUnlocked(area, true);
                onOpen();
            } else {
                pinForm(main, area, title, onOpen, true);
            }
        });
    }

    function lockButton() {
        return `<button type="button" class="btn btn-ghost" data-lock>${icon('lock')}${te('nav.lock')}</button>`;
    }

    // ---- Buffet (cozinha.html) -------------------------------------------------------------------
    function kitchen() {
        const main = frame('staff', t('kitchen.title'));
        let mode = '';
        let seen = null;

        const draw = () => {
            if (!unlocked('kitchen')) {
                if (mode !== 'pin') {
                    mode = 'pin';
                    seen = null;
                    pinForm(main, 'kitchen', t('kitchen.title'), draw);
                }
                return;
            }
            mode = 'open';
            const state = load();
            const lanes = { queued: [], ready: [] };
            for (const o of state.orders) if (lanes[o.status]) lanes[o.status].push(o);
            lanes.queued.sort((a, b) => a.id - b.id);
            lanes.ready.sort((a, b) => a.id - b.id);
            const delivered = state.orders.filter((o) => o.status === 'delivered').length;
            const [from, to] = slotWindow(state);
            const current = now(state);
            const guests = new Map(state.guests.map((g) => [g.id, g]));
            const combos = new Map(state.combos.map((c) => [c.id, c]));

            const card = (o) => {
                const isQueued = o.status === 'queued';
                const combo = combos.get(o.comboId);
                const minutes = Math.max(0, Math.floor((current - o.at) / MIN));
                const fresh = seen && !seen.has(o.id) ? ' is-new' : '';
                return `<li class="order${fresh}" data-order="${o.id}"><span class="order-code">${esc(o.code)}</span>`
                    + `<div class="order-info"><strong>${esc(guests.get(o.guestId)?.name || '')}</strong><span>${esc(combo?.name || '')}</span>`
                    + `<span class="order-meta">${icon('clock')}${te('kitchen.since', { time: hm(o.at), min: minutes })}`
                    + (combo?.tags || []).map((tag) => ` <span class="tag">${icon(tag)}${te('tag.' + tag)}</span>`).join('')
                    + '</span></div><div class="order-actions">'
                    + `<form><button type="button" class="btn" data-advance="${o.id}" data-from="${o.status}">${icon(isQueued ? 'bell' : 'check')}${te(isQueued ? 'kitchen.mark_ready' : 'kitchen.mark_delivered')}</button></form>`
                    + `<button type="button" class="btn btn-ghost" data-ticket="${o.id}">${icon('printer')}${te('kitchen.print')}</button>`
                    + '</div></li>';
            };

            const stock = forSlot(state).map((c) => {
                const st = c.stock === 0 ? 'out' : c.stock <= LOW_STOCK ? 'low' : 'ok';
                return `<li class="stock-item is-${st}"><span class="stock-name">${esc(c.name)}</span>`
                    + `<span class="stock-num">${c.stock}<small> / ${c.initial}</small></span>`
                    + '<svg class="meter" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="meter-track" width="100" height="6"/>'
                    + `<rect class="meter-fill" width="${c.initial ? Math.round(c.stock / c.initial * 100) : 0}" height="6"/></svg>`
                    + (st === 'out' ? `<span class="stock-flag">${icon('x')}${te('menu.sold_out')}</span>` : '')
                    + (st === 'low' ? `<span class="stock-flag">${icon('alert')}${te('kitchen.low_stock')}</span>` : '')
                    + '</li>';
            }).join('');

            const y = window.scrollY;
            main.innerHTML = `<div class="staff-head"><h1>${te('kitchen.title')}</h1>`
                + `<p class="staff-sub">${te('kitchen.summary', { queued: lanes.queued.length, ready: lanes.ready.length, delivered })}</p>`
                + `<nav class="staff-nav"><a class="btn btn-ghost" href="tv.html" target="_blank" rel="noopener">${icon('screen')}${te('kitchen.open_tv')}</a>${lockButton()}</nav></div>`
                + '<div class="kitchen"><section class="lane lane-queued" aria-labelledby="l-queued">'
                + `<h2 id="l-queued">${icon('pot')}${te('kitchen.queued')} <span class="count">${lanes.queued.length}</span></h2>`
                + (lanes.queued.length ? '' : `<p class="lane-empty">${te('kitchen.queued_empty')}</p>`)
                + `<ul>${lanes.queued.map(card).join('')}</ul></section>`
                + '<section class="lane lane-ready" aria-labelledby="l-ready">'
                + `<h2 id="l-ready">${icon('bell')}${te('kitchen.ready')} <span class="count">${lanes.ready.length}</span></h2>`
                + (lanes.ready.length ? '' : `<p class="lane-empty">${te('kitchen.ready_empty')}</p>`)
                + `<ul>${lanes.ready.map(card).join('')}</ul></section>`
                + `<aside class="stock" aria-labelledby="l-stock"><h2 id="l-stock">${icon('box')}${te('kitchen.stock', { from, to })}</h2>`
                + `<ul>${stock}</ul></aside></div>`;
            window.scrollTo(0, y);
            seen = new Set([...lanes.queued, ...lanes.ready].map((o) => o.id));
        };

        main.addEventListener('click', (event) => {
            const step = event.target.closest('[data-advance]');
            if (step) {
                advance(Number(step.dataset.advance), step.dataset.from);
                draw();
                return;
            }
            const ticket = event.target.closest('[data-ticket]');
            if (ticket) {
                showTicket(Number(ticket.dataset.ticket));
                return;
            }
            if (event.target.closest('[data-lock]')) {
                setUnlocked('kitchen', false);
                draw();
            }
        });

        draw();
        subscribe(draw);
        setInterval(() => { if (!document.querySelector('.ticket-modal')) draw(); }, 30000);
    }

    // 72 mm ticket for thermal printers, shown as a preview with a print button.
    function showTicket(orderId) {
        const state = load();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;
        const guest = state.guests.find((g) => g.id === order.guestId);
        const combo = state.combos.find((c) => c.id === order.comboId);
        const opener = document.activeElement;
        const modal = document.createElement('div');
        modal.className = 'overlay ticket-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'ticket-title');
        modal.innerHTML = `<div class="overlay-box"><h2 id="ticket-title">${te('ticket.title', { code: order.code })}</h2>`
            + '<div class="ticket">'
            + `<p class="ticket-event">${esc(EVENT_NAME)}</p><p class="ticket-label">${te('done.code_label')}</p>`
            + `<p class="ticket-code">${esc(order.code)}</p><p class="ticket-name">${esc(guest?.name || '')}</p>`
            + `<p class="ticket-combo">${esc(combo?.name || '')}</p><p class="ticket-desc">${esc(combo?.desc || '')}</p>`
            + (combo?.tags.length ? `<p class="ticket-tags">${combo.tags.map((tag) => te('tag.' + tag)).join(' / ')}</p>` : '')
            + `<p class="ticket-foot">${te('ticket.foot', { time: hm(order.at) })}</p></div>`
            + `<div class="ticket-actions"><button type="button" class="btn" data-print>${icon('printer')}${te('ticket.print')}</button>`
            + `<button type="button" class="btn btn-ghost" data-close>${te('ticket.close')}</button></div></div>`;
        const close = () => {
            modal.remove();
            document.removeEventListener('keydown', onKey);
            if (opener && opener.isConnected) opener.focus();
        };
        const onKey = (event) => { if (event.key === 'Escape') close(); };
        modal.addEventListener('click', (event) => {
            if (event.target === modal || event.target.closest('[data-close]')) close();
            else if (event.target.closest('[data-print]')) window.print();
        });
        document.addEventListener('keydown', onKey);
        body.append(modal);
        $('[data-print]', modal).focus();
    }

    // ---- Sponsor dashboard (painel.html) -------------------------------------------------------
    function dashboard() {
        const main = frame('staff', t('dashboard.title'));
        let mode = '';
        let report = null;
        let asked = null;

        const draw = () => {
            if (!unlocked('dashboard')) {
                if (mode !== 'pin') {
                    mode = 'pin';
                    pinForm(main, 'dashboard', t('dashboard.title'), draw);
                }
                return;
            }
            mode = 'open';
            const a = aggregates(load());
            const hours = a.orders_by_hour;
            const max = Math.max(1, a.peak_orders);
            const barW = 56;
            const gap = 20;
            const chartH = 200;
            const chartW = Math.max(1, hours.length) * (barW + gap) + gap;

            let chart = `<p class="lane-empty">${te('dashboard.no_orders')}</p>`;
            if (hours.length) {
                chart = `<svg class="chart" viewBox="0 0 ${chartW} ${chartH + 64}" role="img" aria-label="${te('dashboard.chart_label', { hour: a.peak_hour, n: a.peak_orders })}">`
                    + `<line class="chart-axis" x1="0" y1="${chartH + 24}" x2="${chartW}" y2="${chartH + 24}"/>`;
                hours.forEach(([hour, count], i) => {
                    const h = Math.round(count / max * (chartH - 20));
                    const x = gap + i * (barW + gap);
                    const y = chartH + 24 - h;
                    const peak = hour === a.peak_hour;
                    chart += `<rect class="chart-bar${peak ? ' is-peak' : ''}" x="${x}" y="${y}" width="${barW}" height="${Math.max(1, h)}" rx="3" style="animation-delay:${i * 50}ms"/>`
                        + `<text class="chart-value" x="${x + barW / 2}" y="${y - 8}" text-anchor="middle" style="animation-delay:${350 + i * 50}ms">${count}</text>`
                        + `<text class="chart-label${peak ? ' is-peak' : ''}" x="${x + barW / 2}" y="${chartH + 48}" text-anchor="middle">${hour}h${peak ? ' ' + te('dashboard.peak_mark') : ''}</text>`;
                });
                chart += '</svg>';
            }

            const top = a.top_combos.map((c) => `<li><span class="rank-name">${esc(c.name)}</span>`
                + `<span class="rank-num">${c.orders} <small>(${num(c.share)}%)</small></span>`
                + '<svg class="meter" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="meter-track" width="100" height="6"/>'
                + `<rect class="meter-fill" width="${Math.round(c.orders / a.top_combos[0].orders * 100)}" height="6"/></svg></li>`).join('');

            const source = `<p class="source source-demo">${icon('alert')}${te('ai.source_demo')}</p>`;
            const text = (value) => esc(value).replace(/\n/g, '<br>');

            const stockRows = a.stock.map((s) => {
                const start = s.slot * SLOT_HOURS;
                return `<tr><td>${esc(s.name)}</td><td>${start}h a ${Math.min(24, start + SLOT_HOURS)}h</td>`
                    + `<td class="n">${s.left}${s.left === 0 ? ` <span class="stock-flag">${icon('x')}${te('menu.sold_out')}</span>` : ''}</td>`
                    + `<td class="n">${s.initial}</td></tr>`;
            }).join('');

            const y = window.scrollY;
            main.innerHTML = `<div class="staff-head"><h1>${te('dashboard.title')}</h1><p class="staff-sub">${te('dashboard.sub')}</p>`
                + `<nav class="staff-nav"><button type="button" class="btn btn-ghost" data-export>${icon('download')}${te('dashboard.export')}</button>${lockButton()}</nav></div>`
                + '<dl class="tiles">'
                + `<div><dt>${te('dashboard.orders')}</dt><dd>${a.orders_total}</dd></div>`
                + `<div><dt>${te('dashboard.signups')}</dt><dd>${a.signups}</dd></div>`
                + `<div><dt>${te('dashboard.opt_in')}</dt><dd>${num(a.opt_in_rate)}<small>%</small></dd>`
                + `<dd class="tile-note">${te('dashboard.opt_in_note', { n: a.marketing_opt_ins, total: a.signups })}</dd></div>`
                + `<div><dt>${te('dashboard.peak')}</dt><dd>${a.peak_hour === null ? '-' : a.peak_hour + '<small>h</small>'}</dd>`
                + `<dd class="tile-note">${te('dashboard.peak_note', { n: a.peak_orders })}</dd></div>`
                + `<div><dt>${te('dashboard.wait')}</dt><dd>${num(a.avg_minutes_ready)}<small> min</small></dd></div>`
                + `<div><dt>${te('dashboard.stock_left')}</dt><dd>${a.stock_left_total}</dd>`
                + `<dd class="tile-note">${te(a.sold_out.length === 1 ? 'dashboard.sold_out_one' : 'dashboard.sold_out_note', { n: a.sold_out.length })}</dd></div>`
                + '</dl><div class="dash">'
                + `<section class="panel panel-chart" aria-labelledby="p-chart"><h2 id="p-chart">${icon('trend')}${te('dashboard.by_hour')}</h2>${chart}</section>`
                + `<section class="panel" aria-labelledby="p-top"><h2 id="p-top">${icon('lunchbox')}${te('dashboard.top')}</h2>`
                + (a.top_combos.length ? '' : `<p class="lane-empty">${te('dashboard.no_orders')}</p>`)
                + `<ol class="rank">${top}</ol></section>`
                + `<section class="panel panel-ai" id="ai" aria-labelledby="p-ai"><h2 id="p-ai">${icon('doc')}${te('ai.title')}</h2>`
                + `<p class="panel-sub">${te('ai.privacy')}</p><p class="source-note">${te('ai.demo_hint')}</p>`
                + '<div class="ai-cols"><div>'
                + `<h3>${te('ai.report_title')}</h3><button type="button" class="btn" data-report>${icon('doc')}${te(report ? 'ai.report_again' : 'ai.report_button')}</button>`
                + (report ? `<div class="ai-out">${source}<p class="ai-text">${text(report)}</p></div>` : '')
                + '</div><div>'
                + `<h3>${te('ai.ask_title')}</h3><form class="ask" data-ask><label for="question">${te('ai.ask_label')}</label>`
                + `<div class="ask-row"><input id="question" name="question" maxlength="200" required placeholder="${te('ai.ask_placeholder')}" autocomplete="off">`
                + `<button class="btn">${icon('chat')}${te('ai.ask_button')}</button></div></form>`
                + (asked ? `<div class="ai-out"><p class="ai-question">${esc(asked.question)}</p>${source}<p class="ai-text">${text(asked.answer)}</p></div>` : '')
                + '</div></div></section>'
                + `<section class="panel panel-stock" aria-labelledby="p-stock"><h2 id="p-stock">${icon('box')}${te('dashboard.stock')}</h2>`
                + `<table><thead><tr><th>${te('dashboard.col_combo')}</th><th>${te('dashboard.col_slot')}</th><th class="n">${te('dashboard.col_left')}</th><th class="n">${te('dashboard.col_initial')}</th></tr></thead>`
                + `<tbody>${stockRows}</tbody></table></section></div>`;
            window.scrollTo(0, y);

            $('[data-ask]', main).addEventListener('submit', (event) => {
                event.preventDefault();
                const question = $('#question', main).value.trim().slice(0, 200);
                if (!question) return;
                asked = { question, answer: demoAsk(question, aggregates(load())) };
                draw();
            });
        };

        main.addEventListener('click', (event) => {
            if (event.target.closest('[data-report]')) {
                report = demoReport(aggregates(load()));
                draw();
            } else if (event.target.closest('[data-export]')) {
                const rows = csvRows(aggregates(load()));
                const csv = '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\n') + '\n';
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
                const link = document.createElement('a');
                link.href = url;
                link.download = 'lunchbox-resumo.csv';
                link.hidden = true;
                body.append(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            } else if (event.target.closest('[data-lock]')) {
                setUnlocked('dashboard', false);
                report = null;
                asked = null;
                draw();
            }
        });

        draw();
        // Redraw when another tab changes the data, unless the sponsor is typing a question.
        subscribe(() => {
            if (document.activeElement && document.activeElement.id === 'question') return;
            draw();
        });
    }

    const pages = { kiosk, tv, kitchen, dashboard };
    (pages[page] || kiosk)();
})();
