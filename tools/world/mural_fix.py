"""Repairs the painted cats that came out wrong (two heads, no legs), using the mural's own well-drawn cats. python mural_fix.py in.png out.png"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); src = im.copy()
def cutout(x0, y0, x1, y1, thr=46):
    """One good cat, lifted off the blue: whatever blue can be reached from the edge is sky, the rest is cat."""
    c = src[y0:y1, x0:x1]; s = nd.gaussian_filter(c, (1, 1, 0)); warm = s[..., 0] - s[..., 2]; light = s.mean(-1); sky = (warm < -6) & (light < 122); lab, n = nd.label(sky); edge = set(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]) - {0}; out = np.isin(lab, list(edge)); m = nd.binary_opening(~out, iterations=2); lab, n = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1))); return c, nd.binary_fill_holes(m).astype(np.float32)
def patch(x0, y0, x1, y1, dx, dy, soft=9, src=src):
    """Cover a region with the painting from (dx, dy) away."""
    h, w = y1 - y0, x1 - x0; Y, X = np.mgrid[0:h, 0:w]; r = np.hypot((X - w / 2) / (w / 2 - soft), (Y - h / 2) / (h / 2 - soft)); a = nd.gaussian_filter((r < 1).astype(np.float32), soft * .55)[..., None]; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - a) + src[y0 + dy:y1 + dy, x0 + dx:x1 + dx] * a
def place(cat, x, y, k, flip=False, tone=(1, 1, 1)):
    c, a = cat; size = (round(c.shape[1] * k), round(c.shape[0] * k)); c = np.asarray(Image.fromarray(c.astype(np.uint8)).resize(size, Image.LANCZOS)).astype(np.float32) * tone; a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize(size, Image.LANCZOS)) / 255.
    if flip: c, a = c[:, ::-1], a[:, ::-1]
    a = nd.gaussian_filter(a, .7)[..., None]; h, w = c.shape[:2]; im[y:y + h, x:x + w] = im[y:y + h, x:x + w] * (1 - a) + c * a
blue = cutout(1640, 572, 1812, 712); mixed = cutout(2032, 764, 2200, 884); gold = cutout(2334, 1086, 2540, 1252); gold[1][100:, 166:] = 0; gold[1][:22, 70:] = 0; gold[1][:50, 92:173] = 0; gold[1][:, 194:] = 0
# The one with two heads. Snow from beside it, sky from above it, then one whole cat.
patch(1612, 1100, 1702, 1296, -84, -6, 10, im); patch(1672, 1150, 1772, 1322, -92, -22, 10, im); patch(1726, 1160, 1834, 1262, -14, -74, 9, im); patch(1748, 1240, 1822, 1322, -60, -8, 9, im); patch(1738, 1268, 1782, 1322, -52, 0, 5, im); place(gold, 1642, 1136, 1.0, tone=(1, .98, .95))
patch(1104, 462, 1216, 566, 120, 330, 10); place(blue, 1112, 482, .56)                                  # another, on the ribbon of cloud
patch(850, 352, 938, 436, 60, 150, 9); place(mixed, 858, 372, .44)                                      # and a third, near the top
patch(600, 812, 720, 908, 116, 62, 11)                                                                  # half a cat on the rocks
Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(sys.argv[2])
