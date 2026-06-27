<script lang="ts">
  import { onMount } from 'svelte';
  import "../donglegon/ops";
  import { DonglegonPinOp } from "../donglegon/ops";
  import { DonglegonPacket } from "../donglegon/packet";
  import { hex } from '../util';

  const OUT_ENDPOINT_NUMBER = 2;
  const IN_ENDPOINT_NUMBER = 3;

  let connected = $state(false);
  let statusText = $state("");
  let deviceWrapper: null | {
    send: (data: Uint8Array<ArrayBuffer>) => Promise<void>,
    receive: () => Promise<Uint8Array<ArrayBuffer> | null>,
    close: () => Promise<void>,
  } = $state(null);

  const setPin = async (port: number, pin: number, value: number) => {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_VALUE_SET);
    op.port = port;
    op.pin = pin;
    op.value = value;
    const packet = new DonglegonPacket(op.encode());
    if (deviceWrapper) {
      await deviceWrapper.send(packet.encode());
    }
  }

  const readPin = async (port: number, pin: number) => {
    {
      const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_VALUE_GET);
      op.port = port;
      op.pin = pin;
      const packet = new DonglegonPacket(op.encode());
      if (deviceWrapper) {
        await deviceWrapper.send(packet.encode());
      }
    }

    {
      if (deviceWrapper) {
        while (true) {
          await new Promise(resolve => setTimeout(resolve, 200));
          const result = await deviceWrapper.receive();
          if (!result || result.length === 0) {
            break;
          }
        }
      }
    }
  }

  const connect = async () => {
    try {
      const device = await navigator.usb.requestDevice({
        filters: []
      });

      await device.open();
      console.log(device);
      
      await device.selectConfiguration(device.configurations[0].configurationValue);
      
      console.log(device.configuration);

      await device.claimInterface(0); // should have interface class 2 (control, IN)
      console.log("claimed interface 0");

      await device.claimInterface(1); // should have interface class 10 (interrupt data, IN and OUT)
      console.log("claimed interface 1");

      for (const i of device.configuration?.interfaces ?? []) {
        console.log(`Interface ${i.interfaceNumber}`);
        for (const alt of i.alternates) {
          console.log(` alternate ${alt.interfaceName}`);
          for (const ep of alt.endpoints) {
            console.log(`  endpoint ${ep.endpointNumber} ${ep.type} ${ep.direction}`)
          }
        }
      }

      console.log("transferIn", await device.transferIn(3, 8));

      deviceWrapper = {
        send: async (data: Uint8Array<ArrayBuffer>) => {
          try {
            statusText = `Sending ${data.length} bytes`;
            const result = await device.transferOut(OUT_ENDPOINT_NUMBER, data.buffer);
            statusText = `Send ${result.status}; ${result.bytesWritten}/${data.length} bytes written.`
          } catch (e) {
            statusText = `Failed to send: ${e}`;
          }
        },
        receive: async () => {
          try {
            const maxNumBytes = 8;
            statusText = `Receiving up to ${maxNumBytes} bytes`;
            const result = await device.transferIn(IN_ENDPOINT_NUMBER, maxNumBytes);
            
            statusText = `Receive ${result.status}; ${result.data?.byteLength}/${maxNumBytes} bytes read.`

            if (result.data) {
              const data = new Uint8Array(Array.from(new Uint8Array(result.data.buffer))); // For some reason we said we wanted an ArrayBuffer, not an ArrayBufferLike
              statusText = `Received ${data.length} / ${maxNumBytes} bytes: ${[...data].map(d => hex(d)).join(" ")}`
              return data;
            } else {
              return null;
            }
          } catch (e) {
            statusText = `Failed to receive: ${e}`;
            return null;
          }
        },
        close: async () => {
          await device.close();
        }
      }
      connected = true;
      statusText = `Connected to ${device.manufacturerName ?? ""} ${device.productName ?? ""} device (0x${hex(device.vendorId, 4)} 0x${hex(device.productId, 4)})`;
    } catch (e) {
      connected = false;
      statusText = `Not connected ${e}`;
    }
  }

  onMount(() => {
    return async () => {
      if (deviceWrapper) {
        await deviceWrapper.close();
      }
    }
  });

  $effect(() => {
    console.debug(statusText);
  })
</script>

<button onclick={() => connect()}>Connect</button>
<button disabled={!connected} onclick={() => setPin(0, 0, 255)}>On</button>
<button disabled={!connected} onclick={() => setPin(0, 0, 0)}>Off</button>
<button disabled={!connected} onclick={() => readPin(0, 0)}>Read pin</button>

<p>{statusText}</p>

