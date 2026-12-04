const canvas = document.querySelector('#opportunity-lens');
const stage = canvas?.closest('.lens-stage');
const motionButton = stage?.parentElement.querySelector('.motion-button');
const context = canvas?.getContext('2d');

if (context && stage && motionButton) mountLens(canvas, stage, context, motionButton);

function mountLens(canvas, stage, context, motionButton) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const palette = [
    ['#6b4524', .47, .64], ['#87531d', .54, .55], ['#9d651f', .68, .58],
    ['#b37a2c', .73, .76], ['#bd8b42', .74, .83], ['#cfa653', .78, .87],
    ['#dfbb74', .83, .81], ['#f1d79b', .86, .75], ['#fff1cf', .82, 1.05],
    ['#c1a471', .43, .58]
  ];
  const fibers = palette.map(() => []);
  const motePositions = [];
  const points = new Float32Array(12);
  const turn = 2 * Math.PI;
  let seed = 17371;
  let width = 0;
  let height = 0;
  let inView = false;
  let paused = false;
  let frame = 0;
  let previous = 0;
  let elapsed = 0;
  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let cosSpin = 1;
  let sinSpin = 0;
  let cosPitch = 1;
  let sinPitch = 0;
  let cosYaw = 1;
  let sinYaw = 0;
  let middleX = 0;
  let middleY = 0;
  let radius = 1;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let index = 0; index < 1600; index++) {
    const angle = index * turn / 1600 + (random() - .5) * .014;
    const cluster = .5 + .5 * Math.sin(angle * 19 + Math.sin(angle * 4) * 2);
    const start = .405 + random() * .085;
    const end = .77 + random() * .36 + cluster * .105;
    const sweep = (.055 + random() * .24) * (.78 + cluster * .3);
    const bend = .12 + random() * .21;
    const band = Math.floor((random() * .77 + cluster * .19) * 10);
    const curve = new Float32Array(12);
    for (let step = 0; step < 4; step++) {
      const amount = step / 3;
      const radius = start + (end - start) * amount;
      const offset = angle + sweep * amount ** 1.35;
      curve[step * 3] = radius * Math.cos(offset);
      curve[step * 3 + 1] = radius * Math.sin(offset);
      curve[step * 3 + 2] = .042 + bend * Math.sin(Math.PI * (.22 + amount * .84));
    }
    fibers[band].push(curve);
  }
  for (let index = 0; index < 94; index++) {
    motePositions.push([random() * turn, 1.08 + random() * .48, random() * .7 - .35, .4 + random() * 1.15]);
  }

  function project(x, y, z, target, offset) {
    const spunX = x * cosSpin - y * sinSpin;
    const spunY = x * sinSpin + y * cosSpin;
    const pitchedY = spunY * cosPitch - z * sinPitch;
    const pitchedZ = spunY * sinPitch + z * cosPitch;
    const yawedX = spunX * cosYaw + pitchedZ * sinYaw;
    const yawedZ = -spunX * sinYaw + pitchedZ * cosYaw;
    const perspective = 3.55 / (3.55 - yawedZ);
    target[offset] = middleX + yawedX * radius * perspective;
    target[offset + 1] = middleY + pitchedY * radius * perspective;
  }

  function ring(inner, outer, innerHeight = 0, outerHeight = 0) {
    context.beginPath();
    for (let i = 0; i <= 88; i++) {
      const angle = i * turn / 88;
      project(outer * Math.cos(angle), outer * Math.sin(angle), outerHeight, points, 0);
      if (i === 0) context.moveTo(points[0], points[1]);
      else context.lineTo(points[0], points[1]);
    }
    context.closePath();
    if (!inner) return;
    for (let i = 88; i >= 0; i--) {
      const angle = i * turn / 88;
      project(inner * Math.cos(angle), inner * Math.sin(angle), innerHeight, points, 0);
      if (i === 88) context.moveTo(points[0], points[1]);
      else context.lineTo(points[0], points[1]);
    }
    context.closePath();
  }

  function draw() {
    if (!width || !height) return;
    const beat = elapsed * .001;
    const pitch = .28 + .34 * Math.sin(beat * .81) + tiltY;
    const yaw = -.17 + .56 * Math.sin(beat * .62 + .36) + tiltX;
    const spin = -.48 + beat * .16;
    cosSpin = Math.cos(spin);
    sinSpin = Math.sin(spin);
    cosPitch = Math.cos(pitch);
    sinPitch = Math.sin(pitch);
    cosYaw = Math.cos(yaw);
    sinYaw = Math.sin(yaw);
    middleX = width * .5;
    middleY = height * .48 + Math.sin(beat * .84) * height * .02;
    radius = Math.min(width, height) * .306 * (1 + .04 * Math.sin(beat * .92));
    context.clearRect(0, 0, width, height);

    context.save();
    context.translate(middleX + radius * .08, middleY + radius * 1.11);
    context.scale(1, .24);
    const shadow = context.createRadialGradient(0, 0, 0, 0, 0, radius * 1.31);
    shadow.addColorStop(0, '#48351e37');
    shadow.addColorStop(.55, '#4e3b281d');
    shadow.addColorStop(1, '#4e3b2800');
    context.fillStyle = shadow;
    context.beginPath();
    context.arc(0, 0, radius * 1.31, 0, turn);
    context.fill();
    context.restore();

    ring(0, 1.37);
    context.strokeStyle = '#8b724d39';
    context.lineWidth = .7;
    context.stroke();
    ring(.403, .97, .089, .01);
    const bronze = context.createLinearGradient(middleX - radius, middleY - radius, middleX + radius, middleY + radius);
    bronze.addColorStop(0, '#bb8c48');
    bronze.addColorStop(.38, '#97703a');
    bronze.addColorStop(.7, '#5f462e');
    bronze.addColorStop(1, '#9e7440');
    context.fillStyle = bronze;
    context.fill('evenodd');

    const stride = width < 370 ? 2 : 1;
    context.lineCap = 'round';
    for (let band = 0; band < fibers.length; band++) {
      const [color, opacity, lineWidth] = palette[band];
      const group = fibers[band];
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.globalAlpha = opacity;
      context.beginPath();
      for (let index = 0; index < group.length; index += stride) {
        const curve = group[index];
        for (let offset = 0; offset < curve.length; offset += 3) {
          project(curve[offset], curve[offset + 1], curve[offset + 2], points, offset);
        }
        context.moveTo(points[0], points[1]);
        context.bezierCurveTo(points[3], points[4], points[6], points[7], points[9], points[10]);
      }
      context.stroke();
    }
    context.globalAlpha = 1;
    ring(0, .416, 0, .065);
    const glass = context.createLinearGradient(middleX - radius * .35, middleY - radius * .38, middleX + radius * .35, middleY + radius * .42);
    glass.addColorStop(0, '#5d5447');
    glass.addColorStop(.49, '#34312a');
    glass.addColorStop(1, '#241e17');
    context.fillStyle = glass;
    context.fill();
    context.strokeStyle = '#e4c48b';
    context.lineWidth = 1.15;
    context.stroke();
    ring(0, .374, 0, .071);
    context.strokeStyle = '#ae937469';
    context.lineWidth = .55;
    context.stroke();

    context.fillStyle = '#846235';
    for (let index = 0; index < motePositions.length; index++) {
      const [angle, distance, depth, size] = motePositions[index];
      const position = angle - beat * .07;
      project(Math.cos(position) * distance, Math.sin(position) * distance, depth, points, 0);
      context.globalAlpha = .22 + .21 * Math.sin(index * 4.15 + beat * 1.5) ** 2;
      context.beginPath();
      context.arc(points[0], points[1], size, 0, turn);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function resize() {
    const bounds = stage.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    draw();
  }

  function tick(now) {
    elapsed += previous ? Math.min(now - previous, 36) : 0;
    previous = now;
    tiltX += (pointerX - tiltX) * .07;
    tiltY += (pointerY - tiltY) * .07;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    motionButton.hidden = reducedMotion.matches;
    motionButton.textContent = paused ? 'Play motion' : 'Pause motion';
    const running = inView && !document.hidden && !paused && !reducedMotion.matches;
    if (running && !frame) frame = requestAnimationFrame(tick);
    if (!running && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
    if (reducedMotion.matches) {
      elapsed = 0;
      tiltX = tiltY = pointerX = pointerY = 0;
      draw();
    }
  }

  motionButton.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  stage.addEventListener('pointermove', event => {
    if (!finePointer.matches || paused || reducedMotion.matches) return;
    const bounds = stage.getBoundingClientRect();
    pointerX = ((event.clientX - bounds.left) / bounds.width - .5) * .59;
    pointerY = (.5 - (event.clientY - bounds.top) / bounds.height) * .45;
  });
  stage.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(stage);
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  resize();
  stage.classList.add('is-ready');
  sync();
}
