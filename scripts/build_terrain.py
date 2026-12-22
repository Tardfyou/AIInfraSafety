"""Build the site's local perspective terrain meshes from Copernicus DEM GLO-30.

Optional maintenance tool, see docs/scenery.md. The web server does not need
NumPy, rasterio, SciPy, remote API credentials, or the original GeoTIFFs.
"""

from __future__ import annotations

import argparse
import gzip
import json
import math
import struct
from pathlib import Path

import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.ndimage import gaussian_filter, map_coordinates

# Camera latitude, longitude, clockwise bearing, far distance (km), light
# azimuth/elevation in degrees and the bounds of the source pixel window.
SITES = {
    "fuji": (
        "N35_00_E138",
        35.52235,
        138.7677,
        176,
        31.5,
        249,
        5.5,
        (1024, 1024, 3600, 3072),
    ),
    "valley": ("N37_00_W120", 37.7165, -119.6805, 60, 25, 244, 5, (0, 0, 3072, 2048)),
    "sound": ("S45_00_E167", -44.6684, 167.9212, 305, 18, 18, 9, (2048, 1024, 3600, 3072)),
}
OUTPUT = Path(__file__).resolve().parents[1] / "radar" / "static" / "scenery"


def build(key, folder, out):
    tile, lat, lon, bearing, far, az, el, bounds = SITES[key]
    name = f"Copernicus_DSM_COG_10_{tile}_00_DEM"
    src = folder / (name + ".tif")
    if not src.exists():
        src = folder / (tile + ".tif")
    left, top, right, bottom = bounds
    with rasterio.open(src) as ds:
        if ds.width != 3600 or ds.height != 3600 or ds.crs.to_epsg() != 4326:
            raise ValueError(f"Unexpected source grid in {src}")
        heights = ds.read(1, window=Window(left, top, right - left, bottom - top))
        origin = (round(ds.bounds.left), round(ds.bounds.top))
    if not np.isfinite(heights).all() or heights.min() < -500:
        raise ValueError("Bad elevation data")
    # Local metric coordinates use the WGS 84 radii of curvature at the eye.
    phi = math.radians(lat)
    norm = 1 - 0.00669437999 * math.sin(phi) ** 2
    dy = math.pi / 180 * 6378137 * (1 - 0.00669437999) / norm**1.5 / 3600
    dx = math.pi / 180 * 6378137 * math.cos(phi) / math.sqrt(norm) / 3600
    u = (lon - origin[0]) * 3600 - left
    v = (origin[1] - lat) * 3600 - top
    cols, rows = 609, 337
    depth = far * np.linspace(0, 1, rows)[:, None] ** 1.34 + 0.02
    lateral = (depth * 1.31 + 0.27) * np.linspace(-1, 1, cols)[None, :]
    theta = math.radians(bearing)
    east = 1000 * (np.cos(theta) * lateral + np.sin(theta) * depth)
    north = 1000 * (np.cos(theta) * depth - np.sin(theta) * lateral)
    x, y = u + east / dx, v - north / dy

    def sample(values, sy, sx):
        return map_coordinates(values, (sy, sx), order=1, mode="nearest")

    height = sample(heights, y, x)
    # Mark samples outside this tile, so no fabricated mountain walls are drawn
    # at the sides of the view. Raster elevations are kept at their true scale.
    valid = (x > 1) & (x < heights.shape[1] - 2) & (y > 1) & (y < heights.shape[0] - 2)
    gy, gx = np.gradient(gaussian_filter(heights, 0.55), dy, dx)
    ex = sample(gx, y, x)
    ey = -sample(gy, y, x)
    normal = 1 / np.sqrt(1 + ex**2 + ey**2)
    sx, sy = np.sin(np.deg2rad(az)), np.cos(np.deg2rad(az))
    sine, cosine = np.sin(np.deg2rad(el)), np.cos(np.deg2rad(el))
    direct = np.clip((sine - (ex * sx + ey * sy) * cosine) * normal, 0, 1)
    # Horizon test along the light vector, including the near-field terrain.
    slope = np.full_like(height, -1.0)
    for d in np.geomspace(48, 14500, 62):
        ray = sample(heights, y - sy * d / dy, x + sx * d / dx)
        np.maximum(slope, (ray - height - 8) / d, out=slope)
    visibility = np.clip(0.5 + (sine / cosine - slope) * 8, 0, 1)
    light = (0.15 + 0.85 * direct**0.75) * visibility
    packed = np.zeros((rows, cols, 2), dtype="<u2")
    packed[:, :, 0] = np.where(
        valid, np.clip(np.round((height + 512) * 2), 1, 65535), 0
    ).astype("<u2")
    packed[:, :, 1] = np.rint(light * 255).astype("<u2") + 256 * np.rint(
        np.clip(normal, 0, 1) * 255
    ).astype("<u2")
    meta = json.dumps(
        {
            "id": key,
            "cols": cols,
            "rows": rows,
            "lat": lat,
            "lon": lon,
            "bearing": bearing,
            "far": far,
            "az": az,
            "el": el,
        },
        separators=(",", ":"),
    ).encode()
    delta = np.diff(
        packed.view(np.uint8), axis=1, prepend=np.zeros((rows, 1, 4), dtype=np.uint8)
    )
    stream = (
        b"SRF1" + struct.pack("<I", len(meta)) + meta + delta.transpose((2, 0, 1)).tobytes()
    )
    output = out / (key + ".mesh")
    output.write_bytes(gzip.compress(stream, 9, mtime=0))
    print(
        key,
        output.stat().st_size,
        "bytes",
        int(valid.sum()),
        "samples",
        height[valid].min(),
        height[valid].max(),
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("scenes", nargs="*")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for scene in args.scenes or SITES:
        build(scene, args.folder, args.output)


if __name__ == "__main__":
    main()
