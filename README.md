# PDC_DEMO_PROJECT
# PDC – Image Processing and Drawing Project

This project is based on image processing and contour detection using OpenCV. It includes a web application and a Python-based application that allow users to process images and convert them into drawings.

The web application uses HTML, CSS, JavaScript and OpenCV.js, while the Python application handles image processing, SVG generation and Turtle Graphics.

## Features

### Web Application
- Upload and preview images.
- Process images using OpenCV.js.
- Detect contours and display them on a canvas.
- View the drawing process in the browser.
- Download the final drawing as a PNG.
- Record the drawing process as a video.
- MP4 conversion support where available.

### Python Application
- Process images using OpenCV.
- Convert images into SVG files.
- Generate vector paths from images.
- Read and process SVG paths.
- Draw SVG paths using Python Turtle Graphics.

## Technologies Used

- Python
- OpenCV and OpenCV.js
- HTML5
- CSS3
- JavaScript
- NumPy
- Pillow
- svgwrite
- svgpathtools
- Turtle Graphics

## Project Structure

```text
PDC_DEMO_PROJECT/
│
├── index.html
├── style.css
├── script.js
│
├── main.py
├── image_to_svg.py
├── svg_to_turtle.py
│
├── requirements.txt
├── README.md
│
├── input_images/
├── output_svg/
│
└── .vscode/
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Aryan-sangwan-29/PDC_DEMO_PROJECT.git
```

### 2. Open the project folder

```bash
cd PDC_DEMO_PROJECT
```

### 3. Create a virtual environment

```bash
python3 -m venv .venv
```

### 4. Activate the environment

**macOS / Linux**
```bash
source .venv/bin/activate
```

**Windows**
```bash
.venv\Scripts\activate
```

### 5. Install the required libraries

```bash
pip install -r requirements.txt
```

## Running the Project

### Web Application

Start the local server:

```bash
python3 -m http.server 8000
```

Open the following address in your browser:

```text
http://localhost:8000
```

### Python Application

Run the main Python file:

```bash
python main.py
```

Place the input image in the `input_images` folder before running the Python workflow.

## Requirements

- Python 3
- A modern web browser
- Internet connection for browser resources loaded through external CDNs
- Required Python libraries listed in `requirements.txt`

## Author

**Aryan Sangwan**

GitHub: [Aryan-sangwan-29](https://github.com/Aryan-sangwan-29)

Repository: [PDC_DEMO_PROJECT](https://github.com/Aryan-sangwan-29/PDC_DEMO_PROJECT)
