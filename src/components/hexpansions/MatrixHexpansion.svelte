<script lang="ts">
  import type { Donglegon } from "../../donglegon";

  const PORT = 1;
  const ADDRESS = 0x20;
  const REG_PATTERN_INDEX = 0x37;
  const REG_DIRECT_CONTROL = 0x50;

  const NUM_LEDS = 156; // Assuming lite-loop

  const {
    donglegon
  }: {
    donglegon?: Donglegon
  } = $props();

  let text = $state("");
  let textOffset = $state(0);

  const setPattern = async (index: number) => {
    await donglegon?.i2c.writeto_mem(PORT, ADDRESS, REG_PATTERN_INDEX, Uint8Array.from([index]));
  }

  const setImage = async () => {
    // TODO
  }

  const setText = async (text: String, offset: number) => {
    const flags = 0x00; // font size etc all default.
    await donglegon?.i2c.writeto_mem(PORT, ADDRESS, REG_DIRECT_CONTROL, Uint8Array.from([0, ...text.slice(0, NUM_LEDS - 1), 0]));
    await donglegon?.i2c.writeto_mem(PORT, ADDRESS, REG_PATTERN_INDEX, Uint8Array.from([
      0x03, // 0x37 pattern index
      (offset >> 8) & 0xff, // 0x38 offset high
      offset & 0xff, // 0x39 offset low
      flags, // 0x40 flags
    ]));
  };
</script>

<h1>Matrix Hexpansion / Liteloop</h1>

<h2>Patterns</h2>
<p class="button-group">
  <button onclick={() => setPattern(0)}>Fill</button>
  <button onclick={() => setPattern(2)}>Starfield</button>
</p>

<h2>Text</h2>

<p class="text-input">
  <input onchange={() => setText(text, textOffset)} type="text" bind:value={text}>
  <button onclick={() => setText(text, ++textOffset)} title="shift left">&laquo;</button>
  <button onclick={() => setText(text, textOffset = 0)} title="reset position">0</button>
  <button onclick={() => setText(text, --textOffset)} title="shift right">&raquo;</button>
</p>

<h2>Direct control</h2>

<p>Not implemented</p>

<p>
<button>clear</button>
</p>

<style lang="scss">
  .text-input {
    display: flex;
    gap: 8px;
    width: 100%;
    input {
      flex-grow: 1;
    }
    button {
      padding-left: 12px;
      padding-right: 12px;
    }
  }
</style>