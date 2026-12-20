import type { Object3D } from "three";

export function movingPressParts(model: Object3D) {
  const upperNames = new Set(["Carrier.001", "Heated platen.001"]);
  return model.children.filter((object) => upperNames.has(object.userData.name));
}
