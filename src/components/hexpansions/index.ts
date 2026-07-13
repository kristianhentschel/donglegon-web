import Blink from "./Blink.svelte"
import MatrixHexpansion from "./MatrixHexpansion.svelte";

export const hexpansions = [
  {
    id: "blink",
    label: "Blink",
    component: Blink,
  },
  {
    id: "matrix-hexpansion",
    label: "Matrix Hexpansion",
    component: MatrixHexpansion,
    pid: 0xCAFE,
    vid: 0x54E1,
  }
];