/**
 * A donglegon packet is structured as follows:
 * - Preamble (3 bytes): 0xff 0xff 0xff
 * - Payload length (2 bytes, MSB first, <= 0x0fff, not counting escape characters)
 * - Payload data (variable length, operations may encode their own length for some fields)
 *   - within Data, any occurence of 0xff is escaped as 0xff 0x00
 * - CRC (1 byte, XOR of all data bytes but excluding preamble and length)
 */
export class DonglegonPacket {
  static readonly ESCAPE = 0xFF;
  static readonly PREAMBLE = new Uint8Array([this.ESCAPE, this.ESCAPE, this.ESCAPE])
  static readonly MAX_LENGTH = 0x0fff;
  readonly payload: Uint8Array;

  constructor(payload: Uint8Array) {
    this.payload = payload;
  }

  encode(): Uint8Array<ArrayBuffer> {
    // Encode operation and escape any special values
    const dataBytes: number[] = [];
    let length = 0;
    for (const payloadByte of this.payload) {
      if (payloadByte === DonglegonPacket.ESCAPE) {
        dataBytes.push(DonglegonPacket.ESCAPE);
        dataBytes.push((~payloadByte) & 0xff);
      } else {
        dataBytes.push(payloadByte);
      }
      length++;
    }

    // Calculate length field
    if (length > DonglegonPacket.MAX_LENGTH) {
      throw new Error("Packet exceeds max length.");
    }

    // Calculate CRC field
    let crc = 0x00;
    for (const dataByte of dataBytes) {
      crc ^= dataByte;
    }

    // Assemble packet
    return new Uint8Array([
      ...DonglegonPacket.PREAMBLE,
      length >> 8,
      length & 0xff,
      ...dataBytes,
      crc,
    ]);
  }

  static async getPacket(read: () => Promise<number>): Promise<DonglegonPacket | undefined> {
    try {
      while (true) {
        // Read preamble; three ESCAPE characters in a row
        if (await read() !== this.ESCAPE) { continue; }
        if (await read() !== this.ESCAPE) { continue; }
        if (await read() !== this.ESCAPE) { continue; }

        const length = (await read() << 8 | await read());
        let decodedLength = 0;
        let calculatedCrc = 0;

        let payloadBytes = [];
        let escaped = false;
        while (decodedLength < length) {
          const dataByte = await read();
          calculatedCrc ^= dataByte;

          if (dataByte === this.ESCAPE) {
            escaped = true;
          } else if (escaped) {
            payloadBytes.push((~dataByte) && 0xff);
            decodedLength++;
            escaped = false;
          } else {
            payloadBytes.push(dataByte);
            decodedLength++;
          }
        }

        const crc = await read();

        if (crc != calculatedCrc) {
          console.debug(`CRC mismatch over ${length} data bytes; ${crc} != ${calculatedCrc}`);
          continue;
        }

        return new DonglegonPacket(new Uint8Array(payloadBytes));
      }
    } catch (e) {
      // TODO: handle errors that are not
      return undefined;
    }
  }
}