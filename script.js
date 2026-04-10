// ============= GAME STATE & INITIALIZATION =============

let cards = [];
let gameState = {
    popularidad: 50,
    economia: 50,
    orden: 50,
    imagen: 50,  // Mapped from "crisis" field in JSON
    day: 1,
    record: localStorage.getItem('reignsRecord') || 0,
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
        gameActive: true,
        handlingChoice: false
    };
    
    showScreen('game');
    renderUI();
    getNextCard();
}

function getNextCard() {
    if (!gameState.gameActive) return;
    
    const normalCards = cards.filter(c => c.type === 'normal');
    const telefonoRojoCards = cards.filter(c => c.type === 'telefono_rojo');
    
    let selectedCard;
    const rand = Math.random();
    
    // 10% chance for telefono_rojo after day 5
    if (rand < 0.1 && gameState.day > 5 && telefonoRojoCards.length > 0) {
        selectedCard = telefonoRojoCards[Math.floor(Math.random() * telefonoRojoCards.length)];
        
        // Apply special telefono_rojo animation to HUD
        huddisplayFrame = () => {
            hudContainer.classList.add('telefono-rojo');
            setTimeout(() => {
                hudContainer.classList.remove('telefono-rojo');
            }, 1000);
        };
        huddisplayFrame();
    } else {
        selectedCard = normalCards[Math.floor(Math.random() * normalCards.length)];
    }
    
    currentCard = selectedCard;
    renderCard();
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
    
    // Content
    cardText.textContent = currentCard.text;
    cardHint.textContent = currentCard.hint || '';
    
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
        } else {
            swipeIndicator.querySelector('.right').style.opacity = '0.3';
            swipeIndicator.querySelector('.left').style.opacity = Math.min(-deltaX / 150, 1);
        }
    } else {
        swipeIndicator.classList.remove('visible');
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
    }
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
            'Tu popularidad se desplomó completamente.',
            `Tu popularidad cayó a 0%. El pueblo te rechaza totalmente.`
        );
        return true;
    }
    if (gameState.economia <= 0) {
        endGameWithReason(
            'Colapso Económico',
            'La economía del país se desmoronó.',
            `La economía alcanzó 0%. El sistema financiero está en ruinas.`
        );
        return true;
    }
    if (gameState.orden <= 0) {
        endGameWithReason(
            'Caos Social',
            'El orden público colapsó completamente.',
            `El orden público llegó a 0%. Las calles están en guerra.`
        );
        return true;
    }
    if (gameState.imagen <= 0) {
        endGameWithReason(
            'Cancelación Total',
            'Los medios y las redes te han cancelado completamente.',
            `Medios & Crisis llegó a 0%. Eres el político más despreciado de la historia.`
        );
        return true;
    }
    
    // Win conditions
    if (gameState.popularidad >= 100) {
        endGameWithReason(
            'Reelección Aplastante',
            '¡Ganaste las elecciones por abrumadora mayoría!',
            `Tu popularidad chegó a 100%. Eres una leyenda política.`
        );
        return true;
    }
    if (gameState.economia >= 100) {
        endGameWithReason(
            'Milagro Económico',
            'Chile es ahora una potencia económica mundial.',
            `La economía alcanzó 100%. Todos hablan del "modelo chileno".`
        );
        return true;
    }
    if (gameState.orden >= 100) {
        endGameWithReason(
            'Control Totalitario',
            'La sociedad está perfectamente bajo control.',
            `El orden público alcanzó 100%. Nadie cuestiona tu autoridad.`
        );
        return true;
    }
    if (gameState.imagen >= 100) {
        endGameWithReason(
            'Imagen Restaurada',
            'Los medios vuelven a adorarte.',
            `Medios & Crisis llegó a 100%. La prensa está completamente de tu lado.`
        );
        return true;
    }
    
    return false;
}

// ============= END GAME =============

function endGameWithReason(title, description, detailedReason) {
    gameState.gameActive = false;
    
    if (gameState.day > gameState.record) {
        gameState.record = gameState.day;
        localStorage.setItem('reignsRecord', gameState.record);
    }
    
    document.getElementById('end-title').textContent = title;
    document.getElementById('end-description').textContent = description;
    document.getElementById('end-reason').textContent = detailedReason;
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