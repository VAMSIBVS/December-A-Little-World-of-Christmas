import * as THREE from 'three';

/**
 * Merges static BufferGeometries into a single non-indexed BufferGeometry
 * (copying position, normal, and uv attributes) so multi-part props render in 1 draw call.
 */
export function mergeStaticGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g.clone()));

  let totalVertices = 0;
  let hasUv = true;
  for (const g of nonIndexed) {
    const pos = g.getAttribute('position');
    totalVertices += pos.count;
    if (!g.getAttribute('uv')) hasUv = false;
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = hasUv ? new Float32Array(totalVertices * 2) : null;

  let offset = 0;
  for (const g of nonIndexed) {
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const norm = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = uvs ? (g.getAttribute('uv') as THREE.BufferAttribute) : null;

    positions.set(pos.array as Float32Array, offset * 3);
    normals.set(norm.array as Float32Array, offset * 3);
    if (uvs && uv) {
      uvs.set(uv.array as Float32Array, offset * 2);
    }
    offset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) {
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Marks an InstancedMesh matrix buffer dirty and recomputes its true world-space
 * bounding box & bounding sphere so Three.js frustum culling never drops offset instances.
 */
export function finalizeInstancedBounds(mesh: THREE.InstancedMesh | null): void {
  if (!mesh) return;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
}
