// ============= GAME STATE & INITIALIZATION =============

let cards = [];
let gameState = {
    popularidad: 50,
    economia: 50,
    orden: 50,
    imagen: 50,  // Mapped from "crisis" field in JSON
    day: 1,
    record: localStorage.getItem('reignsRecord') || 0,
    recentCardIds: [],
    criticalEventTriggered: {
        popularidad: false,
        economia: false,
        orden: false,
        imagen: false
    },
    gameActive: false,
    handlingChoice: false
};

let currentCard = null;
let isDragging = false;
let startX = 0;
let currentX = 0;

// ============= DOM ELEMENTS =============

const introScreen = document.getElementById('intro-screen');
const gameScreen = document.getElementById('game-screen');
const endScreen = document.getElementById('end-screen');

const introStartBtn = document.getElementById('intro-start-btn');
const restartBtn = document.getElementById('restart-btn');

const hudContainer = document.getElementById('hud');
const cardElement = document.getElementById('card');
const cardText = document.getElementById('card-text');
const cardHint = document.getElementById('card-hint');
const cardButtons = document.getElementById('card-buttons');
const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');
const swipeIndicator = document.getElementById('swipe-indicator');
const toast = document.getElementById('toast');

// ============= CARD LOADING =============

async function loadCards() {
    try {
        const response = await fetch('cards.json');
        cards = await response.json();
        if (!Array.isArray(cards)) throw new Error('Invalid cards format');
    } catch (error) {
        console.error('Error loading cards:', error);
        cards = [{
            id: 'fallback',
            text: 'Error cargando cartas. Sistema en modo básico.',
            type: 'normal',
            options: [{ label: 'Continuar', effect: { popularidad: 0, economia: 0, orden: 0, crisis: 0 } }]
        }];
    }
}

// ============= INITIALIZATION =============

document.addEventListener('DOMContentLoaded', async () => {
    await loadCards();
    setupEventListeners();
    showScreen('intro');
});

function setupEventListeners() {
    // Intro
    introStartBtn.addEventListener('click', startGame);
    
    // Game
    restartBtn.addEventListener('click', restartGame);
    leftBtn.addEventListener('click', () => makeChoice(0));
    rightBtn.addEventListener('click', () => makeChoice(1));
    
    // Keyboard
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') makeChoice(0);
        if (e.key === 'ArrowRight') makeChoice(1);
    });
    
    // Drag & Swipe
    cardElement.addEventListener('mousedown', startDrag);
    cardElement.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('mousemove', drag);
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('touchend', endDrag);
}

// ============= SCREEN MANAGEMENT =============

function showScreen(screenName) {
    introScreen.classList.toggle('active', screenName === 'intro');
    gameScreen.classList.toggle('active', screenName === 'game');
    endScreen.classList.toggle('active', screenName === 'end');
}

// ============= GAME FLOW =============

function startGame() {
    gameState = {
        popularidad: 50,
        economia: 50,
        orden: 50,
        imagen: 50,
        day: 1,
        record: localStorage.getItem('reignsRecord') || 0,
        recentCardIds: [],
        criticalEventTriggered: {
            popularidad: false,
            economia: false,
            orden: false,
            imagen: false
        },
        gameActive: true,
        handlingChoice: false
    };
    
    showScreen('game');
    renderUI();
    getNextCard();
}

function getNextCard() {
    if (!gameState.gameActive) return;

    const criticalEventCard = getCriticalEventCard();
    if (criticalEventCard) {
        currentCard = criticalEventCard;
        renderCard();
        return;
    }
    
    const normalCards = cards.filter(c => c.type === 'normal');
    const telefonoRojoCards = cards.filter(c => c.type === 'telefono_rojo');
    
    let selectedCard;
    const rand = Math.random();
    
    // 10% chance for telefono_rojo after day 5
    if (rand < 0.1 && gameState.day > 5 && telefonoRojoCards.length > 0) {
        selectedCard = selectCardWithLowRepetition(telefonoRojoCards);
        
        // Apply special telefono_rojo animation to HUD
        huddisplayFrame = () => {
            hudContainer.classList.add('telefono-rojo');
            setTimeout(() => {
                hudContainer.classList.remove('telefono-rojo');
            }, 1000);
        };
        huddisplayFrame();
    } else {
        selectedCard = selectCardWithLowRepetition(normalCards);
    }
    
    currentCard = selectedCard;
    trackRecentCard(currentCard.id);
    renderCard();
}

