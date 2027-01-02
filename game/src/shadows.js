// Real shadows from a small light held close. What stands in the way is photographed from where the light is, and the
// world's own shading (shown, in engine/real.py) cuts that picture out of the light it throws on everything behind.
const LAYER = 9;
export const cast = (o, on = true) => { o.traverse(c => { if (c.isMesh || c.geometry) on ? c.layers.enable(LAYER) : c.layers.disable(LAYER); }); return o; };
export function makeShadows(E, view, { size = 768, fov = 98, far = 15 } = {}) {
  const U = view.u, R = view.renderer, S = { power: 0 }; let rt = null, cam = null;
  S.update = (at, to) => {
    if (S.power <= 0) { U.showAt.value.w = 0; return; }
    if (!rt) { rt = new E.Target(size, size, { minFilter: 1006, magFilter: 1006 }); cam = new view.camera.constructor(fov, 1, .02, far); cam.layers.set(LAYER); }
    cam.position.set(at.x, at.y, at.z); cam.up.set(0, 1, 0); cam.lookAt(to.x, to.y, to.z); cam.updateMatrixWorld();
    // The picture must not be read while it is being taken.
    const old = R.getRenderTarget(), alpha = R.getClearAlpha(), auto = R.autoClear; U.showOf.value = null; U.showAt.value.w = 0; R.setRenderTarget(rt); R.setClearAlpha(0); R.autoClear = false; R.clear(true, true, false); R.render(view.scene, cam); R.setRenderTarget(old); R.setClearAlpha(alpha); R.autoClear = auto;
    U.showOf.value = rt.texture; U.showPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.showAt.value.set(at.x, at.y, at.z, S.power);
  };
  S.end = () => { S.power = 0; U.showAt.value.w = 0; U.showOf.value = null; rt?.dispose(); rt = null; }; return S;
}
