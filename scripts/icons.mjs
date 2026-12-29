import sharp from 'sharp'
// Roda de contas (a gira) com uma vela no centro. Tudo dentro da área segura do ícone "maskable".
const contas = Array.from({ length: 16 }, (_, i) =>
  `<circle cx="256" cy="91" r="27" fill="${i % 2 ? '#fff' : '#d9b45b'}" transform="rotate(${i * 22.5} 256 256)"/>`).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
<defs><radialGradient id="g" cy="0" r="1.2"><stop offset="0" stop-color="#2d6ea6"/><stop offset="1" stop-color="#16304f"/></radialGradient></defs><rect width="512" height="512" fill="url(#g)"/>
${contas}
<path d="M264 136C262 178 306 200 306 233C306 260 284 278 256 278C228 278 206 260 206 233C206 196 250 176 264 136Z" fill="#d9b45b"/>
<path d="M258 206C260 227 279 235 279 250C279 263 269 272 256 272C243 272 233 263 233 250C233 233 252 227 258 206Z" fill="#fff4d1"/>
<rect x="252" y="274" width="8" height="22" fill="#d9b45b"/>
<rect x="220" y="290" width="72" height="88" rx="14" fill="#fff"/></svg>`
for (const s of [192, 512]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`public/gira-${s}.png`)
