// Elementos DOM
const timerElement = document.getElementById('timer');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const workTimeHourInput = document.getElementById('workTimeHour');
const workTimeMinInput = document.getElementById('workTimeMin');
const workTimeSecInput = document.getElementById('workTimeSec');
const breakTimeHourInput = document.getElementById('breakTimeHour');
const breakTimeMinInput = document.getElementById('breakTimeMin');
const breakTimeSecInput = document.getElementById('breakTimeSec');
const notificationsCheckbox = document.getElementById('notifications');
const autoStartCheckbox = document.getElementById('autoStart');
const loudSoundCheckbox = document.getElementById('loudSound');
const breakModal = document.getElementById('breakModal');
const breakTimerElement = document.getElementById('breakTimer');
const exerciseTipElement = document.getElementById('exerciseTip');
const skipBreakBtn = document.getElementById('skipBreakBtn');
const alertSound = document.getElementById('alertSound');

// Variables de estado
let workDuration = 20 * 60; // 20 minutos en segundos
let breakDuration = 5 * 60; // 5 minutos en segundos
let timeRemaining = workDuration;
let isRunning = false;
let isBreakTime = false;
let timer = null;
let breakTimer = null;
let audioContext = null;

// Ejercicios para mostrar durante el descanso
const exercises = [
    "Parpadea rápidamente durante 10 segundos",
    "Mira a lo lejos por la ventana",
    "Mueve los ojos en círculos 5 veces en cada dirección",
    "Frota tus palmas y cubre tus ojos por 10 segundos",
    "Enfoca un objeto cercano y luego uno lejano, repite 5 veces",
    "Cierra los ojos y relájate por 10 segundos"
];

// Inicialización
function init() {
    // Cargar configuración guardada
    loadSettings();
    
    // Actualizar la visualización del temporizador
    updateTimerDisplay();
    
    // Event listeners
    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);
    skipBreakBtn.addEventListener('click', skipBreak);
    
    // Event listeners para guardar configuración
    workTimeHourInput.addEventListener('change', saveSettings);
    workTimeMinInput.addEventListener('change', saveSettings);
    workTimeSecInput.addEventListener('change', saveSettings);
    breakTimeHourInput.addEventListener('change', saveSettings);
    breakTimeMinInput.addEventListener('change', saveSettings);
    breakTimeSecInput.addEventListener('change', saveSettings);
    notificationsCheckbox.addEventListener('change', saveSettings);
    autoStartCheckbox.addEventListener('change', saveSettings);
    loudSoundCheckbox.addEventListener('change', saveSettings);
    
    // Solicitar permiso para notificaciones
    requestNotificationPermission();
    
    // Inicializar AudioContext para sonidos en segundo plano
    initAudioContext();
}

// Inicializar AudioContext para sonidos en segundo plano
function initAudioContext() {
    // Crear AudioContext solo cuando el usuario interactúa con la página
    document.addEventListener('click', function initAudio() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            document.removeEventListener('click', initAudio);
        }
    }, { once: true });
}

// Solicitar permiso para notificaciones
async function requestNotificationPermission() {
    if ("Notification" in window) {
        const permission = await Notification.requestPermission();
        notificationsCheckbox.checked = permission === "granted";
    } else {
        notificationsCheckbox.checked = false;
        notificationsCheckbox.disabled = true;
    }
}

