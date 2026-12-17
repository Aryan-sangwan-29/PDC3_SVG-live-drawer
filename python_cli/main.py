
from image_to_svg import convert_image_to_svg
from svg_to_turtle import draw_svg_with_turtle

import os

# Input and output paths
input_image = "input_images/image.png"
output_svg = "output_svg/test.svg"


def main():

    print("==============================")
    print("       PDC PROJECT")
    print("   LIVE SVG DRAWING SYSTEM")
    print("==============================")

    # Step 1: Convert image into SVG
    print("\nConverting image to SVG...")

    convert_image_to_svg(
        input_image,
        output_svg
    )

    print("\nSVG Conversion Completed!")

    # Step 2: Start Turtle drawing
    print("\nStarting Live Turtle Drawing...")

    draw_svg_with_turtle(output_svg)


if __name__ == "__main__":
    main()
