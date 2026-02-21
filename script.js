document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('drawing-board');
    const ctx = canvas.getContext('2d');

    // Toolbar elements
    const toolButtons = document.querySelectorAll('.tool-button');
    const clearBtn = document.getElementById('clear-btn');
    const saveBtn = document.getElementById('save-btn');
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    const colorPicker = document.getElementById('color-picker');
    const fillColorPicker = document.getElementById('fill-color-picker');
    const penSizeInput = document.getElementById('pen-size');
    const penSizeValueSpan = document.getElementById('pen-size-value');

    // Text input elements
    const textInputContainer = document.getElementById('text-input-container');
    const textInput = document.getElementById('text-input');
    const addTextBtn = document.getElementById('add-text-btn');

    // Canvas dimensions relative to window size
    const setCanvasDimensions = () => {
        canvas.width = window.innerWidth * 0.65; // Adjust based on sidebar width
        canvas.height = window.innerHeight * 0.8;
    };

    setCanvasDimensions();

    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;
    let activeTool = 'pen'; // Default tool
    let drawingHistory = [];
    let historyIndex = -1;
    let currentFillColor = fillColorPicker.value;

    // For shape tools
    let startX = 0;
    let startY = 0;
    let snapshot; // To store canvas state before drawing a shape

    // Default drawing properties
    ctx.strokeStyle = colorPicker.value;
    ctx.lineWidth = penSizeInput.value;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Update pen size display
    penSizeInput.addEventListener('input', (e) => {
        ctx.lineWidth = e.target.value;
        penSizeValueSpan.textContent = e.target.value;
    });

    // Update stroke color
    colorPicker.addEventListener('input', (e) => {
        ctx.strokeStyle = e.target.value;
    });

    // Update fill color
    fillColorPicker.addEventListener('input', (e) => {
        currentFillColor = e.target.value;
    });

    // Save canvas state for undo/redo
    const saveDrawingState = () => {
        historyIndex++;
        if (historyIndex < drawingHistory.length) {
            drawingHistory.splice(historyIndex);
        }
        drawingHistory.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    };

    // Restore canvas state
    const restoreDrawingState = () => {
        if (historyIndex >= 0) {
            ctx.putImageData(drawingHistory[historyIndex], 0, 0);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    };

    // Initial save of blank canvas
    saveDrawingState();

    // Tool activation
    toolButtons.forEach(button => {
        button.addEventListener('click', () => {
            toolButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            activeTool = button.id.replace('tool-', '');
            
            // Hide text input when other tools are selected
            textInputContainer.classList.remove('active');

            // Reset composite operation for normal drawing
            ctx.globalCompositeOperation = 'source-over';
        });
    });

    // Drawing functions
    const drawLine = (e) => {
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(e.offsetX, e.offsetY);
        ctx.stroke();
        [lastX, lastY] = [e.offsetX, e.offsetY];
    };

    const drawRectangle = (e) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear previous snapshot
        ctx.putImageData(snapshot, 0, 0); // Restore snapshot

        const width = e.offsetX - startX;
        const height = e.offsetY - startY;

        ctx.beginPath();
        ctx.rect(startX, startY, width, height);
        ctx.stroke();
        ctx.fillStyle = currentFillColor;
        ctx.fill();
    };

    const drawCircle = (e) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.putImageData(snapshot, 0, 0);

        const radiusX = Math.abs(e.offsetX - startX) / 2;
        const radiusY = Math.abs(e.offsetY - startY) / 2;
        const centerX = startX + (e.offsetX - startX) / 2;
        const centerY = startY + (e.offsetY - startY) / 2;
        
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = currentFillColor;
        ctx.fill();
    };

    // Canvas Mouse Events
    canvas.addEventListener('mousedown', (e) => {
        isDrawing = true;
        [lastX, lastY] = [e.offsetX, e.offsetY];
        startX = e.offsetX;
        startY = e.offsetY;

        if (activeTool === 'pen' || activeTool === 'eraser') {
            saveDrawingState(); // Save state before freehand drawing
        } else if (activeTool === 'line' || activeTool === 'rectangle' || activeTool === 'circle') {
            snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        if (!isDrawing) return;

        if (activeTool === 'pen') {
            drawLine(e);
        } else if (activeTool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
            drawLine(e);
            ctx.globalCompositeOperation = 'source-over'; // Reset after drawing segment
        } else if (activeTool === 'line') {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.putImageData(snapshot, 0, 0);
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(e.offsetX, e.offsetY);
            ctx.stroke();
        } else if (activeTool === 'rectangle') {
            drawRectangle(e);
        } else if (activeTool === 'circle') {
            drawCircle(e);
        }
    });

    canvas.addEventListener('mouseup', (e) => {
        isDrawing = false;
        if (activeTool === 'line' || activeTool === 'rectangle' || activeTool === 'circle') {
            // Finalize shape after mouse up
            if (activeTool === 'line') {
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(e.offsetX, e.offsetY);
                ctx.stroke();
            } else if (activeTool === 'rectangle') {
                drawRectangle(e);
            } else if (activeTool === 'circle') {
                drawCircle(e);
            }
            saveDrawingState(); // Save state after shape is drawn
        }
    });

    canvas.addEventListener('mouseout', () => isDrawing = false);

    // Toolbar Action Buttons
    clearBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear the canvas?')) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            saveDrawingState(); // Save blank state
            historyIndex = 0; // Reset history
            drawingHistory = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
        }
    });

    undoBtn.addEventListener('click', () => {
        if (historyIndex > 0) {
            historyIndex--;
            restoreDrawingState();
        }
    });

    redoBtn.addEventListener('click', () => {
        if (historyIndex < drawingHistory.length - 1) {
            historyIndex++;
            restoreDrawingState();
        }
    });

    saveBtn.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = 'my-drawing.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    });

    // Fill tool
    document.getElementById('tool-fill').addEventListener('click', () => {
        saveDrawingState();
        ctx.fillStyle = currentFillColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    });

    // Text tool
    document.getElementById('tool-text').addEventListener('click', () => {
        textInputContainer.classList.add('active');
        textInputContainer.style.left = `${canvas.offsetLeft + canvas.width / 2 - textInputContainer.offsetWidth / 2}px`;
        textInputContainer.style.top = `${canvas.offsetTop + canvas.height / 2 - textInputContainer.offsetHeight / 2}px`;
        textInput.focus();
    });

    addTextBtn.addEventListener('click', () => {
        const text = textInput.value;
        if (text.trim() !== '') {
            saveDrawingState();
            ctx.fillStyle = colorPicker.value;
            ctx.font = `${penSizeInput.value * 2}px Poppins`; // Adjust font size
            ctx.fillText(text, lastX, lastY); // Use last mouse position or center it
            textInput.value = '';
            textInputContainer.classList.remove('active');
        }
    });

    // Positioning text input at mouse click
    canvas.addEventListener('click', (e) => {
        if (activeTool === 'text' && textInputContainer.classList.contains('active')) {
            // Position the text input container where the user clicked
            textInputContainer.style.left = `${e.clientX - textInputContainer.offsetWidth / 2}px`;
            textInputContainer.style.top = `${e.clientY - textInputContainer.offsetHeight / 2}px`;
            [lastX, lastY] = [e.offsetX, e.offsetY]; // Store position for text drawing
        }
    });


    // Responsive Canvas Resizing
    window.addEventListener('resize', () => {
        const previousWidth = canvas.width;
        const previousHeight = canvas.height;

        // Create a temporary canvas to hold the current drawing
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = previousWidth;
        tempCanvas.height = previousHeight;
        tempCtx.drawImage(canvas, 0, 0);

        setCanvasDimensions(); // Update canvas dimensions

        // Draw the content from the temporary canvas to the resized main canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);

        // Restore drawing properties
        ctx.strokeStyle = colorPicker.value;
        ctx.lineWidth = penSizeInput.value;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    });
});