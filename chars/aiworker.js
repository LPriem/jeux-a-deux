// Calcul de l'IA en arrière-plan (le jeu reste fluide pendant que l'ordinateur réfléchit)
import { Terrain } from './engine.js?v=1796911551';
import { planAI } from './ai.js?v=1796911551';
self.onmessage = e => {
  const { state, def, mask, id, seed, tag } = e.data;
  try {
    const t = Object.create(Terrain.prototype);
    t.def = def; t.m = new Uint8Array(mask);
    self.postMessage({ tag, action: planAI(state, t, id, seed) });
  } catch (err) { self.postMessage({ tag, error: String(err) }); }
};
