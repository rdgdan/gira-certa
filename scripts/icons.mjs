import sharp from 'sharp'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
<rect width="512" height="512" fill="#1f4e79"/>
<rect x="126" y="146" width="260" height="240" rx="28" fill="#fff"/>
<rect x="126" y="146" width="260" height="66" rx="28" fill="#d9b45b"/>
<rect x="172" y="116" width="28" height="62" rx="14" fill="#fff"/>
<rect x="312" y="116" width="28" height="62" rx="14" fill="#fff"/>
<path d="M256 238l17 41 44 4-34 29 10 43-37-23-37 23 10-43-34-29 44-4z" fill="#1f4e79"/></svg>`
for (const s of [192, 512]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`public/icon-${s}.png`)
