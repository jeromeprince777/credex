declare module "*.wasm" {
  const wasm: WebAssembly.Module;
  export default wasm;
}
declare module "*.ttf" {
  const font: ArrayBuffer;
  export default font;
}
