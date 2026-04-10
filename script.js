// Sistema de cartas
let cards = [];

// Cargar cartas desde JSON
async function loadCards() {
    try {
        const response = await fetch('cards.json');
        cards = await response.json();
    } catch (error) {
        console.error('Error cargando cartas:', error);
        // Fallback con cartas básicas
        cards = [
            {
                "id": "fallback",
                "category": "politica",
                "text": "Error cargando cartas. Usando modo básico.",
                "type": "normal",
                "options": [
                    {
                        "label": "Continuar",
                        "effect": { "popularidad": 0, "economia": 0, "orden": 0, "crisis": 0 }
                    }
                ]
            }
        ];
    }
}

// Estado del juego
let gameState = {
    popularidad: 50,
    economia: 50,
    orden: 50,
    crisis: 50,
    day: 1,
    record: localStorage.getItem('reignsRecord') || 0,
    pendingEvents: [],
    stableDays: 0
};

// Elementos DOM
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const endScreen = document.getElementById('end-screen');
const card = document.getElementById('card');
const cardText = document.getElementById('card-text');
const swipeFeedback = document.getElementById('swipe-feedback');
const feedbackText = document.getElementById('feedback-text');
const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');
const toast = document.getElementById('toast');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

// Variables para drag
let isDragging = false;
let startX = 0;
let currentX = 0;

// Inicialización
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', restartGame);
leftBtn.addEventListener('click', () => makeChoice(0));
rightBtn.addEventListener('click', () => makeChoice(1));

// Cargar cartas al iniciar la página
document.addEventListener('DOMContentLoaded', async () => {
    await loadCards();
});

// Controles de teclado
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') makeChoice(0);
    else if (e.key === 'ArrowRight') makeChoice(1);
});

// Drag & Swipe
card.addEventListener('mousedown', startDrag);
card.addEventListener('touchstart', startDrag, { passive: false });

document.addEventListener('mousemove', drag);
document.addEventListener('touchmove', drag, { passive: false });

document.addEventListener('mouseup', endDrag);
document.addEventListener('touchend', endDrag);

function startDrag(e) {
    isDragging = true;
    card.classList.add('dragging');
    startX = e.type === 'mousedown' ? e.clientX : e.touches[0].clientX;
    e.preventDefault();
}

function drag(e) {
    if (!isDragging) return;
    currentX = e.type === 'mousemove' ? e.clientX : e.touches[0].clientX;
    const deltaX = currentX - startX;
    card.style.transform = `translateX(${deltaX}px) rotate(${deltaX * 0.01}deg)`;

    // Feedback visual con labels del JSON
    if (deltaX > 50 && currentCard && currentCard.options && currentCard.options[1]) {
        swipeFeedback.classList.remove('hidden', 'left');
        swipeFeedback.classList.add('right');
        feedbackText.textContent = currentCard.options[1].label.toUpperCase();
        swipeFeedback.style.opacity = Math.min(deltaX / 100, 1);
    } else if (deltaX < -50 && currentCard && currentCard.options && currentCard.options[0]) {
        swipeFeedback.classList.remove('hidden', 'right');
        swipeFeedback.classList.add('left');
        feedbackText.textContent = currentCard.options[0].label.toUpperCase();
        swipeFeedback.style.opacity = Math.min(-deltaX / 100, 1);
    } else {
        swipeFeedback.classList.add('hidden');
    }
    e.preventDefault();
}

function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    card.classList.remove('dragging');
    const deltaX = currentX - startX;

    if (deltaX > 100) {
        makeChoice(1);
    } else if (deltaX < -100) {
        makeChoice(0);
    } else {
        card.style.transform = 'translateX(0) rotate(0deg)';
        swipeFeedback.classList.add('hidden');
    }
}

// Lógica del juego
let currentCard = null;

function startGame() {
    if (cards.length === 0) {
        console.warn('Cartas no cargadas aún, intentando recargar...');
        loadCards().then(() => {
            startScreen.classList.add('hidden');
            gameScreen.classList.remove('hidden');
            initGame();
        });
        return;
    }
    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    initGame();
}

function initGame() {
    gameState = {
        popularidad: 50,
        economia: 50,
        orden: 50,
        crisis: 50,
        day: 1,
        record: localStorage.getItem('reignsRecord') || 0,
        pendingEvents: [],
        stableDays: 0
    };
    renderUI();
    getNextCard();
}

