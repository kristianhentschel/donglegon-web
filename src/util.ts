export const hex = (value: number, pad = 2) => {
  return value.toString(16).padStart(pad, "0");
}