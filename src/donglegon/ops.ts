
export class DonglegonOp {
  readonly kind: number = 0;
  readonly opCode: number;
  static readonly OP_KIND_PIN       = 0x10;
  static readonly OP_KIND_EPIN      = 0x20;
  static readonly OP_KIND_I2C       = 0x30;

  constructor(kind: number, opCode: number) {
    this.kind = kind;
    this.opCode = opCode;
  }

  static decode(bytes: Uint8Array): DonglegonOp {
    switch(bytes[0]) {
      case this.OP_KIND_PIN:
        return DonglegonPinOp.decode(bytes);
      case this.OP_KIND_EPIN:
        return DonglegonEpinOp.decode(bytes);
      case this.OP_KIND_I2C:
        return DonglegonI2COp.decode(bytes);
      default:
        throw new Error("Unknown op kind");
    }
  }

  encode(): Uint8Array<ArrayBuffer> {
    throw new Error("Not implemented");
  };

  isPinOp(): this is DonglegonPinOp {
    return this.kind == DonglegonOp.OP_KIND_PIN;
  }

  isEpinOp(): this is DonglegonEpinOp {
    return this.kind == DonglegonOp.OP_KIND_EPIN;
  }

  isI2COp(): this is DonglegonI2COp {
    return this.kind == DonglegonOp.OP_KIND_I2C;
  }
}

type PinIrqTriggerType = "rising" | "falling" | "high" | "low";
type PinMode = "input" | "output";
type PinPullType = "up" | "down";

export class DonglegonPinOp extends DonglegonOp {
  static readonly OP_PIN_MODE       = 0x11;
  static readonly OP_PIN_VALUE_SET  = 0x12;
  static readonly OP_PIN_VALUE_GET  = 0x13;
  static readonly OP_PIN_ON         = 0x14;
  static readonly OP_PIN_OFF        = 0x15;
  static readonly OP_PIN_TOGGLE     = 0x16;
  static readonly OP_PIN_PULL       = 0x17;
  static readonly OP_PIN_IRQ        = 0x18;

  static readonly OP_PIN_VALUE_RESPONSE = 0x1E;
  static readonly OP_PIN_IRQ_TRIGGERED  = 0x1F;
  
  static readonly IRQ_TRIGGER_TYPE: [number, PinIrqTriggerType][] = [
    [1, "rising"],
    [2, "falling"],
    [3, "high"],
    [4, "low"],
  ];

  static readonly MODE: [number, PinMode][] = [
    [1, "input"],
    [2, "output"],
  ];
  
  static readonly PULL_TYPE: [number, PinPullType][] = [
    [1, "up"],
    [2, "down"],
  ];
  
  port?: number;
  pin?: number;
  value?: number;
  irq_trigger_type?: PinIrqTriggerType;
  mode?: "input" | "output";
  pull_type?: "up" | "down";

  constructor(opCode: number) {
    super(DonglegonOp.OP_KIND_PIN, opCode);
  }

  static decode(bytes: Uint8Array): DonglegonPinOp {
    let i = 1;
    const op = new DonglegonPinOp(bytes[i++]);

    op.port = bytes[i++];
    op.pin = bytes[i++];
    op.value = bytes[i++];
    op.irq_trigger_type = this.decodeIrqTriggerType(bytes[i++]);
    op.mode = this.decodeMode(bytes[i++]);
    op.pull_type = this.decodePullType(bytes[i++]);

    return op;
  }

  static decodeIrqTriggerType(value: number) {
    for (const [code, irq_trigger_type] of this.IRQ_TRIGGER_TYPE) {
      if (code === value) {
        return irq_trigger_type;
      }
    }

    return undefined; // not all operations use this field
  }

  static decodeMode(value: number) {
    for (const [code, mode] of this.MODE) {
      if (code === value) {
        return mode;
      }
    }

    return undefined; // not all operations use this field
  }

