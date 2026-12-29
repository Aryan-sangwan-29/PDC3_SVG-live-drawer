
/* =====================================================
   PDC PROJECT — EXACT CONTOUR TRACING
   Separate moving cursor layer
   High-resolution PNG + video recording
===================================================== */

const imageInput = document.getElementById("imageInput");
const uploadBox = document.getElementById("uploadBox");
const uploadPrompt = document.getElementById("uploadPrompt");
const imagePreview = document.getElementById("imagePreview");
const imagePreviewBox = document.getElementById("imagePreviewBox");
const removeImageBtn = document.getElementById("removeImage");

const startDrawingBtn = document.getElementById("startDrawing");
const downloadDrawingBtn = document.getElementById("downloadDrawing");
const downloadMP4Btn = document.getElementById("downloadMP4");

const message = document.getElementById("message");
const imageStatus = document.getElementById("imageStatus");
const drawingStatus = document.getElementById("drawingStatus");
const recordingStatus = document.getElementById("recordingStatus");
const recordingIcon = document.getElementById("recordingIcon");
const videoMessage = document.getElementById("videoMessage");
const canvasDimensions = document.getElementById("canvasDimensions");

const canvas = document.getElementById("drawingCanvas");
const ctx = canvas.getContext("2d");

const canvasPlaceholder = document.getElementById("canvasPlaceholder");
const drawingArea = document.getElementById("drawingArea");

/* -----------------------------------------------------
   STATE
----------------------------------------------------- */

let selectedImage = null;
let imageURL = null;

let contoursToDraw = [];

let currentContourIndex = 0;
let currentRingIndex = 0;
let currentPointIndex = 0;

let animationFrame = null;
let drawing = false;
let drawingCompleted = false;

let speed = 1;

let cursorCanvas = null;
let cursorCtx = null;

let recorder = null;
let recordedChunks = [];
let finalVideoBlob = null;
let recordingMimeType = "";

const STROKE = "#111111";
const STROKE_WIDTH = 1.4;

/* -----------------------------------------------------
   MESSAGES
----------------------------------------------------- */

function showMessage(text, type = "info") {
    if (!message) return;

    message.textContent = text;
    message.dataset.type = type;
}

function setImageStatus(text) {
    if (imageStatus) imageStatus.textContent = text;
}

function setDrawingStatus(text) {
    if (drawingStatus) drawingStatus.textContent = text;
}

function setRecordingStatus(text) {
    if (recordingStatus) recordingStatus.textContent = text;
}

/* -----------------------------------------------------
   OPENCV LOADING
----------------------------------------------------- */

function waitForOpenCV() {
    return new Promise((resolve, reject) => {
        const started = Date.now();

        function check() {
            if (typeof cv !== "undefined" && cv.Mat) {
                resolve();
                return;
            }

            if (Date.now() - started > 45000) {
                reject(new Error("OpenCV load nahi hua. Internet check karo."));
                return;
            }

            setTimeout(check, 250);
        }

        check();
    });
}

/* -----------------------------------------------------
   SPEED SLIDER
----------------------------------------------------- */