function getNextCard() {
    // Procesar eventos pendientes
    gameState.pendingEvents = gameState.pendingEvents.filter(event => {
        if (event.turn <= gameState.day) {
            applyEffect(event.effect);
            showToast(`EVENTO ESPECIAL: ${event.text}`);
            return false;
        }
        return true;
    });

    // Elegir carta
    let cardData;
    const telefonoRojoCards = cards.filter(c => c.type === 'telefono_rojo');
    const eventoEspecialCards = cards.filter(c => c.type === 'evento_especial');
    const normalCards = cards.filter(c => c.type === 'normal');

    // Probabilidades: 10% teléfono rojo, 15% evento especial, 75% normal
    const rand = Math.random();
    if (rand < 0.1 && gameState.day > 5 && telefonoRojoCards.length > 0) {
        cardData = telefonoRojoCards[Math.floor(Math.random() * telefonoRojoCards.length)];
    } else if (rand < 0.25 && gameState.day > 3 && eventoEspecialCards.length > 0) {
        cardData = eventoEspecialCards[Math.floor(Math.random() * eventoEspecialCards.length)];
    } else {
        cardData = normalCards[Math.floor(Math.random() * normalCards.length)];
    }

    currentCard = cardData;
    renderCard();
}

function renderCard() {
    if (!currentCard) return;

    // Resetear transform
    card.style.transform = 'translateY(20px) scale(0.9)';
    card.style.opacity = '0';

    cardText.textContent = currentCard.text;

    // Actualizar textos de los botones con los labels del JSON
    if (currentCard.options && currentCard.options.length >= 2) {
        leftBtn.textContent = `❌ ${currentCard.options[0].label}`;
        rightBtn.textContent = `✅ ${currentCard.options[1].label}`;
    }

    // Animación entrada
    setTimeout(() => {
        card.style.transform = 'translateY(0) scale(1)';
        card.style.opacity = '1';
    }, 100);
}

function makeChoice(optionIndex) {
    if (!currentCard || !currentCard.options[optionIndex]) return;

    const option = currentCard.options[optionIndex];

    // Animación salida
    const exitX = optionIndex === 0 ? -300 : 300;
    card.style.transform = `translateX(${exitX}px) rotate(${optionIndex === 0 ? -15 : 15}deg)`;
    card.style.opacity = '0';

    // Shake
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 500);

    // Aplicar efecto
    applyEffect(option.effect);

    // Riesgo
    if (option.risk > 0 && Math.random() * 100 < option.risk) {
        endGame('Despido Inmediato', 'El líder no tolera tu desobediencia.', 'Fuiste removido del cargo por insubordinación.');
        return;
    }

    // Evento especial (nuevo sistema)
    if (option.specialEvent) {
        const specialEvent = option.specialEvent;
        gameState.pendingEvents.push({
            turn: gameState.day + specialEvent.delay,
            text: specialEvent.text,
            effect: specialEvent.effect,
            type: specialEvent.type
        });
        showToast(`Evento programado: ${specialEvent.type} en ${specialEvent.delay} días`);
    }

    gameState.day++;
    checkGameOver();
    if (!checkGameOver()) {
        setTimeout(getNextCard, 500);
    }
    renderUI();
}

function applyEffect(effect) {
    if (!effect) return;

    const difficulty = 1 + Math.floor(gameState.day / 10) * 0.5;
    const stats = ['popularidad', 'economia', 'orden', 'crisis'];

    stats.forEach(stat => {
        if (effect.hasOwnProperty(stat)) {
            const change = Math.round(effect[stat] * difficulty);
            gameState[stat] = Math.max(0, Math.min(100, gameState[stat] + change));
        }
    });

    // Toast
    const effectText = stats.map(stat => effect[stat] ? `${stat}: ${effect[stat] > 0 ? '+' : ''}${effect[stat]}` : '').filter(Boolean).join(', ');
    if (effectText) showToast(`Efectos: ${effectText}`);
}

