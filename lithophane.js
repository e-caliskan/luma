// The input is the closed triangle mesh from Model.build. No image, UVs or
// nominal wall thickness are needed once that mesh exists.
const Lithophane = (() => {
  const bulbOffset = 16; // mm above and below the centre of the diffuser

  // A ray from a vertex to the lamp axis lies exactly in that vertex column's
  // radial plane. Its intersections with the relief are therefore intersections
  // with the triangle edges joining adjacent rows, even on a steep overhang.
  function path(radii, heights, row, back, sourceY) {
    const radius = radii[row];
    const slope = (sourceY - heights[row]) / radius;
    if (Math.abs(slope) < 1e-7) return radius - back;
    const step = slope > 0 ? 1 : -1;
    let r = radius, gap = 0, length = 0;
    while (r > back) {
      const next = row + step;
      if (next < 0 || next >= heights.length) break; // exited through a cap
      const dr = (heights[next] - heights[row]) / slope;
      const span = Math.min(dr, r - back);
      // Signed radial distance inside the outside wall, linear on this edge.
      const endGap = gap + span + (radii[next] - radii[row]) * (span / dr);
      if (gap >= 0 && endGap >= 0) length += span;
      else if (gap > 0) length += span * gap / (gap - endGap);
      else if (endGap > 0) length += span * endGap / (endGap - gap);
      // Continue across air gaps: a ray can pass through multiple ridges.
      if (span < dr) break;
      row = next;
      gap = endGap;
      r -= dr;
    }
    return length * Math.sqrt(1 + slope * slope);
  }

  function trace(vertices, width, height, sourceY) {
    const n = width * height;
    const optical = new Float32Array(4 * (n + 2 * width));
    const heights = new Float64Array(height), radii = new Float64Array(height);
    for (let y = 0; y < height; y++) heights[y] = vertices[3 * y * width + 1];
    for (let x = 0; x < width; x++) {
      // Model.panel stores the smooth inner wall after the outer vertices.
      const b = 3 * (n + x);
      const back = Math.sqrt(vertices[b] ** 2 + vertices[b + 2] ** 2);
      for (let y = 0; y < height; y++) {
        const i = 3 * (y * width + x);
        radii[y] = Math.sqrt(vertices[i] ** 2 + vertices[i + 2] ** 2);
      }
      for (let y = 0; y < height; y++) {
        const i = 4 * (y * width + x);
        optical[i] = path(radii, heights, y, back, sourceY - bulbOffset);
        optical[i + 1] = path(radii, heights, y, back, sourceY);
        optical[i + 2] = path(radii, heights, y, back, sourceY + bulbOffset);
        optical[i + 3] = radii[y] - back;
      }
    }
    return optical;
  }

  function geometry(mesh, width, height, sourceY) {
    const g = new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(mesh.f, 1));
    g.setAttribute('position', new THREE.BufferAttribute(mesh.v, 3));
    g.setAttribute('optical', new THREE.BufferAttribute(trace(mesh.v, width, height, sourceY), 4));
    g.userData.lithophane = true;
    return g;
  }

  const vertexShader = `
    attribute vec4 optical;
    varying vec4 lengths;
    varying vec3 localPos, viewPos;
    void main() {
      lengths = optical;
      localPos = position;
      vec4 eye = modelViewMatrix * vec4(position, 1.0);
      viewPos = eye.xyz;
      gl_Position = projectionMatrix * eye;
    }`;
  const fragmentShader = `
    uniform float power, opacityScale, sourceY, offsetY;
    uniform float lossTable[11];
    uniform vec3 tint;
    varying vec4 lengths;
    varying vec3 localPos, viewPos;
    float transmit(float mm) {
      float x = mm / 0.4;
      int j = int(min(9.0, floor(x)));
      float loss = mix(lossTable[j], lossTable[j + 1], x - float(j));
      return exp(-opacityScale * loss);
    }
    void main() {
      // A geometric face normal, including the side walls and the smooth back.
      vec3 n = normalize(cross(dFdx(viewPos), dFdy(viewPos)));
      float room = max(0.0, dot(n, normalize(vec3(-0.62, 0.70, 0.43))));
      vec3 plastic = vec3(1.0, 0.975, 0.92) * (0.24 + 0.74 * room);
      vec3 result = plastic;
      if (power > 0.0) {
        float r = length(localPos.xz);
        vec3 dy = vec3(localPos.y - sourceY) + vec3(offsetY, 0.0, -offsetY);
        vec3 inv = inversesqrt(vec3(r*r) + dy*dy);
        vec3 flux = power * (140.0 * 140.0) * r * inv * inv * inv;
        vec3 transmission = vec3(transmit(lengths.x), transmit(lengths.y), transmit(lengths.z));
        if (lengths.w < 0.001) transmission = vec3(0.38); // inner face reflects the bulb
        float energy = dot(flux * transmission, vec3(0.25, 0.50, 0.25));
        vec3 viewDir = isOrthographic ? vec3(0.0,0.0,1.0) : normalize(-viewPos);
        float escape = 0.78 + 0.22 * max(0.0, dot(n, viewDir));
        result = 0.022 * plastic + 1.0 - exp(-energy * escape * tint);
      }
      gl_FragColor = vec4(result, 1.0);
      #include <colorspace_fragment>
    }`;

  function material(sourceY, controls) {
    return new THREE.ShaderMaterial({
      extensions: { derivatives: true },
      vertexShader, fragmentShader,
      uniforms: { ...controls, sourceY: { value: sourceY }, offsetY: { value: bulbOffset } },
    });
  }
  return { trace, geometry, material };
})();
