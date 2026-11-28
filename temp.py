import math
import os
import sys
from PyQt6 import QtCore, QtGui, QtWidgets


def _init(size: int = 1024) -> tuple[QtGui.QPixmap, QtGui.QPainter]:
    pixmap = QtGui.QPixmap(size, size)
    pixmap.fill(QtCore.Qt.GlobalColor.transparent)
    painter = QtGui.QPainter(pixmap)
    painter.setRenderHint(QtGui.QPainter.RenderHint.Antialiasing, True)
    painter.setRenderHint(QtGui.QPainter.RenderHint.SmoothPixmapTransform, True)
    painter.scale(size / 512.0, size / 512.0)
    return pixmap, painter


def _export(
    pixmap: QtGui.QPixmap, out_dir: str, name: str, size: int = 1024
) -> None:
    png_path = os.path.join(out_dir, f"{name}.png")
    pixmap.save(png_path, "PNG", 100)

    preview = QtGui.QPixmap(size, size)
    preview.fill(QtCore.Qt.GlobalColor.transparent)
    p = QtGui.QPainter(preview)
    p.setRenderHint(QtGui.QPainter.RenderHint.Antialiasing, True)
    clip = QtGui.QPainterPath()
    clip.addEllipse(0.0, 0.0, float(size), float(size))
    p.setClipPath(clip)
    p.drawPixmap(0, 0, pixmap)
    p.end()

    prev_path = os.path.join(out_dir, f"{name}_preview.png")
    preview.save(prev_path, "PNG", 100)
    print(f"Generated {png_path}")


