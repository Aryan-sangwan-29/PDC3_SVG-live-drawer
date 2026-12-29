# PDC – Image Processing and Drawing Project

This project is based on image processing and contour detection using OpenCV. It includes a web application and a Python-based application that allow users to process images and convert them into drawings.

The web application uses HTML, CSS, JavaScript and OpenCV.js, while the Python application handles image processing, SVG generation and Turtle Graphics.

**Live Demo:** [https://pdc3svg-live-drawer.vercel.app](https://pdc3svg-live-drawer.vercel.app)  
**Repository:** [Aryan-sangwan-29/PDC3_SVG-live-drawer](https://github.com/Aryan-sangwan-29/PDC3_SVG-live-drawer)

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
PDC3_SVG-live-drawer/
│
├── index.html
├── style.css
├── script.js
├── README.md
│
├── python_cli/
│   ├── main.py
│   ├── image_to_svg.py
│   ├── svg_to_turtle.py
│   ├── requirements.txt
│   ├── input_images/
│   └── output_svg/
│
└── .vscode/
```

## Requirements

- Python 3
- A modern web browser
- Internet connection for browser resources loaded through external CDNs
- Required Python libraries listed in `python_cli/requirements.txt`

