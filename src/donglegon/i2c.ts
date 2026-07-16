import type { Donglegon } from ".";
import { DonglegonI2COp } from "./ops";

export class DonglegonI2C {
  readonly donglegon: Donglegon;
  constructor (donglegon: Donglegon) {
    this.donglegon = donglegon;
  }

  /**
   * 
   * @param port I2C port. Always 1 on MVP.
   * @param deviceAddress 7-bit device address
   * @param length number of bytes to read. <= 64 with current firmware buffer sizes.
   */
  async readfrom(port: number, deviceAddress: number, length: number) {
    const op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM);
    op.port = port;
    op.address = deviceAddress;
    op.dataLength = length;

    await this.donglegon.sendOp(op);

    const response = await this.donglegon.receiveOp(op.kind, DonglegonI2COp.OP_I2C_RESPONSE_DATA);

    if (response.isI2COp() && response.address == op.address) {
      return response.data;
    }

    return undefined;
  }

  /**
   * 
   * @param port I2C port. Always 1 on MVP.
   * @param deviceAddress 7-bit device address
   * @param data bytes to write.
   */
  async writeto(port: number, deviceAddress: number, data: Uint8Array<ArrayBuffer>) {
    const op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM);
    op.port = port;
    op.address = deviceAddress;
    op.dataLength = data.length;
    op.data = data;

    await this.donglegon.sendOp(op);
  }

  /**
   * Read from an EEPROM style memory, where a register address is written first before
   * switching to read-mode with a repeated start condition.
   * 
   * @param port I2C port. Always 1 on MVP.
   * @param deviceAddress 7-bit device address
   * @param registerAddress register address, limited by addrsize
   * @param length number of bytes to read, <=64 with current firmware buffers
   * @param addrsize register address size, 8 or 16 bits
   */
  async readfrom_mem(port: number, deviceAddress: number, registerAddress: number, length: number, addrsize: 8 | 16 = 8) {
    let op: DonglegonI2COp;
    if (addrsize === 8) {
      op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM_MEM)
    } else if (addrsize === 16) {
      op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM_MEM_16)
    } else {
      throw new Error("unsupported address size");
    }

    op.port = port;
    op.address = deviceAddress;
    op.register = registerAddress;
    op.dataLength = length;

    await this.donglegon.sendOp(op);

    const response = await this.donglegon.receiveOp(op.kind, DonglegonI2COp.OP_I2C_RESPONSE_DATA);

    if (response.isI2COp() && response.address == deviceAddress) {
      return response.data;
    }

    return undefined;
  }

  /**
   * Write to an EEPROM style memory, where a register address is written first.
   * 
   * @param port I2C port. Always 1 on MVP.
   * @param deviceAddress 7-bit device address
   * @param registerAddress register address, limited by addrsize
   * @param data bytes to send, up to 64 with current firmware buffers
   * @param addrsize register address size, 8 or 16 bits
   */
  async writeto_mem(port: number, deviceAddress: number, registerAddress: number, data: Uint8Array<ArrayBuffer>, addrsize: number = 8) {
    let op: DonglegonI2COp;
    if (addrsize === 8) {
      op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM_MEM)
    } else if (addrsize === 16) {
      op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_READFROM_MEM_16)
    } else {
      throw new Error("unsupported address size");
    }

    op.port = port;
    op.address = deviceAddress;
    op.register = registerAddress;
    op.dataLength = data.length;
    op.data = data;

    await this.donglegon.sendOp(op);
  }

  async scan(port: number) {
    const op = new DonglegonI2COp(DonglegonI2COp.OP_I2C_SCAN);
    op.port = port;

    await this.donglegon.sendOp(op);

    const response = await this.donglegon.receiveOp(op.kind, DonglegonI2COp.OP_I2C_SCAN_RESULT);

    if (response.isI2COp() && response.port === port) {
      const foundAddresses: number[] = [];
      for (let i = 0; i < (response.dataLength ?? 0); i++) {
        for (let j = 0; j < 8; j++) {
          if ((response.data?.[i] ?? 0) & 0x1 << j) {
            foundAddresses.push(i * 8 + j);
          }
        }
      }
      
      return foundAddresses;
    }
  
    return undefined;
  }
}

