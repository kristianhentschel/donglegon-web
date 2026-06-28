<script lang="ts">
  import { onMount } from 'svelte';
  import "../donglegon/ops";
  import { DonglegonI2COp, DonglegonOp, DonglegonPinOp } from "../donglegon/ops";
  import { DonglegonPacket } from "../donglegon/packet";
  import { DonglegonDevice } from '../donglegon/device';
  import { hex } from '../util';

  let device: DonglegonDevice | undefined = $state();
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
        if (op.isPinOp() && op.opCode === DonglegonPinOp.OP_PIN_VALUE_RESPONSE) {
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

  const readI2C = async (port: number, address: number) => {
    const op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM);
    op.port = port;
    op.address = address;
    op.dataLength = 8;

    const packet = new DonglegonPacket(op.encode());
    if (device) {
      await device.send(packet.encode());
    }

    await new Promise((resolve) => {
      const opHandler = (op: DonglegonOp) => {
        if (op.isI2COp() && op.opCode === DonglegonI2COp.OP_I2C_RESPONSE_DATA) {
          if (op.port === port && op.address === address) {
            device?.off("op", opHandler);
            statusText = `I2C response data: ${[...op.data ?? []].map(d => hex(d))}`;
            resolve(op.data);
          }
        }
      }
      device?.on("op", opHandler);
    });
  }

  const scanI2C = async (port: number) => {
    const op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_SCAN);
    op.port = port;
    op.dataLength = 32;

    const packet = new DonglegonPacket(op.encode());
    if (device) {
      await device.send(packet.encode());
    }

    await new Promise((resolve) => {
      const opHandler = (op: DonglegonOp) => {
        if (op.isI2COp() && op.opCode === DonglegonI2COp.OP_I2C_SCAN_RESULT) {
          if (op.port === port) {
            device?.off("op", opHandler);
            
            const foundAddresses: number[] = [];
            for (let i = 0; i < (op.dataLength ?? 0); i++) {
              for (let j = 0; j < 8; j++) {
                if ((op.data?.[i] ?? 0) & 0x1 << j) {
                  foundAddresses.push(i * 8 + j);
                }
              }
            }

            statusText = `I2C scan: ${foundAddresses.map(d => hex(d)).join(", ")}`;
            resolve(foundAddresses);
          }
        }
      }
      device?.on("op", opHandler);
    });
  };

  onMount(() => {
    device = new DonglegonDevice();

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

