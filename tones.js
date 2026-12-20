// Calibrated transmission is interpolated in optical depth (-log T). Unit: mm.
const Tones = (() => {
  const steps = Array.from({ length: 10 }, (_, i) => (i + 1) * 0.4);
  function valid(profile) {
    if (!profile || typeof profile.name !== 'string' || !profile.name.trim() ||
        profile.name.length > 60 || !Number.isFinite(profile.reference) ||
        !Array.isArray(profile.readings) || profile.readings.length !== steps.length) return false;
    let previous = profile.reference;
    for (const value of profile.readings) {
      if (!Number.isFinite(value) || value <= 0 || value >= previous) return false;
      previous = value;
    }
    return true;
  }
  function curve(profile) {
    return [0, ...(profile
      ? profile.readings.map(v => Math.log(profile.reference) - Math.log(v))
      : steps.map(mm => mm * 1.85))];
  }
  function loss(table, mm) {
    const x = mm / 0.4, i = Math.min(9, Math.floor(x));
    return table[i] + (x - i) * (table[i + 1] - table[i]);
  }
  const encode = v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  const decode = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  // Map encoded grey levels to perceptual brightness between the user's two
  // wall limits. Invert the same measured curve that lights the solid.
  function transfer(s, gamma) {
    const table = s.filament && curve(s.filament);
    const black = table && encode(Math.exp(-loss(table, s.thick)));
    const white = table && encode(Math.exp(-loss(table, s.thin)));
    const lut = new Float32Array(256);
    for (let i = 1; i < 255; i++) {
      const grey = (i / 255) ** (1 / gamma);
      if (!table) {
        lut[i] = grey;
        continue;
      }
      const target = -Math.log(decode(black + (white - black) * grey));
      let k = 0;
      while (k < 9 && table[k + 1] < target) k++;
      const mm = 0.4 * (k + (target - table[k]) / (table[k + 1] - table[k]));
      lut[i] = Math.max(0, Math.min(1, (s.thick - mm) / (s.thick - s.thin)));
    }
    lut[255] = 1;
    return lut;
  }

  // Separable bilateral filter in panel millimetres. The intensity kernel
  // suppresses contributions across strong edges while retaining soft gradients.
  function smooth(values, w, h, arc, height, percent) {
    const strength = percent / 100;
    const sigma = 0.45 + 1.45 * strength;
    const range = new Float32Array(256);
    for (let i = 0; i < range.length; i++) range[i] = Math.exp(-0.5 * (i / (18 + 30 * strength)) ** 2);
    function pass(input, output, n, lines, stride, advance, mm) {
      const radius = Math.min(20, Math.ceil(2.5 * sigma / mm));
      const kernel = new Float32Array(radius + 1);
      for (let i = 0; i <= radius; i++) kernel[i] = Math.exp(-0.5 * (i * mm / sigma) ** 2);
      for (let line = 0; line < lines; line++) {
        for (let x = 0, pos = line * advance; x < n; x++, pos += stride) {
          const center = input[pos];
          let sum = 0, total = 0;
          const end = Math.min(radius, n - x - 1);
          for (let k = -Math.min(radius, x); k <= end; k++) {
            const sample = input[pos + k * stride];
            const weight = kernel[Math.abs(k)] * range[Math.round(255 * Math.abs(center - sample))];
            sum += sample * weight;
            total += weight;
          }
          output[pos] = center + strength * (sum / total - center);
        }
      }
    }
    const temp = new Float32Array(w * h);
    pass(values, temp, w, h, 1, w, arc / (w - 1));
    pass(temp, values, h, w, w, 1, height / (h - 1));
  }

  function process(image, s, p, arc) {
    const photo = p.theme === 'photo';
    const gamma = photo ? p.gamma ?? 1 : 1;
    const amount = photo ? p.smoothing ?? 0 : 0;
    if (!s.filament && gamma === 1 && !amount) return image;
    const { width, height, data } = image;
    const lut = transfer(s, gamma);
    const tones = new Float32Array(width * height);
    for (let i = 0; i < tones.length; i++) tones[i] = lut[data[i * 4]];
    if (amount) smooth(tones, width, height, arc, s.height, amount);
    // Retain fractional heights through the worker boundary. The original
    // ImageData remains available to the inexpensive 2D editor preview.
    return { width, height, data, tones };
  }
  return { steps, valid, curve, loss, transfer, process };
})();
