import { hex } from "../util";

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

  private static decodeState: "preamble1" | "preamble2" | "preamble3" | "length1" | "length2" | "data" | "escapeddata" | "crc" = "preamble1";
  private static decodeResult: number[] = [];
  private static decodeExpectedLength = 0;
  private static decodeCrc = 0;

  static resetDecode() {
    this.decodeState = "preamble1";
    this.decodeResult = [];
  }

  static decode(data: number) {
    // console.debug(`[DonglegonPacket] ${this.decodeState} ${this.decodeExpectedLength} ${hex(data)}`);
    switch (this.decodeState) {
      case "preamble1":
        this.decodeState = data === this.ESCAPE ? "preamble2" : "preamble1";
        break;
      case "preamble2":
        this.decodeState = data === this.ESCAPE ? "preamble3" : "preamble1";
        break;
      case "preamble3":
        this.decodeState = data === this.ESCAPE ? "length1" : "preamble1";
        break;
      case "length1":
        this.decodeExpectedLength = (data << 8);
        this.decodeState = "length2";
        break;
      case "length2":
        this.decodeExpectedLength |= data;
        
        this.decodeCrc = 0;
        this.decodeResult = [];

        this.decodeState = this.decodeExpectedLength == 0 ? "crc" : "data";
        break;
      case "data":
      case "escapeddata":
        if (data == 0xff) {
          this.decodeState = "escapeddata";
        } else {
          if (this.decodeState === "escapeddata") {
            this.decodeResult.push((~data) & 0xff);
          } else {
            this.decodeResult.push(data);
          }
          this.decodeState = "data";
        }

        this.decodeCrc ^= data;
        
        if (this.decodeResult.length >= this.decodeExpectedLength) {
          this.decodeState = "crc";
        }
        
        // TODO C version also checks for a max payload size here.
        // Not needed for buffer overflow reasons here, but may help in case we misread a length field?
        break;
      case "crc":
        if (this.decodeCrc == data) {
          const packet = new DonglegonPacket(Uint8Array.from(this.decodeResult));
          this.resetDecode();
          return packet;
        } else {
          this.resetDecode();
        }
        break;
    }
    return undefined;
  }
}