function checkGameOver() {
    const stats = ['popularidad', 'economia', 'orden', 'crisis'];
    for (let stat of stats) {
        if (gameState[stat] <= 0) {
            let title = 'Colapso Nacional';
            let reason = '';
            let detailedReason = '';

            switch (stat) {
                case 'popularidad':
                    reason = 'Pierdes las elecciones por falta de apoyo popular.';
                    detailedReason = `Tu popularidad cayó a ${gameState[stat]}%. El pueblo ya no confía en ti.`;
                    break;
                case 'economia':
                    reason = 'Colapso económico total.';
                    detailedReason = `La economía se desplomó a ${gameState[stat]}%. La pobreza y el desempleo son masivos.`;
                    break;
                case 'orden':
                    reason = 'Estallido social incontrolable.';
                    detailedReason = `El orden social cayó a ${gameState[stat]}%. Protestas violentas toman las calles.`;
                    break;
                case 'crisis':
                    reason = 'Cancelación total en redes sociales.';
                    detailedReason = `Tu crisis de imagen llegó a ${gameState[stat]}%. Los medios te destruyeron.`;
                    break;
            }
            endGame(title, reason, detailedReason);
            return true;
        }
        if (gameState[stat] >= 100) {
            let title = '', desc = '', detailedDesc = '';
            switch (stat) {
                case 'popularidad':
                    title = 'Victoria Electoral Aplastante';
                    desc = '¡Eres el político más amado!';
                    detailedDesc = `Con ${gameState[stat]}% de popularidad, ganas por abrumadora mayoría.`;
                    break;
                case 'economia':
                    title = 'Éxito Económico';
                    desc = 'La economía florece.';
                    detailedDesc = `La economía alcanzó ${gameState[stat]}%. Chile es una potencia económica.`;
                    break;
                case 'orden':
                    title = 'Estado Autoritario Total';
                    desc = 'Sociedad perfectamente controlada.';
                    detailedDesc = `Con ${gameState[stat]}% de orden, nadie osa cuestionarte.`;
                    break;
                case 'crisis':
                    title = 'Cancelación Total';
                    desc = 'Las redes te destruyeron.';
                    detailedDesc = `Tu crisis llegó a ${gameState[stat]}%. Fuiste completamente cancelado.`;
                    break;
            }
            endGame(title, desc, detailedDesc);
            return true;
        }
    }

    // Final secreto
    const allStable = stats.every(stat => gameState[stat] >= 40 && gameState[stat] <= 60);
    if (allStable) {
        gameState.stableDays++;
        if (gameState.stableDays >= 30) {
            endGame('Supervivencia Política', 'Mantuviste el equilibrio. Nadie te ama, pero sigues en el poder.',
                   `Sobreviviste ${gameState.stableDays} días manteniendo todas las variables entre 40-60%.`);
            return true;
        }
    } else {
        gameState.stableDays = 0;
    }

    return false;
}

function endGame(title, description, detailedReason = '') {
    if (gameState.day > gameState.record) {
        gameState.record = gameState.day;
        localStorage.setItem('reignsRecord', gameState.record);
    }
    document.getElementById('end-title').textContent = title;
    document.getElementById('end-description').textContent = description;

    // Mostrar razón detallada si existe
    const detailedElement = document.getElementById('end-detailed-reason');
    if (detailedElement && detailedReason) {
        detailedElement.textContent = detailedReason;
        detailedElement.style.display = 'block';
    } else if (detailedElement) {
        detailedElement.style.display = 'none';
    }

    document.getElementById('final-days').textContent = gameState.day;
    document.getElementById('record').textContent = gameState.record;
    gameScreen.classList.add('hidden');
    endScreen.classList.remove('hidden');
}

function renderUI() {
    document.getElementById('popularidad-value').textContent = gameState.popularidad;
    document.getElementById('economia-value').textContent = gameState.economia;
    document.getElementById('orden-value').textContent = gameState.orden;
    document.getElementById('crisis-value').textContent = gameState.crisis;
    document.getElementById('day-count').textContent = gameState.day;

    updateBar('popularidad-bar', gameState.popularidad);
    updateBar('economia-bar', gameState.economia);
    updateBar('orden-bar', gameState.orden);
    updateBar('crisis-bar', gameState.crisis);
}

function updateBar(barId, value) {
    const bar = document.getElementById(barId);
    bar.style.width = `${value}%`;
    if (value < 30) bar.style.backgroundColor = 'var(--accent-red)';
    else if (value < 70) bar.style.backgroundColor = 'var(--accent-yellow)';
    else bar.style.backgroundColor = 'var(--accent-green)';
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

function restartGame() {
    endScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
}

function renderUI() {
    document.getElementById('popularidad-value').textContent = gameState.popularidad;
    document.getElementById('economia-value').textContent = gameState.economia;
    document.getElementById('orden-value').textContent = gameState.orden;
    document.getElementById('crisis-value').textContent = gameState.crisis;
    document.getElementById('day-count').textContent = gameState.day;

    updateBar('popularidad-bar', gameState.popularidad);
    updateBar('economia-bar', gameState.economia);
    updateBar('orden-bar', gameState.orden);
    updateBar('crisis-bar', gameState.crisis);
}

function updateBar(barId, value) {
    const bar = document.getElementById(barId);
    bar.style.width = `${value}%`;
    if (value < 30) bar.style.backgroundColor = 'var(--accent-red)';
    else if (value < 70) bar.style.backgroundColor = 'var(--accent-yellow)';
    else bar.style.backgroundColor = 'var(--accent-green)';
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

function restartGame() {
    endScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
}