function createSpeedControl() {
    if (!startDrawingBtn || document.getElementById("pdcSpeedControl")) {
        return;
    }

    const wrapper = document.createElement("div");
    wrapper.id = "pdcSpeedControl";

    wrapper.style.cssText = `
        margin: 15px 0;
        padding: 14px;
        border-radius: 12px;
        background: rgba(255,255,255,0.06);
        color: inherit;
        width: 100%;
        box-sizing: border-box;
    `;

    const top = document.createElement("div");

    top.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
        font-size: 14px;
    `;

    const label = document.createElement("label");
    label.textContent = "Drawing Speed";

    const value = document.createElement("strong");
    value.textContent = "1x";

    const slider = document.createElement("input");

    slider.type = "range";
    slider.min = "1";
    slider.max = "10";
    slider.step = "1";
    slider.value = "1";

    slider.style.cssText = `
        width: 100%;
        cursor: pointer;
        accent-color: #b7f34a;
    `;

    slider.addEventListener("input", () => {
        speed = Number(slider.value);
        value.textContent = `${speed}x`;
    });

    top.appendChild(label);
    top.appendChild(value);

    wrapper.appendChild(top);
    wrapper.appendChild(slider);

    startDrawingBtn.insertAdjacentElement("beforebegin", wrapper);
}

/* -----------------------------------------------------
   SEPARATE CURSOR CANVAS
----------------------------------------------------- */

function createCursorLayer() {
    if (cursorCanvas) return;

    if (!drawingArea) {
        console.error("Drawing area not found.");
        return;
    }

    drawingArea.style.position = "relative";

    cursorCanvas = document.createElement("canvas");
    cursorCanvas.id = "pdcCursorCanvas";

    cursorCanvas.style.cssText = `
        position: absolute;
        pointer-events: none;
        z-index: 5;
        display: none;
    `;

    drawingArea.appendChild(cursorCanvas);
    cursorCtx = cursorCanvas.getContext("2d");
}

function positionCursorLayer() {
    if (!cursorCanvas || !canvas) return;

    cursorCanvas.width = canvas.width;
    cursorCanvas.height = canvas.height;

    cursorCanvas.style.left = `${canvas.offsetLeft}px`;
    cursorCanvas.style.top = `${canvas.offsetTop}px`;

    cursorCanvas.style.width = `${canvas.clientWidth}px`;
    cursorCanvas.style.height = `${canvas.clientHeight}px`;
}

function clearCursor() {
    if (!cursorCtx || !cursorCanvas) return;

    cursorCtx.clearRect(
        0,
        0,
        cursorCanvas.width,
        cursorCanvas.height
    );
}

function showCursor(x, y) {
    if (!cursorCtx || !cursorCanvas) return;

    // Remove the previous cursor completely.
    clearCursor();

    const radius = Math.max(
        5,
        Math.min(canvas.width, canvas.height) / 180
    );

    cursorCtx.save();

    cursorCtx.beginPath();
    cursorCtx.arc(x, y, radius, 0, Math.PI * 2);

    cursorCtx.fillStyle = "#b7f34a";
    cursorCtx.fill();

    cursorCtx.lineWidth = Math.max(2, radius * 0.25);
    cursorCtx.strokeStyle = "#111111";
    cursorCtx.stroke();

    cursorCtx.restore();
}

/* -----------------------------------------------------
   IMAGE UPLOAD
----------------------------------------------------- */

function handleImage(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        showMessage("Please select a valid image.", "error");
        return;
    }

    if (file.size > 30 * 1024 * 1024) {
        showMessage("Image 30 MB se chhoti honi chahiye.", "error");
        return;
    }

    if (imageURL) {
        URL.revokeObjectURL(imageURL);
    }

    imageURL = URL.createObjectURL(file);

    const img = new Image();

    img.onload = () => {
        selectedImage = img;

        imagePreview.src = imageURL;

        if (imagePreviewBox) {
            imagePreviewBox.style.display = "block";
        }

        if (uploadPrompt) {
            uploadPrompt.style.display = "none";
        }

        if (canvasPlaceholder) {
            canvasPlaceholder.style.display = "block";
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        contoursToDraw = [];
        drawingCompleted = false;
        finalVideoBlob = null;

        clearCursor();

        if (cursorCanvas) {
            cursorCanvas.style.display = "none";
        }

        if (downloadDrawingBtn) {
            downloadDrawingBtn.disabled = true;
        }

        if (downloadMP4Btn) {
            downloadMP4Btn.disabled = true;
        }

        const megapixels = (
            img.naturalWidth * img.naturalHeight / 1000000
        ).toFixed(2);

        setImageStatus(
            `${img.naturalWidth} × ${img.naturalHeight} px | ${megapixels} MP`
        );

        setDrawingStatus("READY");

        showMessage("Image successfully uploaded.", "success");

        if (startDrawingBtn) {
            startDrawingBtn.disabled = false;
        }
    };

    img.onerror = () => {
        showMessage("Image load nahi ho paayi.", "error");
    };

    img.src = imageURL;
}

if (imageInput) {
    imageInput.addEventListener("change", event => {
        handleImage(event.target.files[0]);
    });
}

if (uploadBox) {
    uploadBox.addEventListener("click", event => {
        if (event.target.closest("#removeImage")) return;
        imageInput.click();
    });

    uploadBox.addEventListener("dragover", event => {
        event.preventDefault();
        uploadBox.classList.add("dragging");
    });

    uploadBox.addEventListener("dragleave", () => {
        uploadBox.classList.remove("dragging");
    });

    uploadBox.addEventListener("drop", event => {
        event.preventDefault();
        uploadBox.classList.remove("dragging");

        handleImage(event.dataTransfer.files[0]);
    });
}

/* -----------------------------------------------------
   REMOVE IMAGE
----------------------------------------------------- */

function removeImage() {
    if (imageURL) {
        URL.revokeObjectURL(imageURL);
        imageURL = null;
    }

    selectedImage = null;
    contoursToDraw = [];
    finalVideoBlob = null;

    if (imageInput) imageInput.value = "";

    if (imagePreview) {
        imagePreview.removeAttribute("src");
    }

    if (imagePreviewBox) {
        imagePreviewBox.style.display = "none";
    }

    if (uploadPrompt) {
        uploadPrompt.style.display = "block";
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    clearCursor();

    if (cursorCanvas) {
        cursorCanvas.style.display = "none";
    }

    if (startDrawingBtn) startDrawingBtn.disabled = true;
    if (downloadDrawingBtn) downloadDrawingBtn.disabled = true;
    if (downloadMP4Btn) downloadMP4Btn.disabled = true;

    setImageStatus("No image selected");
    setDrawingStatus("WAITING");

    showMessage("Image removed.");
}

if (removeImageBtn) {
    removeImageBtn.addEventListener("click", event => {
        event.stopPropagation();
        removeImage();
    });
}

/* -----------------------------------------------------
   BLACK REGION EXTRACTION
------------------------------------------------------ */

function extractContours(image) {
    // Composite transparent images on white before thresholding so the
    // transparent background is not mistaken for a black filled region.
    const sourceCanvas = document.createElement("canvas");
    sourceCanvas.width = image.naturalWidth;
    sourceCanvas.height = image.naturalHeight;

    const sourceContext = sourceCanvas.getContext("2d");
    sourceContext.fillStyle = "#ffffff";
    sourceContext.fillRect(0, 0, sourceCanvas.width, sourceCanvas.height);
    sourceContext.drawImage(image, 0, 0);

    const source = cv.imread(sourceCanvas);

    const gray = new cv.Mat();
    const blurred = new cv.Mat();
    const binary = new cv.Mat();

    const hierarchy = new cv.Mat();
    const contourVector = new cv.MatVector();

    try {
        cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY);

        cv.GaussianBlur(
            gray,
            blurred,
            new cv.Size(3, 3),
            0,
            0,
            cv.BORDER_DEFAULT
        );

        // Extract dark pixels as filled regions; Canny only returns edges,
        // which is why the earlier drawing could outline but never fill them.
        cv.threshold(
            blurred,
            binary,
            0,
            255,
            cv.THRESH_BINARY_INV + cv.THRESH_OTSU
        );

        cv.findContours(
            binary,
            contourVector,
            hierarchy,
            cv.RETR_TREE,
            cv.CHAIN_APPROX_NONE
        );

        const ringsByContour = [];
        const areasByContour = [];

        for (let i = 0; i < contourVector.size(); i++) {
            const contour = contourVector.get(i);
            const points = [];

            for (let j = 0; j < contour.data32S.length; j += 2) {
                points.push({
                    x: contour.data32S[j],
                    y: contour.data32S[j + 1]
                });
            }

            if (points.length >= 3) {
                const first = points[0];
                const last = points[points.length - 1];

                if (first.x !== last.x || first.y !== last.y) {
                    points.push({ ...first });
                }
            }

            ringsByContour.push(points);
            areasByContour.push(Math.abs(cv.contourArea(contour)));
            contour.delete();
        }

        const extracted = [];
        const hierarchyData = hierarchy.data32S;

        for (let i = 0; i < ringsByContour.length; i++) {
            if (ringsByContour[i].length < 4 || areasByContour[i] < 3) {
                continue;
            }

            // OpenCV alternates foreground regions and holes down the tree.
            let depth = 0;
            let parent = hierarchyData[i * 4 + 3];

            while (parent !== -1) {
                depth++;
                parent = hierarchyData[parent * 4 + 3];
            }

            if (depth % 2 === 1) {
                continue;
            }

            const rings = [ringsByContour[i]];
            let child = hierarchyData[i * 4 + 2];

            while (child !== -1) {
                if (
                    ringsByContour[child].length >= 4 &&
                    areasByContour[child] >= 3
                ) {
                    rings.push(ringsByContour[child]);
                }

                child = hierarchyData[child * 4];
            }

            extracted.push({ rings });
        }

        return extracted;

    } finally {
        source.delete();
        gray.delete();
        blurred.delete();
        binary.delete();

        hierarchy.delete();
        contourVector.delete();
    }
}

/* -----------------------------------------------------
   CANVAS SETUP
----------------------------------------------------- */

function prepareCanvas(image) {
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = STROKE;
    ctx.lineWidth = STROKE_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.imageSmoothingEnabled = true;

    if (canvasPlaceholder) {
        canvasPlaceholder.style.display = "none";
    }

    createCursorLayer();
    positionCursorLayer();

    cursorCanvas.style.display = "block";
    clearCursor();

    if (canvasDimensions) {
        canvasDimensions.textContent =
            `${canvas.width} × ${canvas.height}`;
    }
}

/* -----------------------------------------------------
   DRAW CONTOUR SEGMENT
----------------------------------------------------- */

function drawContourSegment(points, startIndex, endIndex) {
    if (!points || points.length < 2) return;

    ctx.beginPath();

    ctx.moveTo(
        points[startIndex].x,
        points[startIndex].y
    );

    for (let i = startIndex + 1; i <= endIndex; i++) {
        ctx.lineTo(
            points[i].x,
            points[i].y
        );
    }

    ctx.stroke();
}

function fillContourRegion(region) {
    ctx.beginPath();

    for (const ring of region.rings) {
        if (!ring || ring.length < 4) continue;

        ctx.moveTo(ring[0].x, ring[0].y);

        for (let i = 1; i < ring.length - 1; i++) {
            ctx.lineTo(ring[i].x, ring[i].y);
        }

        ctx.closePath();
    }

    ctx.fillStyle = STROKE;
    ctx.fill("evenodd");
}

/* -----------------------------------------------------
   RECORDING
----------------------------------------------------- */

function startRecording() {
    recordedChunks = [];
    finalVideoBlob = null;

    if (!canvas.captureStream || !window.MediaRecorder) {
        recorder = null;
        setRecordingStatus("Video recording unavailable");
        return;
    }

    try {
        const stream = canvas.captureStream(30);

        const supportedTypes = [
            "video/mp4;codecs=h264",
            "video/webm;codecs=vp9",
            "video/webm;codecs=vp8",
            "video/webm"
        ];

        recordingMimeType = supportedTypes.find(type =>
            MediaRecorder.isTypeSupported(type)
        ) || "";

        recorder = recordingMimeType
            ? new MediaRecorder(stream, { mimeType: recordingMimeType })
            : new MediaRecorder(stream);

        recorder.ondataavailable = event => {
            if (event.data && event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        recorder.start(500);

        setRecordingStatus("Recording in progress...");

        if (recordingIcon) {
            recordingIcon.classList.add("recording");
        }

    } catch (error) {
        console.error("Recording error:", error);
        recorder = null;
        setRecordingStatus("Recording could not start");
    }
}

function stopRecording() {
    return new Promise(resolve => {
        if (!recorder || recorder.state === "inactive") {
            resolve(null);
            return;
        }

        recorder.onstop = () => {
            const blob = new Blob(recordedChunks, {
                type: recordingMimeType || "video/webm"
            });

            resolve(blob);
        };

        recorder.stop();
    });
}

/* -----------------------------------------------------
   DOWNLOAD HELPERS
----------------------------------------------------- */

function downloadBlob(blob, filename) {
    if (!blob) return;

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* -----------------------------------------------------
   VIDEO CONVERSION
----------------------------------------------------- */

async function convertToMP4(videoBlob) {
    if (!videoBlob) return;

    if (!window.FFmpeg || !window.FFmpeg.createFFmpeg) {
        finalVideoBlob = videoBlob;

        if (downloadMP4Btn) {
            downloadMP4Btn.disabled = false;
        }

        setRecordingStatus("WebM recording ready");
        if (videoMessage) {
            videoMessage.textContent =
                "MP4 converter unavailable. Download available as WebM.";
        }

        return;
    }

    try {
        setRecordingStatus("Converting video to MP4...");

        const { createFFmpeg, fetchFile } = window.FFmpeg;

        const ffmpeg = createFFmpeg({
            log: false,
            corePath: "https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js"
        });

        await ffmpeg.load();

        ffmpeg.FS(
            "writeFile",
            "input.webm",
            await fetchFile(videoBlob)
        );

        await ffmpeg.run(
            "-i", "input.webm",
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "output.mp4"
        );

        const data = ffmpeg.FS("readFile", "output.mp4");

        finalVideoBlob = new Blob([data.buffer], {
            type: "video/mp4"
        });

        if (downloadMP4Btn) {
            downloadMP4Btn.disabled = false;
        }

        setRecordingStatus("MP4 video ready");

        if (videoMessage) {
            videoMessage.textContent =
                "Your MP4 video is ready to download.";
        }

        ffmpeg.exit();

    } catch (error) {
        console.error("MP4 conversion error:", error);

        finalVideoBlob = videoBlob;

        if (downloadMP4Btn) {
            downloadMP4Btn.disabled = false;
        }

        setRecordingStatus("WebM video ready");

        if (videoMessage) {
            videoMessage.textContent =
                "MP4 conversion failed. You can download the WebM video.";
        }
    }
}

/* -----------------------------------------------------
   ANIMATION
----------------------------------------------------- */

function animateDrawing() {
    if (!drawing) return;

    const pointsPerFrame = speed * 40;
    let pointsRemaining = pointsPerFrame;

    while (
        pointsRemaining > 0 &&
        currentContourIndex < contoursToDraw.length
    ) {
        const region = contoursToDraw[currentContourIndex];
        const contour = region.rings[currentRingIndex];
        const lastIndex = contour.length - 1;

        const available = lastIndex - currentPointIndex;

        if (available <= 0) {
            currentRingIndex++;
            currentPointIndex = 0;

            if (currentRingIndex >= region.rings.length) {
                fillContourRegion(region);
                currentContourIndex++;
                currentRingIndex = 0;
            }

            continue;
        }

        const count = Math.min(pointsRemaining, available);
        const nextIndex = currentPointIndex + count;

        drawContourSegment(
            contour,
            currentPointIndex,
            nextIndex
        );

        const lastPoint = contour[nextIndex];

        // Cursor is drawn ONLY on the separate transparent layer.
        showCursor(lastPoint.x, lastPoint.y);

        currentPointIndex = nextIndex;
        pointsRemaining -= count;

        if (currentPointIndex >= lastIndex) {
            currentRingIndex++;
            currentPointIndex = 0;

            if (currentRingIndex >= region.rings.length) {
                fillContourRegion(region);
                currentContourIndex++;
                currentRingIndex = 0;
            }
        }
    }

    const progress = Math.min(
        100,
        Math.round(
            currentContourIndex /
            Math.max(1, contoursToDraw.length) * 100
        )
    );

    setDrawingStatus(`DRAWING ${progress}%`);

    if (currentContourIndex < contoursToDraw.length) {
        animationFrame = requestAnimationFrame(animateDrawing);
    } else {
        finishDrawing();
    }
}

/* -----------------------------------------------------
   FINISH DRAWING
----------------------------------------------------- */

async function finishDrawing() {
    drawing = false;
    drawingCompleted = true;

    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }

    // Remove cursor completely after drawing.
    clearCursor();

    if (cursorCanvas) {
        cursorCanvas.style.display = "none";
    }

    setDrawingStatus("COMPLETED 100%");

    showMessage("Filled drawing completed!", "success");

    if (downloadDrawingBtn) {
        downloadDrawingBtn.disabled = false;
    }

    setRecordingStatus("Finalizing video...");

    const videoBlob = await stopRecording();

    if (recordingIcon) {
        recordingIcon.classList.remove("recording");
    }

    if (videoBlob) {
        await convertToMP4(videoBlob);
    }

    if (startDrawingBtn) {
        startDrawingBtn.disabled = false;
    }
}

/* -----------------------------------------------------
   START DRAWING
----------------------------------------------------- */

async function startDrawing() {
    if (!selectedImage) {
        showMessage("Pehle image upload karo.", "error");
        return;
    }

    if (drawing) return;

    try {
        startDrawingBtn.disabled = true;

        showMessage("OpenCV loading...");
        setDrawingStatus("PREPARING");

        await waitForOpenCV();

        prepareCanvas(selectedImage);

        showMessage("Detecting image contours...");
        setDrawingStatus("DETECTING EDGES");

        contoursToDraw = extractContours(selectedImage);

        if (!contoursToDraw.length) {
            throw new Error("Image mein contours detect nahi hue.");
        }

        currentContourIndex = 0;
        currentRingIndex = 0;
        currentPointIndex = 0;

        drawing = true;
        drawingCompleted = false;

        setDrawingStatus(
            `${contoursToDraw.length} CONTOURS FOUND`
        );

        showMessage(
            `${contoursToDraw.length} black regions detected. Drawing started!`,
            "success"
        );

        startRecording();

        animationFrame = requestAnimationFrame(animateDrawing);

    } catch (error) {
        console.error(error);

        drawing = false;

        showMessage(
            error.message || "Drawing start nahi ho paayi.",
            "error"
        );

        setDrawingStatus("ERROR");

        if (startDrawingBtn) {
            startDrawingBtn.disabled = false;
        }

        clearCursor();

        if (cursorCanvas) {
            cursorCanvas.style.display = "none";
        }
    }
}

if (startDrawingBtn) {
    startDrawingBtn.addEventListener("click", startDrawing);
}

/* -----------------------------------------------------
   PNG DOWNLOAD
----------------------------------------------------- */

function downloadDrawing() {
    if (!drawingCompleted) {
        showMessage("Pehle drawing complete hone do.", "error");
        return;
    }

    canvas.toBlob(blob => {
        if (!blob) {
            showMessage("PNG export nahi ho paaya.", "error");
            return;
        }

        downloadBlob(
            blob,
            "PDC_Exact_Contour_Drawing.png"
        );

        showMessage("High-resolution PNG downloaded!", "success");

    }, "image/png");
}

if (downloadDrawingBtn) {
    downloadDrawingBtn.addEventListener("click", downloadDrawing);
}

/* -----------------------------------------------------
   VIDEO DOWNLOAD BUTTON
----------------------------------------------------- */

if (downloadMP4Btn) {
    downloadMP4Btn.addEventListener("click", () => {
        if (!finalVideoBlob) return;

        const isMP4 = finalVideoBlob.type === "video/mp4";

        downloadBlob(
            finalVideoBlob,
            isMP4
                ? "PDC_Live_Drawing.mp4"
                : "PDC_Live_Drawing.webm"
        );
    });
}

/* -----------------------------------------------------
   INITIALIZE
----------------------------------------------------- */

createSpeedControl();
createCursorLayer();

if (startDrawingBtn) {
    startDrawingBtn.disabled = true;
}

if (downloadDrawingBtn) {
    downloadDrawingBtn.disabled = true;
}

if (downloadMP4Btn) {
    downloadMP4Btn.disabled = true;
}

setImageStatus("No image selected");
setDrawingStatus("WAITING");

setRecordingStatus("Recording will start automatically");

showMessage("Upload an image to begin exact contour tracing.");