function selectCardWithLowRepetition(cardPool) {
    if (!cardPool.length) return null;

    const filteredPool = cardPool.filter(card => !gameState.recentCardIds.includes(card.id));
    const source = filteredPool.length ? filteredPool : cardPool;
    return source[Math.floor(Math.random() * source.length)];
}

function trackRecentCard(cardId) {
    if (!cardId) return;
    gameState.recentCardIds.push(cardId);
    const maxRecent = 5;
    if (gameState.recentCardIds.length > maxRecent) {
        gameState.recentCardIds.shift();
    }
}

function getCriticalEventCard() {
    // Reset triggers when metrics are no longer in critical zone.
    if (gameState.popularidad > 30) gameState.criticalEventTriggered.popularidad = false;
    if (gameState.economia > 30) gameState.criticalEventTriggered.economia = false;
    if (gameState.orden > 30) gameState.criticalEventTriggered.orden = false;
    if (gameState.imagen > 30) gameState.criticalEventTriggered.imagen = false;

    if (gameState.popularidad < 20 && !gameState.criticalEventTriggered.popularidad) {
        gameState.criticalEventTriggered.popularidad = true;
        return {
            id: 'evento_critico_popularidad',
            category: 'critico',
            type: 'normal',
            text: 'Tu popularidad está bajo 20%. Estás perdiendo apoyo y el gobierno se tambalea.',
            options: [
                {
                    label: 'Lanzar agenda social urgente',
                    effect: { popularidad: 10, economia: -5, orden: 2, crisis: -4 }
                },
                {
                    label: 'Culpar a la oposición públicamente',
                    effect: { popularidad: -3, economia: 0, orden: 4, crisis: 6 }
                }
            ]
        };
    }

    if (gameState.economia < 20 && !gameState.criticalEventTriggered.economia) {
        gameState.criticalEventTriggered.economia = true;
        return {
            id: 'evento_critico_economia',
            category: 'critico',
            type: 'normal',
            text: 'La economía cayó bajo 20%. Hay inflación y muchas familias ya no tienen cómo comer.',
            options: [
                {
                    label: 'Subsidio alimentario temporal',
                    effect: { popularidad: 6, economia: 9, orden: 1, crisis: -3 }
                },
                {
                    label: 'Ajuste fiscal agresivo',
                    effect: { popularidad: -6, economia: 7, orden: -4, crisis: 5 }
                }
            ]
        };
    }

    if (gameState.orden < 20 && !gameState.criticalEventTriggered.orden) {
        gameState.criticalEventTriggered.orden = true;
        return {
            id: 'evento_critico_orden',
            category: 'critico',
            type: 'normal',
            text: 'El orden público está bajo 20%. La gente salió a marchar y hay disturbios en varias ciudades.',
            options: [
                {
                    label: 'Abrir mesa de diálogo nacional',
                    effect: { popularidad: 5, economia: -3, orden: 9, crisis: -4 }
                },
                {
                    label: 'Desplegar control policial total',
                    effect: { popularidad: -5, economia: -2, orden: 11, crisis: 6 }
                }
            ]
        };
    }

    if (gameState.imagen < 20 && !gameState.criticalEventTriggered.imagen) {
        gameState.criticalEventTriggered.imagen = true;
        return {
            id: 'evento_critico_crisis_politica',
            category: 'critico',
            type: 'normal',
            text: 'Tu imagen política está bajo 20%. Medios y redes exigen responsables y cambios inmediatos.',
            options: [
                {
                    label: 'Cambio de gabinete y mea culpa',
                    effect: { popularidad: 4, economia: -3, orden: 2, crisis: 10 }
                },
                {
                    label: 'Mantener el rumbo sin ceder',
                    effect: { popularidad: -5, economia: 0, orden: 4, crisis: -9 }
                }
            ]
        };
    }

    return null;
}

// ============= CARD RENDERING =============

function renderCard() {
    if (!currentCard) return;
    
    // Reset
    cardElement.style.transform = 'translateY(20px) scale(0.95)';
    cardElement.style.opacity = '0';
    setTimeout(() => {
        cardElement.style.transform = 'translateY(0) scale(1)';
        cardElement.style.opacity = '1';
    }, 50);
    
    // Remove existing card image if any
    const existingImg = cardElement.querySelector('.card-image');
    if (existingImg) existingImg.remove();

    if (currentCard.image) {
        // Show image, hide text
        cardText.style.display = 'none';
        const img = document.createElement('img');
        img.src = currentCard.image;
        img.className = 'card-image';
        img.alt = currentCard.text;
        cardElement.querySelector('.card-inner').insertBefore(img, cardText);
    } else {
        // Show text, no image
        cardText.style.display = '';
        cardText.textContent = currentCard.text;
    }
    
    cardHint.textContent = currentCard.hint || 'Arrastra para ver las consecuencias';
    
    // Buttons
    if (currentCard.options && currentCard.options.length >= 2) {
        leftBtn.textContent = currentCard.options[0].label || 'RECHAZAR';
        leftBtn.classList.add('visible');
        rightBtn.textContent = currentCard.options[1].label || 'APROBAR';
        rightBtn.classList.add('visible');
    }
}

