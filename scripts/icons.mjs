import sharp from 'sharp'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
<defs><radialGradient id="g" cy="0" r="1.2"><stop offset="0" stop-color="#2d6ea6"/><stop offset="1" stop-color="#16304f"/></radialGradient></defs><rect width="512" height="512" fill="url(#g)"/>
<rect x="126" y="146" width="260" height="240" rx="28" fill="#fff"/>
<rect x="126" y="146" width="260" height="66" rx="28" fill="#d9b45b"/>
<rect x="172" y="116" width="28" height="62" rx="14" fill="#fff"/>
<rect x="312" y="116" width="28" height="62" rx="14" fill="#fff"/>
<path d="M256 238l17 41 44 4-34 29 10 43-37-23-37 23 10-43-34-29 44-4z" fill="#16304f"/></svg>`
for (const s of [192, 512]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`public/icon-${s}.png`)
