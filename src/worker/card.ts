import { initWasm, Resvg } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
import font from "@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf";

let ready: Promise<void> | undefined;
export async function card(monthly: string) {
  await (ready ??= initWasm(wasm));
  const amount = monthly.replaceAll("<", "&lt;");
  const size = Math.min(134, Math.floor(1600 / monthly.length));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
 <rect width="1200" height="630" fill="#def4e6"/>
 <rect x="72" y="58" width="1056" height="510" rx="10" fill="#fffef9"/>
 <path d="M72 567h1056l${" -12 12 -12 -12".repeat(44)}" fill="#fffef9"/>
 <path d="M70 57H1130" stroke="#192520" stroke-linecap="round" stroke-width="16"/>
 <rect x="130" y="111" width="62" height="62" rx="15" fill="#007354"/>
 <path d="M147 125H175V159L168 154L161 159L154 154L147 159Z" stroke="white" stroke-width="3" fill="none"/>
 <path d="M154 135H168M154 144H164" stroke="white" stroke-width="3"/>
 <g font-family="DM Sans" font-weight="700" fill="#192520">
 <text x="210" y="156" font-size="44">Token Receipt</text><text x="1070" y="151" text-anchor="end" font-size="25">LLM COST ESTIMATE</text>
 <path d="M130 210H1070M130 457H1070" stroke="#a7b6ae" stroke-dasharray="10 10" stroke-width="3"/>
 <text x="130" y="282" font-size="36">Estimated monthly savings</text>
 <text x="125" y="412" fill="#007354" font-size="${size}">${amount}</text>
 <text x="130" y="525" font-size="30">See the itemised receipt</text><text x="1070" y="525" font-size="28" text-anchor="end">USD / MONTH</text></g></svg>`;
  const renderer = new Resvg(svg, {
    font: {
      fontBuffers: [new Uint8Array(font)],
      loadSystemFonts: false,
      defaultFontFamily: "DM Sans",
    },
  });
  try {
    const image = renderer.render();
    try {
      return new Uint8Array(image.asPng());
    } finally {
      image.free();
    }
  } finally {
    renderer.free();
  }
}