// ============= DRAG & SWIPE MECHANICS =============

function startDrag(e) {
    if (gameState.handlingChoice || !gameState.gameActive) return;
    isDragging = true;
    startX = e.type === 'mousedown' ? e.clientX : e.touches[0].clientX;
    e.preventDefault();
}

function drag(e) {
    if (!isDragging) return;
    currentX = e.type === 'mousemove' ? e.clientX : e.touches[0].clientX;
    const deltaX = currentX - startX;
    
    const maxRotate = 15;
    const rotate = (deltaX / window.innerWidth) * maxRotate;
    cardElement.style.transform = `translateX(${deltaX}px) rotateZ(${rotate}deg)`;
    
    // Show swipe indicators
    const threshold = 50;
    if (Math.abs(deltaX) > threshold) {
        swipeIndicator.classList.add('visible');
        if (deltaX > 0) {
            swipeIndicator.querySelector('.left').style.opacity = '0.3';
            swipeIndicator.querySelector('.right').style.opacity = Math.min(deltaX / 150, 1);
            cardHint.textContent = buildChoicePreview(1);
        } else {
            swipeIndicator.querySelector('.right').style.opacity = '0.3';
            swipeIndicator.querySelector('.left').style.opacity = Math.min(-deltaX / 150, 1);
            cardHint.textContent = buildChoicePreview(0);
        }
    } else {
        swipeIndicator.classList.remove('visible');
        cardHint.textContent = currentCard?.hint || 'Arrastra para ver las consecuencias';
    }
    
    e.preventDefault();
}

function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    
    const deltaX = currentX - startX;
    const threshold = 100;
    
    if (deltaX > threshold) {
        makeChoice(1);
    } else if (deltaX < -threshold) {
        makeChoice(0);
    } else {
        // Reset
        cardElement.style.transform = 'translateX(0) rotateZ(0)';
        swipeIndicator.classList.remove('visible');
        cardHint.textContent = currentCard?.hint || 'Arrastra para ver las consecuencias';
    }
}

function buildChoicePreview(optionIndex) {
    if (!currentCard?.options?.[optionIndex]?.effect) return 'Sin datos de impacto';

    const effect = currentCard.options[optionIndex].effect;
    const metricNames = {
        popularidad: 'popularidad',
        economia: 'economía',
        orden: 'orden',
        crisis: 'crisis política'
    };

    const ups = [];
    const downs = [];

    Object.entries(effect).forEach(([key, value]) => {
        if (value > 0) ups.push(metricNames[key] || key);
        if (value < 0) downs.push(metricNames[key] || key);
    });

    if (!ups.length && !downs.length) return 'Impacto neutral';

    const parts = [];
    if (ups.length) parts.push(`Sube ${ups.join(', ')}`);
    if (downs.length) parts.push(`Baja ${downs.join(', ')}`);
    return parts.join(' | ');
}

// ============= CHOICE HANDLING =============

function makeChoice(optionIndex) {
    if (gameState.handlingChoice || !gameState.gameActive || !currentCard) return;
    if (!currentCard.options || !currentCard.options[optionIndex]) return;
    
    gameState.handlingChoice = true;
    const option = currentCard.options[optionIndex];
    
    // Exit animation
    const exitX = optionIndex === 0 ? -400 : 400;
    const exitRotate = optionIndex === 0 ? -20 : 20;
    cardElement.style.transform = `translateX(${exitX}px) rotateZ(${exitRotate}deg)`;
    cardElement.style.opacity = '0';
    
    setTimeout(() => {
        // Apply effect
        applyEffect(option.effect);
        
        // Update game state
        gameState.day++;
        
        // Check win/lose conditions
        if (checkGameOver()) {
            return;
        }
        
        // Next card
        gameState.handlingChoice = false;
        getNextCard();
        renderUI();
    }, 400);
}

// ============= EFFECTS & STATE MANAGEMENT =============