// Guardar configuración en localStorage
function saveSettings() {
    const workHours = parseInt(workTimeHourInput.value) || 0;
    const workMinutes = parseInt(workTimeMinInput.value) || 0;
    const workSeconds = parseInt(workTimeSecInput.value) || 0;
    const breakHours = parseInt(breakTimeHourInput.value) || 0;
    const breakMinutes = parseInt(breakTimeMinInput.value) || 0;
    const breakSeconds = parseInt(breakTimeSecInput.value) || 0;
    
    // Validar que al menos hay 1 segundo configurado
    if (workHours === 0 && workMinutes === 0 && workSeconds === 0) {
        workTimeMinInput.value = 20;
        workMinutes = 20;
    }
    
    if (breakHours === 0 && breakMinutes === 0 && breakSeconds === 0) {
        breakTimeSecInput.value = 20;
        breakSeconds = 20;
    }
    
    workDuration = (workHours * 3600) + (workMinutes * 60) + workSeconds;
    breakDuration = (breakHours * 3600) + (breakMinutes * 60) + breakSeconds;
    
    // Si el temporizador no está corriendo, actualizar el tiempo restante
    if (!isRunning && !isBreakTime) {
        timeRemaining = workDuration;
        updateTimerDisplay();
    }
    
    // Guardar en localStorage
    const settings = {
        workTimeHour: workTimeHourInput.value,
        workTimeMin: workTimeMinInput.value,
        workTimeSec: workTimeSecInput.value,
        breakTimeHour: breakTimeHourInput.value,
        breakTimeMin: breakTimeMinInput.value,
        breakTimeSec: breakTimeSecInput.value,
        notifications: notificationsCheckbox.checked,
        autoStart: autoStartCheckbox.checked,
        loudSound: loudSoundCheckbox.checked
    };
    
    localStorage.setItem('descansoVisualSettings', JSON.stringify(settings));
}

// Cargar configuración desde localStorage
function loadSettings() {
    const savedSettings = localStorage.getItem('descansoVisualSettings');
    
    if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        
        workTimeHourInput.value = settings.workTimeHour || 0;
        workTimeMinInput.value = settings.workTimeMin || 20;
        workTimeSecInput.value = settings.workTimeSec || 0;
        breakTimeHourInput.value = settings.breakTimeHour || 0;
        breakTimeMinInput.value = settings.breakTimeMin || 5;
        breakTimeSecInput.value = settings.breakTimeSec || 0;
        notificationsCheckbox.checked = settings.notifications !== undefined ? settings.notifications : true;
        autoStartCheckbox.checked = settings.autoStart !== undefined ? settings.autoStart : true;
        loudSoundCheckbox.checked = settings.loudSound !== undefined ? settings.loudSound : true;
        
        const workHours = parseInt(workTimeHourInput.value) || 0;
        const workMinutes = parseInt(workTimeMinInput.value) || 0;
        const workSeconds = parseInt(workTimeSecInput.value) || 0;
        const breakHours = parseInt(breakTimeHourInput.value) || 0;
        const breakMinutes = parseInt(breakTimeMinInput.value) || 0;
        const breakSeconds = parseInt(breakTimeSecInput.value) || 0;
        
        workDuration = (workHours * 3600) + (workMinutes * 60) + workSeconds;
        breakDuration = (breakHours * 3600) + (breakMinutes * 60) + breakSeconds;
        timeRemaining = workDuration;
    }
}

// Iniciar el temporizador
function startTimer() {
    if (!isRunning) {
        isRunning = true;
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        
        timer = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();
            
            if (timeRemaining <= 0) {
                clearInterval(timer);
                completeWorkSession();
            }
        }, 1000);
    }
}

// Pausar el temporizador
function pauseTimer() {
    if (isRunning) {
        isRunning = false;
        clearInterval(timer);
        startBtn.disabled = false;
        pauseBtn.disabled = true;
    }
}

// Reiniciar el temporizador
function resetTimer() {
    pauseTimer();
    isBreakTime = false;
    timeRemaining = workDuration;
    updateTimerDisplay();
    document.title = "Descanso Visual";
}

// Actualizar la visualización del temporizador
function updateTimerDisplay() {
    const hours = Math.floor(timeRemaining / 3600);
    const minutes = Math.floor((timeRemaining % 3600) / 60);
    const seconds = timeRemaining % 60;
    
    const formattedTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    timerElement.textContent = formattedTime;
    
    // Actualizar el título de la página
    document.title = isBreakTime ? 
        `Descanso: ${formattedTime}` : 
        `Trabajo: ${formattedTime}`;
}

