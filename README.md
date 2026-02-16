<img src="admin/loadcontroller.svg" style="width: 100px;"/>

# ioBroker loadcontroller adapter

![Number of Installations](http://iobroker.live/badges/loadcontroller-installed.svg)
![Number of Installations](http://iobroker.live/badges/loadcontroller-stable.svg)
[![NPM version](http://img.shields.io/npm/v/iobroker.loadcontroller.svg)](https://www.npmjs.com/package/iobroker.loadcontroller)

![Test and Release](https://github.com/ioBroker/ioBroker.loadcontroller/workflows/Test%20and%20Release/badge.svg)
[![Translation status](https://weblate.iobroker.net/widgets/adapters/-/loadcontroller/svg-badge.svg)](https://weblate.iobroker.net/engage/adapters/?utm_source=widget)
[![Downloads](https://img.shields.io/npm/dm/iobroker.loadcontroller.svg)](https://www.npmjs.com/package/iobroker.loadcontroller)

**This adapter uses Sentry libraries to automatically report exceptions and code errors to the developers.** For more details and for information how to disable the error reporting see [Sentry-Plugin Documentation](https://github.com/ioBroker/plugin-sentry#plugin-sentry)! Sentry reporting is used starting with js-controller 3.0.

`loadcontroller` is an ioBroker adapter for safe power/load management on a limited electrical circuit (e.g., a 16A relay channel, breaker, inverter output, shore power line, or any other constrained feed). The goal is to prevent overloads and breaker trips by continuously monitoring real-time power consumption and automatically shedding and restoring loads based on priorities, rules, and available headroom.

## Problem it solves

Multiple appliances (dishwasher, washing machine, hob/cooker, heater, boiler, etc.) may be connected to the same circuit. If several start heating or running simultaneously, the total current can exceed the circuit limit (e.g., 16A), causing a trip. loadcontroller coordinates these consumers so the total load stays within a defined limit.

## Core concept

The adapter manages a set of loads (switchable consumers) and keeps the total consumption of a defined circuit/group below a configurable threshold by:

- Monitoring actual consumption (W/A) from one or more energy meters.
- Calculating headroom: limit - current_consumption.
- Applying priority-based control: high-priority loads are kept ON, lower-priority loads are turned OFF first when needed.
- Optionally using hysteresis and timing to avoid rapid toggling and to handle inrush/peaks.

## Main features and requirements

### 1) Circuit / group model

User defines one or multiple circuits/groups (e.g., “Kitchen 16A”, “Inverter 2.5kW”, “Shore power 10A”).

Each group has a configured maximum:
- Either max current (A) with voltage settings, or max power (W) directly.
- Group can have one or multiple meters; consumption can be summed or selected (configurable).

### 2) Load definitions

Each load represents a controllable consumer and includes:
- Switch/control datapoint (boolean on/off) to turn the device on/off (relay, smart plug, etc.).
- Optional consumption datapoint for that specific device (W).
- If per-device power is not available, the adapter still works using group meter only.
- Priority (integer): lower number = higher priority (or vice versa, but must be consistent).
- Type / behavior settings:
    - Shed-able (can be turned off)
    - Must-run (never shed)
    - Manual override behavior
- Timing:
    - Minimum ON time, minimum OFF time
    - Cooldown after switching
    - Optional startup grace period to ignore short inrush spikes
- Optional power model:
    - Typical/estimated power if no measurement exists
    - Optional max power for headroom checks

### 3) Decision logic (load shedding + restore)

The adapter runs a control loop triggered by:
- meter updates,
- load state updates,
- and/or a periodic timer.

If current consumption exceeds the limit (or headroom is below a configured reserve):
- Identify eligible loads that are currently ON and allowed to be shed.
- Sort by priority (lowest priority first) and apply constraints (min on-time, lock, manual override, etc.).
- Turn OFF the minimum number of loads necessary to bring consumption below the safe threshold.

When headroom becomes available again (consumption sufficiently below limit plus hysteresis):
- Identify loads that are OFF but want/need to run (or are scheduled/allowed).
- Restore them in priority order (highest priority first) while ensuring the limit is not exceeded.
- Respect min off-time/cooldowns to avoid oscillation.

### 4) Anti-flapping protections

- Configurable hysteresis (W or A) for switching thresholds.
- Debounce / delay before shedding, and delay before restore.
- Minimum ON/OFF durations per load.
- Optional “stable power required” window before re-enabling loads.

### 5) Manual override / external control

The adapter should not fight the user:
- If a load is manually turned OFF, it stays off unless explicitly allowed to auto-restore.
- If a load is manually turned ON, adapter may either:
    - allow it if headroom exists,
    - or immediately shed lower priority loads to make room,
    - or deny (turn it back OFF) depending on configuration.
- Support a per-load override state (e.g., auto, forceOn, forceOff).

### 6) Observability and diagnostics

Provide ioBroker states for:
- Group: current power/current, limit, headroom, overload flag.
- Controller: last decision, last shed load, last restored load, reason codes.
- Per load: priority, status (on/off), eligibility, locked/cooldown, last switch time, manual override state.
- Logging with clear messages so users can debug why something was switched.

### 7) Safety behavior

Fail-safe options:
- On adapter restart, optionally read current states and re-evaluate before switching.
- Optional “do nothing on startup for X seconds” to avoid unintended toggles.
- Optional emergency mode:
    - If consumption is far above limit, shed all non-critical loads immediately.

### Typical example scenario

One 16A circuit feeds several appliances. Priorities:
- Dishwasher (highest)
- Washing machine
- Boiler
- Heating (lowest)

If dishwasher + washing machine start heating at the same time and the group meter exceeds the threshold, the adapter turns off heating first, then boiler if needed, keeping dishwasher running whenever possible. When the dishwasher heating cycle ends and total consumption drops, the adapter restores boiler/heating again in the configured order.

### Scope note

This adapter focuses on priority-based automatic load control (load shedding and restoration) based on measured or estimated consumption. It does not aim to replace full home energy management systems, but it can serve as a foundation for more advanced EMS integrations later.

<!--
	Placeholder for the next version (at the beginning of the line):
	### **WORK IN PROGRESS**
-->
## Changelog
### 0.0.1 (2026-02-16)
- (your name) Initial release

## License

The MIT License (MIT)

Copyright (c) 2026 Denis Haev <dogafox@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
