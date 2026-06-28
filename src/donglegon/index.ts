import type { DonglegonDevice } from "./device";
import type { DonglegonOp } from "./ops";
import { DonglegonPacket } from "./packet";
import { DonglegonPins } from "./pins";
import { DonglegonI2C } from "./i2c";

export class Donglegon {
  readonly device: DonglegonDevice;
  readonly i2c: DonglegonI2C;
  readonly pins: DonglegonPins;

  constructor(device: DonglegonDevice) {
    this.device = device;
    this.i2c = new DonglegonI2C(this);
    this.pins = new DonglegonPins(this);
    // TODO epins
  }

  async sendOp(op: DonglegonOp) {
    await this.device.send(new DonglegonPacket(op.encode()).encode());
  }

  async receiveOp<T extends DonglegonOp>(kind: number, opCode: number): Promise<T> {
    return new Promise((resolve) => {
      const handler = (responseOp: T) => {
        if (responseOp.kind === kind && responseOp.opCode === opCode) {
          this.device.off("op", handler);
          resolve(responseOp);
        }
      }

      this.device.on("op", handler);
    });
  }
}