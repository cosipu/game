# Asesores del Poder

Un juego de simulación política satírica inspirado en Reigns, ambientado en Chile.

## 🎮 Cómo Jugar

- **Desktop:** Usa las flechas ← → del teclado o arrastra la carta
- **Móvil:** Desliza la carta hacia la izquierda (rechazar) o derecha (aceptar)
- **Objetivo:** Mantén el equilibrio político por la mayor cantidad de días posible

## 📊 Variables del Juego

- **Popularidad:** Apoyo público del gobierno (0-100)
- **Economía:** Salud financiera del país (0-100)
- **Orden:** Estabilidad social y control (0-100)
- **Crisis:** Nivel de escándalos y controversias (0-100)

## 🃏 Sistema de Cartas JSON

Las cartas están almacenadas en `cards.json` con la siguiente estructura:

```json
{
    "id": "identificador_unico",
    "category": "categoria_de_la_carta",
    "text": "Texto de la decisión a tomar",
    "type": "normal|telefono_rojo",
    "options": [
        {
            "label": "Texto de la opción",
            "effect": {
                "popularidad": -10,
                "economia": 10,
                "orden": -5,
                "crisis": 5
            },
            "risk": 80  // opcional, porcentaje de riesgo de game over
        }
    ]
}
```

### ✨ Características Dinámicas

- **Botones dinámicos:** Los `label` del JSON se muestran automáticamente en los botones inferiores
- **Feedback de swipe:** El texto de arrastre también usa los labels personalizados
- **Iconos automáticos:** ❌ para la opción izquierda, ✅ para la derecha

### Tipos de Carta

- **normal:** Carta estándar sin riesgo especial
- **telefono_rojo:** Carta de alto riesgo del líder (aparece después del día 5)
- **evento_especial:** Carta con consecuencias a largo plazo (aparece después del día 3)

### Sistema de Eventos Especiales

Las cartas de tipo `evento_especial` pueden tener un campo `specialEvent` que programa consecuencias futuras:

```json
"specialEvent": {
    "type": "filtracion",
    "delay": 7,
    "text": "La alianza secreta se filtra a la prensa. Escándalo mayor.",
    "effect": { "popularidad": -30, "economia": 0, "orden": 0, "crisis": 40 }
}
```

- **type:** Identificador del evento
- **delay:** Días hasta que ocurra
- **text:** Descripción del evento
- **effect:** Impacto en las variables

### Efectos

Los efectos modifican las variables del juego:
- Valores positivos (+) mejoran la variable
- Valores negativos (-) empeoran la variable
- La dificultad aumenta con el tiempo (más días = efectos más intensos)

### Agregar Nuevas Cartas

1. Abre `cards.json`
2. Agrega un nuevo objeto al array siguiendo la estructura
3. Reinicia el juego para ver los cambios

Ejemplo de carta nueva:

```json
{
    "id": "nueva_carta",
    "category": "politica",
    "text": "¿Deberíamos implementar esta nueva política?",
    "type": "normal",
    "options": [
        {
            "label": "Sí, adelante",
            "effect": { "popularidad": 5, "economia": -5, "orden": 0, "crisis": 10 }
        },
        {
            "label": "No, es riesgoso",
            "effect": { "popularidad": -5, "economia": 5, "orden": 5, "crisis": -5 }
        }
    ]
}
```

Esta carta mostrará:
- **Botón izquierdo:** ❌ Sí, adelante
- **Botón derecho:** ✅ No, es riesgoso
- **Swipe derecho:** "SÍ, ADELANTE"
- **Swipe izquierdo:** "NO, ES RIESGOSO"

## 🎯 Finales del Juego

Cada final incluye una descripción detallada de por qué ocurrió, mostrando los valores específicos que llevaron al resultado:

### Derrotas
- **Colapso Nacional:** Cualquier variable llega a 0
  - Popularidad: "Pierdes las elecciones por falta de apoyo popular"
  - Economía: "Colapso económico total"
  - Orden: "Estallido social incontrolable"
  - Crisis: "Cancelación total en redes sociales"

### Victorias
- **Victoria Electoral Aplastante:** Popularidad llega a 100
- **Éxito Económico:** Economía llega a 100
- **Estado Autoritario Total:** Orden llega a 100
- **Cancelación Total:** Crisis llega a 100 (derrota irónica)

### Final Secreto
- **Supervivencia Política:** Mantén todas las variables entre 40-60% por 30 días

Cada final muestra el valor específico que causó el resultado y una explicación detallada.

## 🛠️ Tecnologías

- **HTML5** con SVG para el fondo
- **CSS3** con glassmorphism y animaciones
- **JavaScript ES6+** para la lógica del juego
- **JSON** para el sistema modular de cartas

## 📁 Estructura del Proyecto

```
juego/
├── index.html      # Estructura principal
├── styles.css      # Estilos y animaciones
├── script.js       # Lógica del juego
└── cards.json      # Sistema de cartas
```

## 🚀 Ejecutar el Juego

1. Abre `index.html` en un navegador web
2. O usa un servidor local: `python -m http.server 8000`

## 🎨 Características Técnicas

- **Responsive Design:** Funciona en desktop y móvil
- **Touch Support:** Gestos de swipe nativos
- **Local Storage:** Guarda récords personales
- **Animaciones:** Transiciones suaves y feedback visual
- **Glassmorphism:** Efectos modernos de vidrio translúcido

¡Disfruta asesorando al poder en este caótico mundo político chileno! 🇨🇱