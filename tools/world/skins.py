"""Photographed surfaces for the realistic look, packed small. python skins.py folder_of_originals out_dir

The originals are CC0 (public domain) scans from polyhaven.com, 2K JPG: <name>-Diffuse, <name>-nor_gl, <name>-arm.
They are not kept here; download them again to rebuild. Each is stored as how it differs from its own average colour,
so a wall keeps the paint and the light the map gives it and takes only the grain, the stains and the wear from the photo.
Sheets are 4 tiles wide and 6 high, in the order of LAYERS: colour, nx, ny (slope right and down), ao, rough.
"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
Image.MAX_IMAGE_PIXELS = None
# name, how much of its large light and dark patches to even out (they are what shows when a tile repeats), contrast
LAYERS = [('gravelly_sand', .8, 1.), ('forest_ground_04', .7, 1.), ('brown_mud_leaves_01', .35, 1.), ('rock_boulder_dry', .45, .9),
          ('mossy_rock', .5, 1.), ('rock_face_03', .6, 1.), ('snow_02', .9, .45), ('japanese_cedar_bark', .6, 1.),
          ('japanese_zelkova_bark', .6, 1.), ('weathered_brown_planks', .5, 1.), ('dark_wooden_planks', .5, 1.), ('wood_floor_deck', .5, .9),
          ('monastery_stone_floor', .5, 1.), ('grey_roof_tiles_02', .6, 1.), ('rough_linen', .9, 1.), ('worn_mossy_plasterwall', .4, .8),
          ('old_planks_02', .5, 1.), ('raw_plank_wall', .5, 1.), ('rock_pitted_mossy', .5, 1.), ('ganges_river_pebbles', .5, 1.),
          ('forest_leaves_02', .5, .9), ('hessian_230', .9, 1.), ('tatami_mat', .8, 1.), ('plastered_wall_04', .6, 1.)]
def grey(im): return np.asarray(im.convert('L'), np.float32) / 255
def layer(src, name, even, contrast, n):
    im = lambda k: Image.open(os.path.join(src, f'{name}-{k}.jpg')).convert('RGB').resize((n, n), Image.LANCZOS)
    c = (np.asarray(im('Diffuse'), np.float32) / 255) ** 2.2; lum = c.mean(2); soft = nd.gaussian_filter(lum, n / 9, mode='wrap')
    c = c / ((soft / soft.mean())[..., None] ** even); c = c / c.reshape(-1, 3).mean(0); c = 1 + (c - 1) * contrast
    colour = np.clip(np.sqrt(np.clip(c, 0, 4) / 4), 0, 1)
    nr = np.asarray(im('nor_gl'), np.float32) / 255; arm = np.asarray(im('arm'), np.float32) / 255
    return colour, nr[..., 0], 1 - nr[..., 1], arm[..., 0], arm[..., 1]
def sheet(tiles, n): h = np.concatenate([np.concatenate(tiles[r * 4:r * 4 + 4], 1) for r in range(len(tiles) // 4)], 0); return Image.fromarray((np.clip(h, 0, 1) * 255 + .5).astype(np.uint8))
if __name__ == '__main__':
    src, out = sys.argv[1:3]; n = int(sys.argv[3]) if len(sys.argv) > 3 else 1024; os.makedirs(out, exist_ok=True)
    with ThreadPoolExecutor(4) as ex: L = list(ex.map(lambda q: layer(src, *q, n), LAYERS))
    for k, (name, size, quality) in enumerate([('colour', n, 82), ('nx', n, 78), ('ny', n, 78), ('ao', n // 2, 74), ('rough', n // 2, 74)]):
        im = sheet([l[k] for l in L], n); im = im if size == n else im.resize((size * 4, size * len(L) // 4), Image.BOX); p = os.path.join(out, name + '.webp'); im.save(p, quality=quality, method=6); print(name, im.size, round(os.path.getsize(p) / 1e6, 2), 'MB')
