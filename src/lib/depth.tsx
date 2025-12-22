import * as THREE from 'three';

export const visibleHeightAtZDepth = (
  depth: number,
  camera: THREE.PerspectiveCamera,
  cameraZ: number | undefined = undefined
) => {
  const cameraOffset = cameraZ !== undefined ? cameraZ : camera.position.z;
  if (depth < cameraOffset) depth -= cameraOffset;
  else depth += cameraOffset;
  const vFOV = (camera.fov * Math.PI) / 180;
  return 2 * Math.tan(vFOV / 2) * Math.abs(depth);
};

export const visibleWidthAtZDepth = (
  depth: number,
  camera: THREE.PerspectiveCamera
) => {
  const height = visibleHeightAtZDepth(depth, camera);
  return height * camera.aspect;
};
