import * as T from 'three';

export const FINGRAR = [['Thumb', 1], ['Index', 5], ['Middle', 9], ['Ring', 13], ['Pinky', 17]] as const;

/** En liten punkt per led i den poserade modellen. Handleden har redan ett eget handtag i editorn. */
export function fingerleder(modell: T.Object3D) {
  const ben: T.Object3D[] = [], farger: number[] = [];
  for (const sida of ['Right', 'Left']) {
    for (const [finger] of FINGRAR) {
      const farg = new T.Color(finger === 'Thumb' ? 0xffc256 : 0x8febff);
      for (const led of [1, 2, 3]) {
        const benled = modell.getObjectByName(`${sida}Hand${finger}${led}`);
        if (benled) { ben.push(benled); farger.push(farg.r, farg.g, farg.b); }
      }
    }
  }
  const positioner = new T.Float32BufferAttribute(new Float32Array(ben.length * 3), 3).setUsage(T.DynamicDrawUsage);
  const geometri = new T.BufferGeometry();
  geometri.setAttribute('position', positioner);
  geometri.setAttribute('color', new T.Float32BufferAttribute(farger, 3));
  // En mörk kant håller den lilla cirkeln läsbar också mot huden och det vita kortet.
  const mask = document.createElement('canvas');
  mask.width = mask.height = 32;
  const penna = mask.getContext('2d')!;
  penna.arc(16, 16, 15, 0, 2 * Math.PI);
  penna.fillStyle = '#303030'; penna.fill();
  penna.beginPath(); penna.arc(16, 16, 11, 0, 2 * Math.PI);
  penna.fillStyle = '#ffffff'; penna.fill();
  const punkter = new T.Points(geometri, new T.PointsMaterial({map: new T.CanvasTexture(mask), size: 7, sizeAttenuation: false, vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false}));
  punkter.renderOrder = 11;
  punkter.frustumCulled = false;
  punkter.visible = false;
  const position = new T.Vector3();
  function uppdatera(syns: boolean) {
    punkter.visible = syns && modell.visible;
    if (!punkter.visible) return;
    for (const [i, led] of ben.entries()) {
      led.getWorldPosition(position);
      positioner.setXYZ(i, position.x, position.y, position.z);
    }
    positioner.needsUpdate = true;
  }
  return {punkter, uppdatera, antal: ben.length};
}