// Completar sesión de trabajo
function completeWorkSession() {
    isRunning = false;
    isBreakTime = true;
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    
    // Mostrar notificación
    if (notificationsCheckbox.checked && "Notification" in window && Notification.permission === "granted") {
        const notification = new Notification("¡Tiempo de descanso!", {
            body: "Toma un descanso de 20 segundos mirando algo a 6 metros de distancia.",
            icon: "icons/icon-192x192.png",
            vibrate: [200, 100, 200]
        });
    }
    
    // Reproducir sonido de alerta
    playAlertSound();
    
    // Mostrar modal de descanso
    showBreakModal();
}

// Reproducir sonido de alerta
function playAlertSound() {
    // Usar el elemento de audio para reproducción normal
    alertSound.volume = 1.0;
    
    // Si el usuario ha seleccionado sonido fuerte en segundo plano, usar AudioContext
    if (loudSoundCheckbox.checked && audioContext) {
        try {
            // Crear un nuevo AudioContext si no existe o está cerrado
            if (!audioContext || audioContext.state === 'closed') {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            
            // Reanudar el contexto si está suspendido
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            
            // Cargar y reproducir el sonido con mayor volumen y prioridad
            fetch('notification.mp3')
                .then(response => response.arrayBuffer())
                .then(arrayBuffer => audioContext.decodeAudioData(arrayBuffer))
                .then(audioBuffer => {
                    const source = audioContext.createBufferSource();
                    source.buffer = audioBuffer;
                    
                    // Crear un nodo de ganancia para aumentar el volumen
                    const gainNode = audioContext.createGain();
                    gainNode.gain.value = 1.5; // Aumentar el volumen (1.0 es el volumen normal)
                    
                    // Conectar los nodos
                    source.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    
                    // Reproducir el sonido
                    source.start(0);
                    
                    // Intentar vibrar el dispositivo si está disponible
                    if ('vibrate' in navigator) {
                        navigator.vibrate([200, 100, 200, 100, 200]);
                    }
                })
                .catch(error => {
                    console.log('Error al reproducir sonido con AudioContext:', error);
                    // Fallback a la reproducción normal
                    alertSound.play().catch(e => console.log('Error al reproducir sonido:', e));
                });
        } catch (error) {
            console.log('Error con AudioContext:', error);
            // Fallback a la reproducción normal
            alertSound.play().catch(e => console.log('Error al reproducir sonido:', e));
        }
    } else {
        // Reproducción normal
        alertSound.play().catch(error => console.log('Error al reproducir sonido:', error));
    }
}

// Mostrar modal de descanso
function showBreakModal() {
    // Seleccionar un ejercicio aleatorio
    const randomExercise = exercises[Math.floor(Math.random() * exercises.length)];
    exerciseTipElement.textContent = randomExercise;
    
    // Configurar temporizador de descanso (20 segundos)
    let breakTimeRemaining = 20;
    breakTimerElement.textContent = breakTimeRemaining;
    
    // Mostrar modal
    breakModal.style.display = 'flex';
    
    // Iniciar temporizador de descanso
    breakTimer = setInterval(() => {
        breakTimeRemaining--;
        breakTimerElement.textContent = breakTimeRemaining;
        
        if (breakTimeRemaining <= 0) {
            clearInterval(breakTimer);
            completeBreak();
        }
    }, 1000);
}

// Completar descanso
function completeBreak() {
    // Ocultar modal
    breakModal.style.display = 'none';
    
    // Reproducir sonido de alerta para indicar fin del descanso
    playAlertSound();
    
    // Reiniciar para siguiente sesión de trabajo
    timeRemaining = workDuration;
    isBreakTime = false;
    updateTimerDisplay();
    
    // Iniciar automáticamente si está habilitado
    if (autoStartCheckbox.checked) {
        startTimer();
    }
    
    // Mostrar notificación
    if (notificationsCheckbox.checked && "Notification" in window && Notification.permission === "granted") {
        const notification = new Notification("¡Descanso completado!", {
            body: "Es hora de volver al trabajo.",
            icon: "icons/icon-192x192.png",
            vibrate: [200, 100, 200]
        });
    }
}

// Omitir descanso
function skipBreak() {
    clearInterval(breakTimer);
    completeBreak();
}

// Inicializar la aplicación cuando el DOM esté cargado
document.addEventListener('DOMContentLoaded', init);