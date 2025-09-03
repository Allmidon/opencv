// ===============================
// Variables globales
// ===============================
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const contadorOjosElem = document.getElementById("contadorOjos");
const contadorBocaElem = document.getElementById("contadorBoca");
const contadorCejasElem = document.getElementById("contadorCejas");

let contadorOjos = 0;
let contadorBoca = 0;
let contadorCejas = 0;

// Estados para no contar continuamente
let ojoCerrado = false;
let bocaAbierta = false;
let cejaArriba = false;

// ===============================
// Inicialización FaceMesh
// ===============================
const faceMesh = new FaceMesh({
  locateFile: (file) =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}` // ✅ corregido con backticks
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

faceMesh.onResults(onResults);

// ===============================
// Inicializar cámara
// ===============================
const camera = new Camera(video, {
  onFrame: async () => {
    await faceMesh.send({ image: video });
  },
  width: 640,
  height: 480
});
camera.start();

// ===============================
// Función de resultados
// ===============================
function onResults(results) {
  // Ajustar canvas al video
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  // Dibujar el frame de la cámara
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

  if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
    const landmarks = results.multiFaceLandmarks[0];

    // ======================
    // Detección de ojos
    // ======================
    const ojoSuperior = landmarks[159].y;
    const ojoInferior = landmarks[145].y;
    const aperturaOjo = ojoInferior - ojoSuperior;

    if (aperturaOjo < 0.03) { // ✅ threshold ajustado
      if (!ojoCerrado) {
        contadorOjos++;
        contadorOjosElem.innerText = contadorOjos;
        ojoCerrado = true;
      }
    } else {
      ojoCerrado = false;
    }

    // ======================
    // Detección de boca
    // ======================
    const labioSuperior = landmarks[13].y;
    const labioInferior = landmarks[14].y;
    const aperturaBoca = labioInferior - labioSuperior;

    if (aperturaBoca > 0.05) {
      if (!bocaAbierta) {
        contadorBoca++;
        contadorBocaElem.innerText = contadorBoca;
        bocaAbierta = true;
      }
    } else {
      bocaAbierta = false;
    }

    // ======================
    // Detección de cejas
    // ======================
    const ceja = landmarks[70].y;
    const ojo = landmarks[159].y;
    const distanciaCejaOjo = ojo - ceja;

    if (distanciaCejaOjo > 0.04) { // ✅ threshold ajustado
      if (!cejaArriba) {
        contadorCejas++;
        contadorCejasElem.innerText = contadorCejas;
        cejaArriba = true;
      }
    } else {
      cejaArriba = false;
    }

    // ======================
    // Dibujar landmarks
    // ======================
    drawConnectors(ctx, landmarks, FACEMESH_TESSELATION, { color: "#0f0", lineWidth: 0.5 });
    drawConnectors(ctx, landmarks, FACEMESH_FACE_OVAL, { color: "#00f", lineWidth: 1 });
    drawConnectors(ctx, landmarks, FACEMESH_LEFT_EYE, { color: "#f00", lineWidth: 1 });
    drawConnectors(ctx, landmarks, FACEMESH_RIGHT_EYE, { color: "#f00", lineWidth: 1 });
    drawConnectors(ctx, landmarks, FACEMESH_LIPS, { color: "#ff0", lineWidth: 1 });

    // ======================
    // Debug: dibujar todos los puntos
    // ======================
    for (let i = 0; i < landmarks.length; i++) {
      const x = landmarks[i].x * canvas.width;
      const y = landmarks[i].y * canvas.height;
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
      ctx.fillStyle = "red";
      ctx.fill();
    }
  }
  ctx.restore();
}
