# PDC – Image Processing and Drawing Project

## Problem Statement

Creating clean, reproducible SVG drawings from raster images and animating or inspecting them interactively usually requires switching between disconnected scripts, manual vectorization tools, and browser canvases. `PDC3_SVG-live-drawer-main` bridges a Python CLI conversion/Turtle playback workflow with a browser-based SVG live drawer.

## Live Demo

https://pdc3svg-live-drawer-5buf.vercel.app/

## Solution

The project pairs a browser frontend (`index.html`, `style.css`, `script.js`) for interactive SVG rendering/drawing with a `python_cli` pipeline (`image_to_svg.py`, `svg_to_turtle.py`, `main.py`) that converts input raster images (such as `input_images/image.png`) into SVG and replays them via Python's Turtle graphics.

## Project Structure

```text
PDC3_SVG-live-drawer/
│── python_src/
│   ├── index.html
|   ├---style.css
│   |___script.js
│
├── python_src/
│   ├── main.py
│   ├── image_to_svg.py
│   ├── svg_to_turtle.py
│   ├── requirements.txt
│   ├── input_images/
│   └── output_svg/
│
└── .vscode/
```

## Tech Stack

- HTML5, CSS3, Vanilla JavaScript
- Python 3 (CLI & Turtle graphics)
- VS Code workspace configuration (`.vscode/settings.json`)

## Requirements

- Python 3
- A modern web browser
- Internet connection for browser resources loaded through external CDNs
- Required Python libraries listed in `python_cli/requirements.txt`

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
