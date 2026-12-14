# 🔺 Triangulandia

Aplicación web didáctica para aprender **triángulos** jugando. Está hecha con **TypeScript** y **Vite**, sin frameworks.

## Modos de juego

| Modo | Qué se aprende |
|---|---|
| 🔍 **Clasifica** | Clasificación según lados (equilátero, isósceles, escaleno) y según ángulos (acutángulo, rectángulo, obtusángulo) |
| 📐 **Ángulo perdido** | Suma de ángulos interiores (180°), ángulos del triángulo isósceles y ángulo exterior |
| ⚡ **Pitágoras** | Cálculo de la hipotenusa o de un cateto |
| 📏 **Área y perímetro** | Área = (b × h) ÷ 2, perímetro y cálculo de la altura a partir del área |
| 🧩 **¿Existe el triángulo?** | Desigualdad triangular |
| 🧪 **Laboratorio** | Se arrastran los vértices para ver lados, ángulos, área y clasificación en vivo, y hay 8 retos para cumplir |

Cómo funciona el juego: cada ronda tiene 10 preguntas y 3 vidas. Las rachas de aciertos dan puntos extra 🔥 y al final se ganan de 0 a 3 estrellas ⭐. Los récords se guardan en el navegador. Antes de cada modo aparece un repaso de teoría y, después de cada respuesta, una explicación paso a paso. La dificultad sube a medida que avanza la ronda.

## Requisitos

- **Node.js 18 o superior** (se recomienda la versión LTS): https://nodejs.org

## Cómo ejecutarla

```bash
# 1. Entrar a la carpeta del proyecto
cd triangulandia

# 2. Instalar las dependencias (solo la primera vez)
npm install

# 3. Iniciar el servidor de desarrollo
npm run dev
```

Luego abre en el navegador la dirección que aparece en la terminal (normalmente **http://localhost:5173**).

### Versión final (para publicar)

```bash
npm run build     # compila TypeScript y genera la carpeta dist/
npm run preview   # sirve la versión compilada para probarla
```

El contenido de `dist/` se puede subir a cualquier hosting estático, como Netlify, Vercel o GitHub Pages.

## Estructura

```
triangulandia/
├── index.html
├── package.json
├── tsconfig.json
└── src/
    ├── main.ts        # punto de entrada
    ├── app.ts         # menú, partidas, retroalimentación y resultados
    ├── questions.ts   # generadores de preguntas de cada modo
    ├── geometry.ts    # lados, ángulos, área y clasificación
    ├── draw.ts        # dibujo de triángulos en SVG
    ├── lab.ts         # laboratorio interactivo
    ├── storage.ts     # récords en localStorage
    ├── sound.ts       # efectos de sonido (Web Audio)
    ├── effects.ts     # confeti y animaciones
    └── style.css
```
