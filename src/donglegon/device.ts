/// <reference types="w3c-web-usb" />
import { EventEmitter } from 'events';
import { hex } from '../util';
import { DonglegonPacket } from './packet';
import { DonglegonOp } from './ops';

const OUT_ENDPOINT_NUMBER = 2;
const IN_ENDPOINT_NUMBER = 3;

export class DonglegonDevice extends EventEmitter {
  private device?: USBDevice;
  private disconnectHandler?: (e: USBConnectionEvent) => Promise<void>;
  private readTimeout?: number;

  constructor() {
    super();
  }

  get connected() {
    return this.device !== undefined;
  }

  async connect() {
    if (this.connected) {
      await this.close();
    }

    if (!("usb" in navigator)) {
      throw new Error("WebUSB not supported in this browser.");
    }

    this.disconnectHandler = async (e: USBConnectionEvent) => {
      if (e.device === this.device) {
        await this.close();
      }
    };
    navigator.usb.addEventListener("disconnect", this.disconnectHandler);

    const device = await navigator.usb.requestDevice({
      filters: [{
        vendorId: 0xCAFE,
        productId: 0xD0E0,
      }]
    });

    await device.open();

    try {
      await device.selectConfiguration(device.configurations[0].configurationValue);
      await device.claimInterface(0); // should have interface class 2 (control, IN)
      await device.claimInterface(1); // should have interface class 10 (interrupt data, IN and OUT)
      
      const read = async () => {
        clearTimeout(this.readTimeout);

        while(true) {
          try {
            const result = await this.device?.transferIn(IN_ENDPOINT_NUMBER, 8);
            if (result?.status === "ok" && result.data) {
              const data: Uint8Array<ArrayBuffer> = Uint8Array.from(Array.from(new Uint8Array(result.data.buffer)));
              if (data.length > 0) {
                this.emit("data", data);

                for (const byte of [...data]) {
                  const packet = DonglegonPacket.decode(byte);
                  if (packet) {
                    this.emit("packet", packet);

                    try {
                      const op = DonglegonOp.decode(packet.payload);
                      this.emit("op", op);
                    } catch (e) {
                      this.emit("decodeerror", e);
                    }
                  }
                }
              }
            } else {
              break;
            }
            // TODO if device implements stall, handle that here
          } catch (e) {
            console.debug(`Read error; ${e}`);
            break;
          }
        }

        if (this.connected) {
          this.readTimeout = setTimeout(read, 100);
        }
      };
      
      this.device = device;
      read();

      console.debug(`Connected to ${device.manufacturerName ?? ""} ${device.productName ?? ""} device (0x${hex(device.vendorId, 4)} 0x${hex(device.productId, 4)})`);
    } catch (e) {
      await this.close();
    }
  }

  async close() {
    try {
      if (this.disconnectHandler) {
        navigator.usb?.removeEventListener("disconnect", this.disconnectHandler);
      }
      if (this.readTimeout !== undefined) {
        clearTimeout(this.readTimeout);
        this.readTimeout = undefined;
      }
      await this.device?.close();
    } catch (e) {
      console.debug(`Error closing device connection; ${e}`);
    } finally {
      this.device = undefined;
    }
  }

  async send(data: Uint8Array<ArrayBuffer>) {
    if (!this.connected) {
      throw new Error("Not connected.");
    }

    const result = await this.device?.transferOut(OUT_ENDPOINT_NUMBER, data.buffer);
    
    if (result?.status !== "ok") {
      throw new Error(`Send failed: ${result?.status}`);

      // TODO if device implements stall responses, handle that reset condition here.
    }
  }
}