<script lang="ts">
  import { onMount } from 'svelte';
  import { Donglegon } from '../donglegon';
  import { DonglegonOp } from "../donglegon/ops";
  import { DonglegonPacket } from "../donglegon/packet";
  import { DonglegonDevice } from '../donglegon/device';
  import { hex } from '../util';

  let device: DonglegonDevice | undefined = $state();
  let donglegon: Donglegon | undefined = $state();
  let connected = $state(false);
  let statusText = $state("");

  const connect = async () => {
    await device?.connect();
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
        statusText = `decode error ${e}`;
      });
    }
  }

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

  onMount(() => {
    device = new DonglegonDevice();
    donglegon = new Donglegon(device);

    return async () => {
      device?.close();
    }
  });
</script>

<button disabled={!device} onclick={() => connect()}>Connect</button>
<button disabled={!connected} onclick={() => setPin(0, 0, 255)}>On</button>
<button disabled={!connected} onclick={() => setPin(0, 0, 0)}>Off</button>
<button disabled={!connected} onclick={() => readPin(0, 0)}>Read pin</button>
<button disabled={!connected} onclick={() => readI2C(1, 0x20)}>Read I2C 0x20</button>
<button disabled={!connected} onclick={() => readI2C(1, 0x50)}>Read I2C 0x50</button>
<button disabled={!connected} onclick={() => scanI2C(1)}>I2C Scan</button>

<p>{statusText}</p>

