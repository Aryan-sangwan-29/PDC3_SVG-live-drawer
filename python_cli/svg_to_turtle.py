
import turtle
import xml.etree.ElementTree as ET
from svgpathtools import parse_path


def draw_svg_with_turtle(svg_path):

    tree = ET.parse(svg_path)
    root = tree.getroot()

    viewbox = root.attrib.get("viewBox")

    if not viewbox:
        raise ValueError("SVG viewBox missing!")

    x_min, y_min, width, height = map(
        float, viewbox.replace(",", " ").split()
    )

    screen = turtle.Screen()
    screen.setup(1000, 800)
    screen.bgcolor("white")
    screen.title("PDC Project - Live Drawing")

    pen = turtle.Turtle()
    pen.shape("classic")
    pen.color("black")
    pen.pensize(2)
    pen.speed(0)

    margin = 50

    scale = min(
        (900 - 2 * margin) / width,
        (700 - 2 * margin) / height
    )

    def convert_coordinates(x, y):

        tx = (x - x_min - width / 2) * scale
        ty = (height / 2 - (y - y_min)) * scale

        return tx, ty

    paths = root.findall(
        ".//{http://www.w3.org/2000/svg}path"
    )

    if not paths:
        paths = root.findall(".//path")

    print("Total paths:", len(paths))

    # Fast screen updates with visible drawing
    screen.tracer(0)

    counter = 0

    def split_subpaths(path):
        subpaths = []
        current = []
        previous_end = None

        for segment in path:
            if (
                previous_end is None
                or abs(segment.start - previous_end) > 1e-6
            ):
                if len(current) >= 3:
                    subpaths.append(current)
                current = [segment.start]

            steps = 1 if segment.__class__.__name__ == "Line" else 70
            current.extend(
                segment.point(i / steps)
                for i in range(1, steps + 1)
            )
            previous_end = segment.end

        if len(current) >= 3:
            subpaths.append(current)

        return subpaths

    def draw_filled_path(element, path):
        nonlocal counter

        fill = element.attrib.get("fill", "none")
        if fill.lower() in ("none", "transparent"):
            return False

        subpaths = split_subpaths(path)
        for index, points in enumerate(subpaths):
            # In the converter's even-odd path, subpath 0 is the black
            # region and later subpaths are its white holes.
            pen.fillcolor(fill if index % 2 == 0 else "white")

            start = convert_coordinates(
                points[0].real,
                points[0].imag
            )
            pen.penup()
            pen.goto(*start)
            pen.begin_fill()
            pen.pendown()

            for point in points[1:]:
                pen.goto(*convert_coordinates(point.real, point.imag))
                counter += 1
                if counter % 10 == 0:
                    screen.update()

            pen.goto(*start)
            pen.end_fill()

        return True

    for element in paths:

        path_data = element.attrib.get("d")

        if not path_data:
            continue

        path = parse_path(path_data)

        if draw_filled_path(element, path):
            continue

        for segment in path:

            # Fewer points = faster drawing
            steps = 70

            for i in range(steps + 1):

                t = i / steps
                point = segment.point(t)

                x, y = convert_coordinates(
                    point.real,
                    point.imag
                )

                if i == 0:
                    pen.penup()
                    pen.goto(x, y)
                    pen.pendown()
                else:
                    pen.goto(x, y)

                counter += 1

                # Update screen after every 10 movements
                if counter % 10 == 0:
                    screen.update()

    screen.update()

    pen.penup()
    pen.hideturtle()

    print("Drawing completed!")

    turtle.done()


if __name__ == "__main__":
    draw_svg_with_turtle("output_svg/test.svg")
