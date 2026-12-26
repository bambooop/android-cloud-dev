import * as THREE from 'three';

export const PALETTE = {
  skyZenith: '#547DE8',
  skyUpper: '#A493F2',
  skyMid: '#FF9DBB',
  skyLower: '#FF946A',
  skyHorizon: '#FFD594',
  sun: '#FFE3A0',
  sunLight: '#FFCC92',
  ambientLight: '#FFD6DF',
  hemiSky: '#FFE2EE',
  hemiGround: '#BC94B8',
  fillLight: '#A5C8FF',
  rimLight: '#FFAE81',
  fog: '#FFC6AB',

  oceanDeep: '#1768A4',
  oceanMid: '#159FB8',
  oceanShallow: '#39DDD1',
  oceanFoam: '#D9FFF5',
  sakuraLight: '#FFF0F4',
  sakuraMid: '#FFB7CF',
  sakuraDark: '#EC76A0',
  asphalt: '#54546C',
  sidewalk: '#DABFB9',
  seawall: '#B3A5AE',
  skyline: '#947AA5',
  skylineFar: '#C297B1',
  neonCyan: '#60F9FF',
  neonPink: '#FF529B',
  neonAmber: '#FFB643',

  skin: '#FFDBC6',
  skinShadow: '#EEA597',
  hair: '#433354',
  hairHighlight: '#965C85',
  eyes: '#26BECA',
  outfit: '#303256',
  outfitLight: '#FFF4E8',
  outfitAccent: '#F85676',
  outline: '#321E40',
  jetpack: '#435173',
  jetpackTrim: '#DBECFA',
  jetpackGlow: '#66F9FF',
} as const;

export const SUN_DIRECTION = new THREE.Vector3(0.76, 0.17, -0.62).normalize();

export function color(hex: string): THREE.Color {
  return new THREE.Color(hex);
}