  static decodePullType(value: number) {
    for (const [code, pull_type] of this.PULL_TYPE) {
      if (code === value) {
        return pull_type;
      }
    }

    return undefined; // not all operations use this field
  }

  encode() {
    return new Uint8Array([
      this.kind,
      this.opCode,
      this.port ?? 0,
      this.pin ?? 0,
      this.value ?? 0,
      DonglegonPinOp.encodeIrqTriggerType(this.irq_trigger_type) ?? 0,
      DonglegonPinOp.encodeMode(this.mode) ?? 0,
      DonglegonPinOp.encodePullType(this.pull_type) ?? 0,
    ]);
  }

  static encodeIrqTriggerType(irq_trigger_type?: PinIrqTriggerType) {
    for (const [code, value] of this.IRQ_TRIGGER_TYPE) {
      if (value === irq_trigger_type) {
        return code;
      }
    }

    return undefined;
  }

  static encodeMode(mode?: PinMode) {
    for (const [code, value] of this.MODE) {
      if (value === mode) {
        return code;
      }
    }

    return undefined;
  }

  static encodePullType(pull_type?: PinPullType) {
    for (const [code, value] of this.PULL_TYPE) {
      if (value === pull_type) {
        return code;
      }
    }

    return undefined;
  }
}

export class DonglegonEpinOp extends DonglegonOp {
  readonly kind = DonglegonOp.OP_KIND_EPIN;
  static readonly OP_EPIN_VALUE_SET = 0x21;
  static readonly OP_EPIN_VALUE_GET = 0x22;
  static readonly OP_EPIN_ON        = 0x23;
  static readonly OP_EPIN_OFF       = 0x24;
  static readonly OP_EPIN_IRQ       = 0x25;
  static readonly OP_EPIN_VALUE_RESPONSE = 0x2E;
  static readonly OP_EPIN_IRQ_TRIGGERED  = 0x2F;

  constructor(opCode: number) {
    super(DonglegonOp.OP_KIND_EPIN, opCode);
  }
}

export class DonglegonI2COp extends DonglegonOp {
  readonly kind = DonglegonOp.OP_KIND_I2C;
  static readonly OP_I2C_READFROM         = 0x31;
  static readonly OP_I2C_WRITETO          = 0x32;
  static readonly OP_I2C_READFROM_MEM     = 0x33;
  static readonly OP_I2C_WRITETO_MEM      = 0x34;
  static readonly OP_I2C_READFROM_MEM_16  = 0x35;
  static readonly OP_I2C_WRITETO_MEM_16   = 0x36;
  static readonly OP_I2C_SCAN             = 0x37;
  static readonly OP_I2C_SCAN_RESULT      = 0x3E;
  static readonly OP_I2C_RESPONSE_DATA    = 0x3F;

  port?: number;
  address?: number;
  register?: number;
  dataLength?: number;
  data?: Uint8Array;

  constructor(opCode: number) {
    super(DonglegonOp.OP_KIND_EPIN, opCode);
  }

  encode() {
    if (this.dataLength === undefined) {
      this.dataLength = this.data?.length ?? 0;
    }
    return new Uint8Array([
      this.kind,
      this.opCode,
      this.port ?? 0,
      this.address ?? 0,
      ((this.register ?? 0) >> 8) & 0xff,
      (this.register ?? 0) & 0xff,
      (this.dataLength ?? 0),
      ...(this.data?.slice(0, this.dataLength) ?? new Array(this.dataLength).fill(0)),
    ]);
  }

  static decode(bytes: Uint8Array): DonglegonI2COp {
    let i = 1; // Kind
    const op = new DonglegonI2COp(bytes[i++]);


    op.port = bytes[i++];
    op.address = bytes[i++];
    op.register = bytes[i++] << 8;
    op.register |= bytes[i++];
    op.dataLength = bytes[i++];
    op.data = new Uint8Array(bytes.slice(i, i + op.dataLength));

    return op;
  }
}


