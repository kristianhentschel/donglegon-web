<script lang="ts">
  import type { Donglegon } from "../../donglegon";
  import { hex } from "../../util";

  const {
    donglegon
  }: {
    donglegon?: Donglegon
  } = $props();

  let statusText = $state("");

  const setPin = async (port: number, pin: number, value: number) => {
    await donglegon?.pins.value(port, pin, value);
  }

  const readPin = async (port: number, pin: number) => {
    const value = await donglegon?.pins.value(port, pin);

    statusText = `Pin ${pin} value was ${value}`;
    return value;
  }

  const readI2C = async (port: number, address: number, length = 8) => {
    const data = await donglegon?.i2c.readfrom(port, address, length);
    if (data) {
      statusText = `I2C response data: ${[...data ?? []].map(d => hex(d))}`;
    } else {
      statusText = "I2C read failed";
    }
  }

  const scanI2C = async (port: number) => {
    const addresses = await donglegon?.i2c.scan(port);
    if (addresses) {
      statusText = `I2C scan: ${addresses.map(d => hex(d)).join(", ")}`;
    } else {
      statusText = "I2C scan failed";
    }
  };
</script>

<p>{statusText}</p>

<h2>Pin 0</h2>
<p class="button-group">
  <button onclick={() => setPin(0, 0, 255)}>On</button>
  <button onclick={() => setPin(0, 0, 0)}>Off</button>
  <button onclick={() => readPin(0, 0)}>Read pin</button>
</p>

<h2>I2C</h2>
<p class="button-group">
  <button onclick={() => readI2C(1, 0x20)}>Read I2C 0x20</button>
  <button onclick={() => readI2C(1, 0x50)}>Read I2C 0x50</button>
  <button onclick={() => scanI2C(1)}>I2C Scan</button>
</p>