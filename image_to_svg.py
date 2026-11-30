
import cv2
import svgwrite
import numpy as np
import os


def convert_image_to_svg(image_path, output_path):

    print("Loading image...")

    image = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)

    if image is None:
        raise ValueError("Unable to load image!")

    height, width = image.shape

    print(f"Image resolution: {width} x {height}")

    # =====================================
    # 1. CONTRAST ENHANCEMENT
    # =====================================

    clahe = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8)
    )

    enhanced = clahe.apply(image)

    # =====================================
    # 2. LIGHT DENOISING
    # =====================================

    smooth = cv2.bilateralFilter(
        enhanced,
        5,
        25,
        25
    )

    # =====================================
    # 3. BLACK REGION EXTRACTION
    # =====================================

    _, binary = cv2.threshold(
        smooth,
        0,
        255,
        cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU
    )

    # =====================================
    # 4. REMOVE TINY NOISE
    # =====================================

    count, labels, stats, _ = (
        cv2.connectedComponentsWithStats(
            binary,
            connectivity=8
        )
    )

    cleaned = np.zeros_like(binary)

    for i in range(1, count):

        area = stats[i, cv2.CC_STAT_AREA]

        if area >= 3:
            cleaned[labels == i] = 255

    # =====================================
    # 5. FIND CONTOURS WITH HIERARCHY
    # =====================================

    contours, hierarchy = cv2.findContours(
        cleaned,
        cv2.RETR_TREE,
        cv2.CHAIN_APPROX_NONE
    )

    print("Contours detected:", len(contours))

    # =====================================
    # 6. CREATE SVG
    # =====================================

    dwg = svgwrite.Drawing(
        output_path,
        size=(width, height),
        viewBox=f"0 0 {width} {height}",
        profile="full"
    )

    dwg.attribs["preserveAspectRatio"] = (
        "xMidYMid meet"
    )

    # White background
    dwg.add(
        dwg.rect(
            insert=(0, 0),
            size=(width, height),
            fill="white"
        )
    )

    # =====================================
    # 7. CREATE FILLED VECTOR PATHS
    # =====================================

    if hierarchy is not None:

        hierarchy = hierarchy[0]

        def contour_to_path(contour):
            if len(contour) < 3:
                return None

            approx = cv2.approxPolyDP(
                contour,
                0.25,
                True
            )
            points = approx.reshape(-1, 2)

            if len(points) < 3:
                return None

            commands = [f"M {points[0][0]} {points[0][1]}"]
            commands.extend(
                f"L {x} {y}"
                for x, y in points[1:]
            )
            commands.append("Z")
            return " ".join(commands)

        for index, contour in enumerate(contours):

            area = abs(cv2.contourArea(contour))

            if area < 3:
                continue

            # Even-depth contours are black regions; odd-depth contours
            # are holes. Put each region and its direct holes in one path.
            depth = 0
            parent = hierarchy[index][3]
            while parent != -1:
                depth += 1
                parent = hierarchy[parent][3]

            if depth % 2 == 1:
                continue

            path_data = contour_to_path(contour)
            if path_data is None:
                continue

            child = hierarchy[index][2]

            while child != -1:
                hole_path = contour_to_path(contours[child])
                if hole_path is not None:
                    path_data += f" {hole_path}"

                child = hierarchy[child][0]

            dwg.add(
                dwg.path(
                    d=path_data,
                    fill="#000000",
                    stroke="none",
                    fill_rule="evenodd"
                )
            )

    # =====================================
    # 8. SAVE SVG
    # =====================================

    os.makedirs(
        os.path.dirname(
            os.path.abspath(output_path)
        ),
        exist_ok=True
    )

    dwg.save()

    print("\nSVG successfully generated!")
    print("Output:", output_path)

    return output_path


# =====================================
# MAIN
# =====================================

if __name__ == "__main__":

    input_path = input(
        "Enter image path: "
    ).strip().strip('"')

    output_path = input(
        "Enter SVG output path: "
    ).strip().strip('"')

    convert_image_to_svg(
        input_path,
        output_path
    )
