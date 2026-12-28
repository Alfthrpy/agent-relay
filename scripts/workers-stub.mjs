// Kode server diuji langsung di Node; modul bawaan Workers diganti yang setara.
import { registerHooks } from "node:module";

registerHooks({
  resolve: (name, ctx, next) =>
    name === "cloudflare:workers" ? { url: "data:text/javascript,export const waitUntil = (p) => void p.catch(() => {});", shortCircuit: true } : next(name, ctx),
});
