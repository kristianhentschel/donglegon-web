import { EventEmitter } from "events";
import type { Donglegon } from ".";
import { DonglegonOp, DonglegonPinOp } from "./ops";

export class DonglegonPins extends EventEmitter {
  readonly donglegon: Donglegon;

  constructor(donglegon: Donglegon) {
    super();

    this.donglegon = donglegon;

    this.donglegon.device.on("op", (op: DonglegonOp) => {
      if (op.isPinOp() && op.opCode === DonglegonPinOp.OP_PIN_IRQ_TRIGGERED) {
        this.emit("irq", {
          pin: op.pin,
          port: op.port,
          irq_trigger_type: op.irq_trigger_type,
        });
      }
    });
  }

  async value(port: number, pin: number, value?: number) {
    if (value === undefined) {
      return this.getValue(port, pin);
    } else {
      return this.setValue(port, pin, value);
    }
  }

  async getValue(port: number, pin: number) {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_VALUE_GET);
    op.port = port;
    op.pin = pin;

    await this.donglegon.sendOp(op);

    const response = await this.donglegon.receiveOp(op.kind, DonglegonPinOp.OP_PIN_VALUE_RESPONSE);

    if (response.isPinOp() && response.port === port && response.pin === pin) {
      return response.value;
    }

    return undefined;
  }

  async setValue(port: number, pin: number, value: number) {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_VALUE_SET);
    op.port = port;
    op.pin = pin;
    op.value = value;
    await this.donglegon.sendOp(op);
  }

  async pull(port: number, pin: number, pull_type: "up" | "down") {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_PULL);
    op.port = port;
    op.pin = pin;
    op.pull_type = pull_type;

    await this.donglegon.sendOp(op);
  }

  async mode(port: number, pin: number, mode: "input" | "output") {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_MODE);
    op.port = port;
    op.pin = pin;
    op.mode = mode;

    await this.donglegon.sendOp(op);
  }

  async irq(port: number, pin: number, irq_trigger_type: "rising" | "falling" | "high" | "low") {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_IRQ);
    op.port = port;
    op.pin = pin;
    op.irq_trigger_type = irq_trigger_type;

    await this.donglegon.sendOp(op);
  }

  async toggle(port: number, pin: number) {
    const op = new DonglegonPinOp(DonglegonPinOp.OP_PIN_TOGGLE);
    op.port = port;
    op.pin = pin;

    await this.donglegon.sendOp(op);
  }
}