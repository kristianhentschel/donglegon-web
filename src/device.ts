import { AbstractSerialDevice, WebUsbProvider, delimiter } from "webserial-core";

if (!("serial" in navigator)) {
  console.debug("WebSerial not supported, trying WebUSB fallback.");
  AbstractSerialDevice.setProvider(
    new WebUsbProvider({
      usbControlInterfaceClass: 255,
      usbTransferInterfaceClass: 255,
    }),
  );
}

export class DonglegonDevice extends AbstractSerialDevice<string> {
  constructor() {
    super({
      baudRate: 250000,
      parser: delimiter("\n"),
      autoReconnect: true,
    });
  }

  protected async handshake(): Promise<boolean> {
    // Optional: send a command and wait for confirmation.
    // Return true to accept any port.
    return true;
  }
}