# 1. Isometric Tensor Cube
def icon_01_quantum_cube(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#0b0f17"))
    cx, cy, r = 256.0, 256.0, 152.0
    pts = [
        QtCore.QPointF(
            cx + r * math.cos(math.radians(-90 + i * 60)),
            cy + r * math.sin(math.radians(-90 + i * 60)),
        )
        for i in range(6)
    ]
    c = QtCore.QPointF(cx, cy)

    faces = [
        ([c, pts[5], pts[0], pts[1]], "#10b981"),
        ([c, pts[3], pts[4], pts[5]], "#0ea5e9"),
        ([c, pts[1], pts[2], pts[3]], "#8b5cf6"),
    ]
    for poly, col in faces:
        path = QtGui.QPainterPath()
        path.moveTo(poly[0])
        for pt in poly[1:]:
            path.lineTo(pt)
        path.closeSubpath()
        p.fillPath(path, QtGui.QColor(col))

    p.setPen(
        QtGui.QPen(
            QtGui.QColor("#0b0f17"),
            14.0,
            QtCore.Qt.PenStyle.SolidLine,
            QtCore.Qt.PenCapStyle.RoundCap,
        )
    )
    for idx in (1, 3, 5):
        p.drawLine(c, pts[idx])
    p.end()
    _export(pm, out_dir, "01_quantum_cube")


# 2. Solar Eclipse Ring (HF Amber Gold + Coral)
def icon_02_solar_eclipse(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#0d0e12"))
    grad = QtGui.QLinearGradient(110.0, 110.0, 402.0, 402.0)
    grad.setColorAt(0.0, QtGui.QColor("#fbbf24"))
    grad.setColorAt(0.5, QtGui.QColor("#f97316"))
    grad.setColorAt(1.0, QtGui.QColor("#ef4444"))
    p.setPen(QtGui.QPen(QtGui.QBrush(grad), 36.0))
    p.setBrush(QtGui.QColor("#161822"))
    p.drawEllipse(QtCore.QPointF(256.0, 256.0), 128.0, 128.0)

    # Accent dot
    p.setPen(QtCore.Qt.PenStyle.NoPen)
    p.setBrush(QtGui.QColor("#fbbf24"))
    p.drawEllipse(QtCore.QPointF(256.0, 256.0), 34.0, 34.0)
    p.end()
    _export(pm, out_dir, "02_solar_eclipse")


# 3. Split Delta Prism (Cyan & Indigo)
def icon_03_prism_triangle(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#090d16"))
    top = QtCore.QPointF(256.0, 110.0)
    left = QtCore.QPointF(116.0, 366.0)
    right = QtCore.QPointF(396.0, 366.0)
    mid_bottom = QtCore.QPointF(256.0, 366.0)

    p1 = QtGui.QPainterPath()
    p1.moveTo(top)
    p1.lineTo(left)
    p1.lineTo(mid_bottom)
    p1.closeSubpath()
    p.fillPath(p1, QtGui.QColor("#38bdf8"))

    p2 = QtGui.QPainterPath()
    p2.moveTo(top)
    p2.lineTo(mid_bottom)
    p2.lineTo(right)
    p2.closeSubpath()
    p.fillPath(p2, QtGui.QColor("#6366f1"))

    p.setPen(QtGui.QPen(QtGui.QColor("#090d16"), 12.0))
    p.drawLine(top, mid_bottom)
    p.end()
    _export(pm, out_dir, "03_prism_triangle")


# 4. Neural 4-Point Spark
def icon_04_neural_star(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#081014"))
    p.setPen(QtGui.QPen(QtGui.QColor("#10b981"), 26.0))
    p.setBrush(QtCore.Qt.BrushStyle.NoBrush)
    p.drawEllipse(QtCore.QPointF(256.0, 256.0), 152.0, 152.0)

    cx, cy = 256.0, 256.0
    star = QtGui.QPainterPath()
    star.moveTo(cx, 152.0)
    star.quadTo(cx, cy, 360.0, cy)
    star.quadTo(cx, cy, cx, 360.0)
    star.quadTo(cx, cy, 152.0, cy)
    star.quadTo(cx, cy, cx, 152.0)
    star.closeSubpath()
    p.fillPath(star, QtGui.QColor("#f8fafc"))
    p.end()
    _export(pm, out_dir, "04_neural_star")


# 5. Bold 2x2 Quantization Bit Grid
def icon_05_bit_grid_2x2(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#111318"))
    tiles = [
        (132.0, 132.0, "#f59e0b"),  # Top-left: HF Gold (BF16)
        (268.0, 132.0, "#10b981"),  # Top-right: Emerald (W4)
        (132.0, 268.0, "#0ea5e9"),  # Bottom-left: Cyan (W4)
        (268.0, 268.0, "#334155"),  # Bottom-right: Slate
    ]
    for x, y, col in tiles:
        path = QtGui.QPainterPath()
        path.addRoundedRect(x, y, 112.0, 112.0, 24.0, 24.0)
        p.fillPath(path, QtGui.QColor(col))
    p.end()
    _export(pm, out_dir, "05_bit_grid_2x2")


# 6. Hexagon Core with Lightning Cut
def icon_06_hexagon_bolt(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#0b0f17"))
    cx, cy, r = 256.0, 256.0, 156.0
    hex_path = QtGui.QPainterPath()
    for i in range(6):
        ang = math.radians(30 + i * 60)
        pt = QtCore.QPointF(cx + r * math.cos(ang), cy + r * math.sin(ang))
        hex_path.moveTo(pt) if i == 0 else hex_path.lineTo(pt)
    hex_path.closeSubpath()
    p.fillPath(hex_path, QtGui.QColor("#1e293b"))

    bolt = QtGui.QPainterPath()
    pts = [
        QtCore.QPointF(274.0, 148.0),
        QtCore.QPointF(196.0, 268.0),
        QtCore.QPointF(250.0, 268.0),
        QtCore.QPointF(234.0, 364.0),
        QtCore.QPointF(316.0, 244.0),
        QtCore.QPointF(262.0, 244.0),
    ]
    bolt.moveTo(pts[0])
    for pt in pts[1:]:
        bolt.lineTo(pt)
    bolt.closeSubpath()
    p.fillPath(bolt, QtGui.QColor("#facc15"))
    p.end()
    _export(pm, out_dir, "06_hexagon_bolt")


# 7. Heavy Telemetry Wave Pulse
def icon_07_wave_pulse(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#0a0c10"))
    p.setPen(QtGui.QPen(QtGui.QColor("#1e293b"), 24.0))
    p.setBrush(QtCore.Qt.BrushStyle.NoBrush)
    p.drawEllipse(QtCore.QPointF(256.0, 256.0), 156.0, 156.0)

    wave = QtGui.QPainterPath()
    pts = [
        (132.0, 256.0),
        (184.0, 256.0),
        (216.0, 172.0),
        (256.0, 340.0),
        (296.0, 196.0),
        (328.0, 256.0),
        (380.0, 256.0),
    ]
    wave.moveTo(*pts[0])
    for pt in pts[1:]:
        wave.lineTo(*pt)

    grad = QtGui.QLinearGradient(132.0, 0.0, 380.0, 0.0)
    grad.setColorAt(0.0, QtGui.QColor("#38bdf8"))
    grad.setColorAt(1.0, QtGui.QColor("#34d399"))
    p.setPen(
        QtGui.QPen(
            QtGui.QBrush(grad),
            24.0,
            QtCore.Qt.PenStyle.SolidLine,
            QtCore.Qt.PenCapStyle.RoundCap,
            QtCore.Qt.PenJoinStyle.RoundJoin,
        )
    )
    p.drawPath(wave)
    p.end()
    _export(pm, out_dir, "07_wave_pulse")


# 8. Dual Orbital Arcs + Solid Nucleus
def icon_08_orbit_core(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#090d16"))
    rect = QtCore.QRectF(108.0, 108.0, 296.0, 296.0)

    p.setBrush(QtCore.Qt.BrushStyle.NoBrush)
    p.setPen(
        QtGui.QPen(
            QtGui.QColor("#38bdf8"),
            26.0,
            QtCore.Qt.PenStyle.SolidLine,
            QtCore.Qt.PenCapStyle.RoundCap,
        )
    )
    p.drawArc(rect, 35 * 16, 115 * 16)

    p.setPen(
        QtGui.QPen(
            QtGui.QColor("#a855f7"),
            26.0,
            QtCore.Qt.PenStyle.SolidLine,
            QtCore.Qt.PenCapStyle.RoundCap,
        )
    )
    p.drawArc(rect, 215 * 16, 115 * 16)

    p.setPen(QtCore.Qt.PenStyle.NoPen)
    p.setBrush(QtGui.QColor("#f8fafc"))
    p.drawEllipse(QtCore.QPointF(256.0, 256.0), 54.0, 54.0)
    p.end()
    _export(pm, out_dir, "08_orbit_core")


# 9. Stacked Upward Scaling Chevrons
def icon_09_stacked_chevron(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#0f1117"))
    chevrons = [
        (194.0, "#fbbf24"),  # Top: Gold
        (268.0, "#10b981"),  # Mid: Emerald
        (342.0, "#38bdf8"),  # Bottom: Cyan
    ]
    for y_base, col in chevrons:
        path = QtGui.QPainterPath()
        path.moveTo(156.0, y_base)
        path.lineTo(256.0, y_base - 64.0)
        path.lineTo(356.0, y_base)
        p.setPen(
            QtGui.QPen(
                QtGui.QColor(col),
                28.0,
                QtCore.Qt.PenStyle.SolidLine,
                QtCore.Qt.PenCapStyle.RoundCap,
                QtCore.Qt.PenJoinStyle.RoundJoin,
            )
        )
        p.setBrush(QtCore.Qt.BrushStyle.NoBrush)
        p.drawPath(path)
    p.end()
    _export(pm, out_dir, "09_stacked_chevron")


# 10. Bold 4-Blade Optical Aperture (VLM Lens)
def icon_10_aperture_blades(out_dir: str) -> None:
    pm, p = _init()
    p.fillRect(0, 0, 512, 512, QtGui.QColor("#0b0f17"))
    colors = ["#38bdf8", "#10b981", "#818cf8", "#fbbf24"]
    p.translate(256.0, 256.0)
    for i, col in enumerate(colors):
        p.save()
        p.rotate(i * 90.0)
        blade = QtGui.QPainterPath()
        blade.addRoundedRect(-118.0, -118.0, 148.0, 64.0, 20.0, 20.0)
        p.fillPath(blade, QtGui.QColor(col))
        p.restore()
    p.end()
    _export(pm, out_dir, "10_aperture_blades")


if __name__ == "__main__":
    app = QtWidgets.QApplication.instance() or QtWidgets.QApplication(sys.argv)
    out = "assets/hf_choices"
    os.makedirs(out, exist_ok=True)
    icon_01_quantum_cube(out)
    icon_02_solar_eclipse(out)
    icon_03_prism_triangle(out)
    icon_04_neural_star(out)
    icon_05_bit_grid_2x2(out)
    icon_06_hexagon_bolt(out)
    icon_07_wave_pulse(out)
    icon_08_orbit_core(out)
    icon_09_stacked_chevron(out)
    icon_10_aperture_blades(out)