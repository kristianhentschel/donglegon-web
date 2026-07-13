<script lang="ts">
  import { onMount } from 'svelte';
  import { Donglegon } from '../donglegon';
  import { DonglegonOp } from "../donglegon/ops";
  import { DonglegonPacket } from "../donglegon/packet";
  import { DonglegonDevice } from '../donglegon/device';
  import { hex } from '../util';
  import { hexpansions } from './hexpansions';

  let device: DonglegonDevice | undefined = $state();
  let donglegon: Donglegon | undefined = $state();
  let connected = $state(false);
  let statusText = $state("");
  let hexpansionId = $state("blink");
  let hexpansion = $derived(hexpansions.find(d => d.id === hexpansionId));

  const connect = async () => {
    try {
      await device?.connect();
      statusText = "connected"
    } catch (e) {
      statusText = `Not connected (${e})`;
    }

    if (device?.connected) {
      connected = true;

      device.on("data", (data: Uint8Array) => {
        console.debug(`received data ${[...data].map(d => hex(d))}`);
      });

      device.on("packet", (packet: DonglegonPacket) => {
        console.debug(packet);
      });

      device.on("op", (op: DonglegonOp) => {
        console.debug(op);
      });

      device.on("decodeerror", (e: Error) => {
        statusText = `USB packet decode error ${e}`;
      });
    }
  }

  onMount(() => {
    device = new DonglegonDevice();
    donglegon = new Donglegon(device);

    return async () => {
      try {
        await device?.close();
      } catch (e) {
        console.log(`Failed to close device (${e})`)
      }
    }
  });
</script>

<main>
<h1 class="page-header">Donglegon</h1>

{#if !("usb" in navigator)}
  <p>No <a href="https://developer.mozilla.org/en-US/docs/Web/API/WebUSB_API">WebUSB support</a> detected, this will not work in your browser (sorry).</p>
{/if}

{#if !connected}
<p>
  <button class="connect-button" disabled={!device} onclick={() => connect()}>Connect</button>
</p>
{/if}

{#if statusText}
<p class="status-text">{statusText}</p>
{/if}

<ul class="hexpansions">
  {#each hexpansions as {id, label} (id)}
    <li><label><input disabled={!connected} type="radio" bind:group={hexpansionId} value={id}> {label}</label></li>
  {/each}
</ul>

{#if connected}
{#if hexpansion !== undefined}
  <hexpansion.component {donglegon} />
{/if}
{/if}
</main>

<aside class="about">
<h1>About</h1>

<p>Connect your <a href="https://tildagon.badge.emfcamp.org/hexpansions/creating-hexpansions/">Hexpansions</a> to your computer or phone to access their features. You can <a href="https://github.com/kristianhentschel/donglegon-web">fork this web app</a> to support your own hexpansions!</p>

<p><b>Donglegon v1-MVP</b> can only supply limited current on GPIO (both pin and ePin) pins; as it does not have the LED Driver chip from the Tildagon badge.</p>

<p>ESP32 specific peripherals (ADC, I2S) are not supported. Interrupts are emulated by polling. There is some support for I2C. (Software) SPI and UART may be possible in a future version.</p>
</aside>

<style lang="scss">
  ul.hexpansions {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 4px;

    label {
      display: block;
      padding: 4px;
    }
  }

  h1.page-header {
    margin-top: 0;
    font-size: 2rem;
    font-weight: normal;
    text-transform: uppercase;
    letter-spacing: 0.2em;
    text-align: center;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--on-background-link)
  }

  .about {
    border-top: 1px solid var(--on-background-link);
    margin-top: 16px;
    h1 {
      margin-top: 8px;
    }
  }

  button.connect-button {
    display: block;
    width: 100%;
  }

  p.status-text {
    text-align: center;
    color: var(--on-background-mute);
    font-size: 0.8rem;
  }
</style>
