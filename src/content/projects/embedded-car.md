---
slug: "embedded-car"
order: 4
title: "Wireless & Autonomous Embedded Car"
cardTitle: "Wireless & Autonomous Car"
category: "Embedded systems"
summary: "Linked an ESP32 and MSP430 over UART for phone control. The car tracks a line autonomously and recovers if both sensors lose it."
description: "I wrote C firmware that switches between Wi-Fi driving commands and autonomous line following. The car finished the final exam course on its first attempt."
role: "Firmware · Serial communication · Motor control"
context: "Embedded systems project"
technology: "Embedded C · MSP430FR2355 · ESP32 · UART · PWM · ADC / DAC"
tags: ["Embedded C", "MSP430", "ESP32", "UART", "PWM", "ADC / DAC"]
result: "Completed the final course on the first attempt"
visual: "car"
image: "/assets/car.webp"
imageAlt: "Embedded car with controllers, motors, and LCD"
benchmarkNote: ""
links: []
---

## Hardware and firmware

I configured two UARTs on the MSP430FR2355 at 115,200 baud. One connected the ESP32 Wi-Fi module to the controller. The other let me monitor serial traffic over USB while testing the car.

<figure><button class="figure-button" data-zoom aria-label="Enlarge: Overhead view of the embedded car showing its motors, batteries, microcontroller boards, and LCD"><img src="/assets/car.webp" alt="Overhead view of the embedded car showing its motors, batteries, microcontroller boards, and LCD" loading="lazy" width="1200" height="800"></button><figcaption>The car’s two controllers, drive motors, sensors, and LCD. Select image to enlarge.</figcaption></figure>

## Control architecture

<div class="flow"><div><b>01</b><span>The ESP32 receives a phone command over Wi-Fi and forwards it over UART.</span></div><div><b>02</b><span>A receive interrupt places each byte in a 32-byte ring buffer.</span></div><div><b>03</b><span>The MSP430 main loop parses the command and selects a maneuver.</span></div><div><b>04</b><span>The DAC sets speed and PWM drives the left and right motors.</span></div><div><b>05</b><span>In autonomous mode, two infrared sensors guide steering through the ADC.</span></div></div>

Buffering kept command parsing out of the interrupt handler. Timers coordinate motor commands, and the driver stops the wheels before reversing direction. Some maneuvers still use blocking delays.

## Manual and autonomous modes

### Direct and timed commands

From my phone, I could select three speed presets, drive forward or backward, turn, and rotate. Timed commands let me repeat a maneuver while tuning the approach to the line.

<figure><button class="figure-button phone-screenshot" data-zoom aria-label="Enlarge: Phone interface used for wireless car control"><img src="/assets/car-wireless-control.webp" alt="Phone interface with connection settings, a custom command field, and controls for driving, nudging, stopping, turning, and line interception" loading="lazy" width="875" height="1798"></button><figcaption>Phone controls and a custom command field for testing maneuvers. Select image to enlarge.</figcaption></figure>

### Autonomous maneuvers

The car approaches the line, intercepts it, aligns with it, follows a curved path, then exits. I could change the initial direction and timing wirelessly between test runs.

### Feedback at the vehicle

The LCD showed the active maneuver, making it easier to diagnose problems during alignment and tracking.

## Sensor calibration

I calibrated both sensors against black and white surfaces, then used the midpoint of the average ADC readings plus a small offset as the detection threshold.

- **Both sensors on the line.** Drive straight.
- **One sensor on the line.** Turn toward it until the other sensor finds the line again.
- **Neither on the line.** Reverse until either sensor finds it.

The motors run at a fixed speed during tracking. Sensor feedback determines how long each turn lasts.

## Project outcome

The car reached every required checkpoint and followed the black line through curves and loops on its first attempt, earning bonus points.

Tight curves were the hardest part. I tuned the detection threshold and used repeatable wireless commands to test the approach to the line.