function applyEffect(effect) {
    if (!effect) return;
    
    // For each stat, apply effect while respecting JSON field names
    // JSON uses "crisis", we display as "imagen"
    const stats = {
        'popularidad': 'popularidad',
        'economia': 'economia',
        'orden': 'orden',
        'crisis': 'imagen'  // Map JSON field to game state
    };
    
    Object.entries(stats).forEach(([jsonField, gameField]) => {
        if (effect.hasOwnProperty(jsonField)) {
            const change = effect[jsonField];
            gameState[gameField] = Math.max(0, Math.min(100, gameState[gameField] + change));
        }
    });
}

function checkGameOver() {
    // Loss conditions
    if (gameState.popularidad <= 0) {
        endGameWithReason(
            'Derrota Electoral',
            'Perdiste por popularidad.',
            `Tu popularidad llegó a 0%. La gente te dio la espalda y el gobierno quedó sin apoyo social.`
        );
        return true;
    }
    if (gameState.economia <= 0) {
        endGameWithReason(
            'Colapso Económico',
            'Perdiste por economía.',
            `La economía se fue a la mierda: cayó a 0% y el país entró en crisis financiera total.`
        );
        return true;
    }
    if (gameState.orden <= 0) {
        endGameWithReason(
            'Caos Social',
            'Perdiste por orden público.',
            `El orden llegó a 0%. Se perdió el control de las calles y estalló el caos social.`
        );
        return true;
    }
    if (gameState.imagen <= 0) {
        endGameWithReason(
            'Crisis Política Total',
            'Perdiste por crisis política y mediática.',
            `Medios & Crisis llegó a 0%. La presión política y mediática se volvió inmanejable.`
        );
        return true;
    }
    
    // Win conditions
    if (gameState.popularidad >= 100) {
        endGameWithReason(
            'Reelección Aplastante',
            '¡Ganaste las elecciones por abrumadora mayoría!',
            `Tu popularidad llegó a 100%. Eres una leyenda política.`,
            false
        );
        return true;
    }
    if (gameState.economia >= 100) {
        endGameWithReason(
            'Milagro Económico',
            'Chile es ahora una potencia económica mundial.',
            `La economía alcanzó 100%. Todos hablan del "modelo chileno".`,
            false
        );
        return true;
    }
    if (gameState.orden >= 100) {
        endGameWithReason(
            'Control Totalitario',
            'La sociedad está perfectamente bajo control.',
            `El orden público alcanzó 100%. Nadie cuestiona tu autoridad.`,
            false
        );
        return true;
    }
    return false;
}

// ============= END GAME =============

function endGameWithReason(title, description, detailedReason, isLoss = true) {
    gameState.gameActive = false;
    
    if (gameState.day > gameState.record) {
        gameState.record = gameState.day;
        localStorage.setItem('reignsRecord', gameState.record);
    }
    
    document.getElementById('end-title').textContent = title;
    document.getElementById('end-description').textContent = description;
    document.getElementById('end-reason').textContent = isLoss
        ? `Motivo de derrota: ${detailedReason}`
        : `Resultado final: ${detailedReason}`;
    document.getElementById('end-reason').classList.remove('hidden');
    document.getElementById('final-days').textContent = gameState.day;
    document.getElementById('record').textContent = gameState.record;
    
    showScreen('end');
}

function restartGame() {
    showScreen('intro');
}

// ============= UI RENDERING =============

function renderUI() {
    // Update HUD values
    document.getElementById('popularidad-value').textContent = gameState.popularidad;
    document.getElementById('economia-value').textContent = gameState.economia;
    document.getElementById('orden-value').textContent = gameState.orden;
    document.getElementById('crisis-value').textContent = gameState.imagen;  // Display imagen
    document.getElementById('day-count').textContent = gameState.day;
    
    // Update bars
    updateHUDBar('popularidad-bar', gameState.popularidad);
    updateHUDBar('economia-bar', gameState.economia);
    updateHUDBar('orden-bar', gameState.orden);
    updateHUDBar('crisis-bar', gameState.imagen);  // Use imagen for display
}

function updateHUDBar(barId, value) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    
    // Update CSS variable for width (used by ::before pseudo-element)
    bar.style.setProperty('--bar-percentage', `${value}%`);
    
    // Apply color based on value
    bar.classList.remove('danger', 'warning', 'success');
    if (value < 30) {
        bar.classList.add('danger');
    } else if (value < 70) {
        bar.classList.add('warning');
    } else {
        bar.classList.add('success');
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}