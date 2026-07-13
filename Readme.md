# Donglegon web

A Vite + Svelte web app to connect to the [Donglegon](https://5yk.de/donglegon/) board and control some Tildagon hexpansions using WebUSB.

## Status

The hardware and firmware is still under development, and there is currently only one working `v1-MVP` board (and a few partially assembled ones that need fixing).

Initially I am working on support for direct pin control (input, output, pullups; PWM on the "low-speed" pins) and I2C.

Currently I2C support is patchy. High-speed pins can be read and set but interrupts are not supported.