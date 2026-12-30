// Animated profile cards. Run with Node 22+ and an output directory.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

function renderStreak(input) {
  const values = [...input.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(m => m[1].trim());
  const [total, totalLabel, since, currentLabel, currentRange, current, longest, longestLabel, longestRange] = values;
  if (totalLabel !== 'Total Contributions' || currentLabel !== 'Current Streak' ||
      longestLabel !== 'Longest Streak' || ![total, current, longest].every(v => /^[\d,]+$/.test(v)) ||
      ![since, currentRange, longestRange].every(v => typeof v === 'string' && /^[\w ,.–-]{0,48}$/.test(v))) {
    throw Error('Unrecognized streak data');
  }
  function side(x, count, label, dates) {
    return `<g transform="translate(${x} 0)">
    <text class="number" y="80">${count}</text>
    <text class="label" y="116">${label}</text>
    <text class="dates" y="146" font-size="${dates.length > 26 ? 11 : 12}">${dates}</text>
  </g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="195" viewBox="0 0 495 195" role="img" aria-labelledby="title">
  <title id="title">${total} contributions, current streak ${current} days, longest streak ${longest} days</title>
  <style>
    text { text-anchor:middle; font-family:"Segoe UI",Ubuntu,sans-serif }
    .label { font-size:14px; fill:#56d364 }
    .number { font-weight:700; font-size:28px; fill:#f6fbff }
    .dates { fill:#c9d1d9 }
    @keyframes draw {
      0% { stroke-dashoffset:100 }
      32%,94% { stroke-dashoffset:0; opacity:1 }
      100% { stroke-dashoffset:0; opacity:0 }
    }
    @keyframes flicker {
      0%,100% { transform:scale(1); fill:#58a6ff }
      34% { transform:scale(.96,1.11) skewX(-3deg); fill:#91cbff }
      68% { transform:scale(1.04,.95) skewX(2deg); fill:#58a6ff }
    }
    @media (prefers-reduced-motion: no-preference) {
      .progress { animation:draw 8s ease-in-out infinite; stroke-dasharray:100 100 }
      .flame { animation:flicker 1.9s ease-in-out infinite }
    }
  </style>
  <rect width="495" height="195" rx="4.5" fill="#0d1117"/>
  <path d="M165 28V170M330 28V170" stroke="#30363d"/>
  ${side(82.5, total, totalLabel, since)}
  ${side(412.5, longest, longestLabel, longestRange)}
  <g transform="translate(247.5 71)">
    <g fill="none" stroke-width="5" stroke-linecap="round">
      <path d="M14 -37.47 A40 40 0 1 1 -14 -37.47" stroke="#193924"/>
      <path class="progress" d="M14 -37.47 A40 40 0 1 1 -14 -37.47" pathLength="100" stroke="#56d364"/>
    </g>
    <g transform="translate(0 -29)">
      <path class="flame" fill="#58a6ff" fill-rule="evenodd" d="M1 -23C4 -18 9 -14 9 -8A9 9 0 1 1 -9 -8Q-9 -13 -5 -17Q-5 -11 -2 -12C2 -13 2 -19 1 -23ZM4 -12Q3 -9 -1 -8C-6 -6 -3 -2 0 -2Q6 -2 4 -12Z"/>
    </g>
    <text class="number" y="9">${current}</text>
    <text class="label" font-weight="700" y="69">${currentLabel}</text>
    <text class="dates" y="95" font-size="12">${currentRange}</text>
  </g>
</svg>\n`;
}

function renderActivity(input) {
  // Read only numeric chart geometry and labels. Never embed external markup.
  const curve = input.match(/<path d="([MLC0-9., -]+)" class="ct-line"/)?.[1];
  const points = [...input.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" [^>]*class="ct-point" ct:value="(\d+)"/g)]
    .map(m => [Number(m[1]), Number(m[2]), Number(m[3])]);
  const labels = [...input.matchAll(/<text [^>]*class="ct-label ct-horizontal ct-end">(\d+)<\/text>/g)].map(m => m[1]);
  const ticks = [...input.matchAll(/<text y="([\d.]+)" [^>]*class="ct-label ct-vertical ct-start">([\d.]+)<\/text>/g)];
  if (!curve || points.length !== labels.length || points.length < 28 || points.length > 32 ||
      ticks.length < 2 || points.some(([x, y, n]) => !(x >= 89 && x <= 1151 && y >= 79 && y <= 351 && Number.isInteger(n)))) {
    throw Error('Unrecognized activity data');
  }
  const [lastX,lastY] = points.at(-1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="420" viewBox="0 0 1200 420" role="img" aria-labelledby="title desc">
  <title id="title">Daily contributions</title>
  <desc id="desc">Contributions from oldest to newest: ${points.map(p => p[2]).join(', ')}</desc>
  <style>
    text { fill:#c9d1d9; font-family:"Segoe UI",Ubuntu,sans-serif; font-weight:600; text-anchor:middle }
    .grid { stroke:#c9d1d9; stroke-opacity:.3; stroke-dasharray:2 2; fill:none }
    @keyframes reveal {
      0% { transform:scaleX(0) }
      55%,100% { transform:scaleX(1) }
    }
    @keyframes hold {
      0%,93% { opacity:1 }
      100% { opacity:0 }
    }
    @keyframes ping {
      0%,54% { r:5px; opacity:0 }
      55% { r:5px; opacity:1 }
      66%,100% { r:24px; opacity:0 }
    }
    @media (prefers-reduced-motion: no-preference) {
      #window { transform-origin:82px 0; animation:reveal 8s linear infinite }
      #series { animation:hold 8s linear infinite }
      #pulse { animation:ping 8s ease-out infinite }
    }
  </style>
  <rect width="1200" height="420" fill="#0d1117"/>
  <text x="600" y="36" font-size="20">Daily contributions</text>
  <g font-size="13">
    ${points.map(([x],i) => `<path class="grid" d="M${x} 80V350"/><text x="${x}" y="370">${labels[i]}</text>`).join('\n    ')}
    ${ticks.map(([,y,v]) => `<path class="grid" d="M90 ${Number(y)-4.5}H1150"/><text x="80" y="${y}" style="text-anchor:end">${v}</text>`).join('\n    ')}
    <text x="620" y="399">Days</text>
    <text transform="translate(32 215) rotate(-90)">Contributions</text>
  </g>
  <defs><clipPath id="sweep"><rect id="window" x="82" y="48" width="1076" height="315"/></clipPath></defs>
  <g id="series" clip-path="url(#sweep)">
    <path d="${curve}L${lastX},350L90,350Z" fill="#238636" fill-opacity=".1"/>
    <path d="${curve}" stroke="#56d364" stroke-width="4" fill="none"/>
    ${points.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#58a6ff"/>`).join('\n    ')}
  </g>
  <circle id="pulse" cx="${lastX}" cy="${lastY}" r="5" opacity="0" fill="none" stroke="#58a6ff" stroke-width="3"/>
</svg>\n`;
}

const sources = [
  ['streak.svg', 'https://github-readme-streak-stats.herokuapp.com/?user=Candace16&hide_border=true&background=0D1117&ring=56D364&fire=58A6FF&currStreakNum=F6FBFF&sideNums=F6FBFF&currStreakLabel=56D364&sideLabels=56D364&dates=C9D1D9&stroke=30363D', renderStreak],
  ['activity.svg', 'https://github-readme-activity-graph.vercel.app/graph?username=Candace16&bg_color=0D1117&color=C9D1D9&line=56D364&point=58A6FF&area=true&area_color=238636&hide_border=true&custom_title=Daily%20contributions', renderActivity],
];

for (const [name, url, render] of sources) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(20000)});
      if (!response.ok) throw Error('HTTP ' + response.status);
      const svg = render(await response.text());
      await writeFile(join(process.argv[2] || '.', name), svg);
      console.log('Rendered ' + name);
      break;
    } catch (error) {
      if (attempt < 3) {
        await new Promise(resolve => setTimeout(resolve, 3000 * attempt));
      } else {
        console.warn('Keeping previous ' + name + ': ' + error.message);
        process.exitCode = 1;
      }
    }
  }
}
