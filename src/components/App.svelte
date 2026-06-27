<script lang="ts">
  import { onMount } from 'svelte';
  import "../donglegon/ops";
  import { DonglegonOp, DonglegonPinOp } from "../donglegon/ops";
  import { DonglegonPacket } from "../donglegon/packet";
  import { DonglegonDevice } from '../donglegon/device';

  let device: DonglegonDevice | undefined = $state();
  let connected = $state(false);
  let statusText = $state("");

  const connect = async () => {
    await device?.connect();
    if (device?.connected) {
      connected = true;

      device.on("data", (data: Uint8Array) => {
        statusText = `received data ${[...data]}`;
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
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_VALUE_SET);
    op.port = port;
    op.pin = pin;
    op.value = value;
    const packet = new DonglegonPacket(op.encode());
    if (device) {
      await device.send(packet.encode());
    }
  }

  const readPin = async (port: number, pin: number) => {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_VALUE_GET);
    op.port = port;
    op.pin = pin;
    const packet = new DonglegonPacket(op.encode());
    await device?.send(packet.encode());

    const value = await new Promise((resolve) => {
      const opHandler = (op: DonglegonOp) => {
        if (op.isPinOp()) {
          if (op.port === port && op.pin === pin) {
            device?.off("op", opHandler);
            resolve(op.value);
          }
        }
      }
      device?.on("op", opHandler);
    });

    statusText = `Pin ${pin} value was ${value}`;
    return value;
  }

  onMount(() => {
    device = new DonglegonDevice();

    return async () => {
      device?.close();
    }
  });

  $effect(() => {
    console.debug(statusText);
  })
</script>

<button disabled={!device} onclick={() => connect()}>Connect</button>
<button disabled={!connected} onclick={() => setPin(0, 0, 255)}>On</button>
<button disabled={!connected} onclick={() => setPin(0, 0, 0)}>Off</button>
<button disabled={!connected} onclick={() => readPin(0, 0)}>Read pin</button>

<p>{statusText}</p>

