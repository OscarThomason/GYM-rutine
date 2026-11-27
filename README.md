# GYM-RUTINE • Sistema Integral de Entrenamiento & Sobrecarga Progresiva

**GYM-RUTINE** es una plataforma web completa de entrenamiento de alta gama, inspirada en una arquitectura editorial contemporánea ("Dark Luxury"). Permite planificar, ejecutar y registrar entrenamientos con sobrecarga progresiva, navegar rutinas en una galería cuadrícula/collage zoomable, gestionar medidas anatómicas en una silueta corporal interactiva y publicar bitácoras de entrenamiento con mapas de calor muscular.

---

## 🌟 Características Principales

### 1. Hub de Navegación y Rutinas
- **Iniciar Rutina**: Acceso directo con cronómetro activo de sesión en tiempo real.
- **+ Nueva Rutina**: Diseñador visual de programas ordenados del 1 al $N$ ejercicios, con ciclos/series configurables, repeticiones sugeridas, descansos por ejercicio y opción de **combinar ciclos (superseries)**.
- **Mis Rutinas Guardadas**: Catálogo de rutinas predeterminadas profesionales (**Push Day**, **Pull Day**, **Leg Day**, etc.) y personalizadas por el usuario.

### 2. Galería Cuadrícula / Collage Zoomable (Rutina del Día)
- Presentación visual en mosaico/collage dinámico de los ejercicios ordenados del 1 al $N$.
- Cada recuadro muestra la imagen del ejercicio (obtenida automáticamente de miniaturas oficiales o fotografía deportiva) o descripción tipográfica estética si no hay imagen disponible.
- Controles de zoom interactivos: **0.3x (ALEJAR)**, **0.6x (NORMAL)**, **1.0x (ACERCAR)** y **AJUSTAR (FIT)** con indicador de porcentaje en vivo.
- Sistema de arrastre con inercia (Draggable) y atajos de teclado (`1`, `2`, `3`, `F`, `ESC`).
- **Modo Pantalla Dividida (Split Screen)**: Al hacer clic en un ejercicio, se despliega a la izquierda el video/imagen y a la derecha sus instrucciones técnicas, series programadas, descansos y notas.
- Efectos de sonido procedurales y visualizador de onda sonora animado en canvas.

### 3. Registro en Vivo (Workout Tracker) & Series
- **Formulario interactivo por serie / ciclo**:
  - Número de serie ($1, 2, 3\dots$).
  - Peso anterior registrado para guiar la sobrecarga progresiva.
  - Peso actual con selector instantáneo de unidades (**KG / LB**).
  - Repeticiones (reps) logradas.
  - Palomita de realizada (**Checkmark**) interactiva con feedback sonoro armónico y animación de confirmación.
  - Botones para **+ Agregar Serie** y **- Eliminar Serie**.
- **Temporizador de Descanso Inteligente**:
  - Al completar una serie, inicia automáticamente la cuenta regresiva según el descanso predeterminado del ejercicio.
  - Controles de dock flotante: `+30s`, `Pausar/Reanudar` y `Saltar`.
  - Notificación auditiva y háptica (vibración) al concluir el descanso.
- **Notas por ejercicio**: Campo editable para registrar sensaciones técnicas, agarres o ajustes.
- **Métricas en tiempo real**: Cronómetro continuo de rutina y cálculo dinámico del volumen total acumulado ($\sum \text{peso} \times \text{reps}$).

### 4. Base de Datos Integrada de Ejercicios (Exercemus)
- Consumo e indexación de **872 ejercicios** del repositorio público [`exercemus/exercises`](https://github.com/exercemus/exercises.git).
- Enriquecidos con nombres en español, grupos musculares, músculos primarios y secundarios, equipamiento, enlaces de video de YouTube e instrucciones paso a paso.
- Modal de catálogo con buscador en tiempo real y filtros por grupo muscular.

### 5. Mi Perfil, Medidas Corporales & Calendario
- **Silueta Corporal Interactiva (Frontal y Dorsal)**:
  - Diagrama anatómico con líneas conectoras que apuntan a zonas clave del cuerpo: cuello, pecho, bíceps/brazo, antebrazo, cintura, cadera, pierna/muslo y pantorrilla.
  - Cajas de texto flotantes donde se colocan y ajustan las medidas en **centímetros (cm)**.
  - Historial de mediciones previas con fechas y notas.
- **Calendario de Entrenamiento & Progreso**:
  - Vista mensual que destaca automáticamente los días en los que se entrenó con insignia de flama.
  - Tooltips interactivos con los nombres de las rutinas realizadas.
  - Resumen mensual de días entrenados, volumen total levantado y minutos invertidos.
- **Publicaciones Automáticas de Rutinas (Bitácora / Post)**:
  - Al presionar **"Terminar Rutina"**, se genera una publicación en el perfil que registra:
    * Tiempo total transcurrido (duración).
    * Volumen total levantado (en kg y lb).
    * Día, fecha, hora exacta y gimnasio o ubicación.
    * **Ilustración del cuerpo humano con Mapa de Calor (Heatmap) activo**: ilumina en gradiente naranja neón los músculos primarios y secundarios que fueron trabajados en la sesión.
    * Desglose completo de cada ejercicio, series completadas, mejores marcas y notas personales.

---

## 🚀 Cómo Ejecutar el Proyecto

1. **Requisitos**: Node.js instalado (v16 o superior).
2. **Iniciar el servidor local**:
   ```bash
   npm start
   ```
   o
   ```bash
   node server.js
   ```
3. **Abrir en el navegador**:
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador web favorito.

---

## 📂 Estructura del Proyecto

```
GYM-Rutine/
├── index.html                   # Entrada principal de la aplicación y layout SPA
├── server.js                    # Servidor HTTP estático nativo sin dependencias
├── package.json                 # Metadatos y scripts
├── README.md                    # Documentación del sistema
├── css/
│   ├── main.css                 # Estilos globales, variables y header/footer
│   ├── gallery.css              # Galería collage zoomable y split-screen modal
│   ├── workout.css              # Modo entrenamiento, series, kg/lb y temporizador
│   ├── profile.css              # Perfil, silueta con líneas de medidas en cm y posts
│   ├── calendar.css             # Calendario mensual interactivo con días entrenados
│   └── components.css           # Modales, creador de rutinas y catálogo exercemus
└── js/
    ├── app.js                   # Orquestador principal, navegación y preloader
    ├── data/
    │   ├── exercises.js         # Base de datos de 872 ejercicios de exercemus
    │   ├── defaultRoutines.js   # Rutinas preestablecidas (Push, Pull, Legs)
    │   └── muscleMap.js         # SVG anatómico, puntos de medida y mapa de calor
    ├── services/
    │   ├── storage.js           # Persistencia en localStorage (rutinas, medidas, posts)
    │   ├── sound.js             # Web Audio API procedural y efectos sonoros
    │   └── timer.js             # Temporizador de descanso y cronómetro de sesión
    └── components/
        ├── bodyMap.js           # Widget interactivo de medidas y heatmap
        ├── galleryGrid.js       # Galería cuadrícula collage zoomable
        ├── routineManager.js    # Creador y gestor de rutinas con catálogo
        ├── workoutTracker.js    # Formulario dinámico de series y finalización
        ├── calendarView.js      # Calendario de consistencia
        └── profileView.js       # Vista del perfil y feed de publicaciones
```
