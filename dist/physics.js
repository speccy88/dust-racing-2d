// SPDX-License-Identifier: GPL-3.0-or-later
// WebAssembly interface for the Dust Racing 2D driving code in physics.cpp.
let core, frame;
export async function init(bytes) {
    if (!bytes) {
        const response = await fetch(new URL('./physics.wasm', import.meta.url));
        if (!response.ok) throw Error('Module de conduite indisponible (' + response.status + ').');
        bytes = await response.arrayBuffer();
    }
    const { instance } = await WebAssembly.instantiate(bytes);
    core = instance.exports;
    frame = new Float32Array(core.memory.buffer, core.state(), 10);
}

// Unit steering, gas and brake. The Gearbox tick count assumes 60 Hz.
export function step(car, steer, gas, brake, offroad, dt = 1/60) {
    frame[0] = car.x;
    frame[1] = car.y;
    frame[2] = car.a;
    frame[3] = car.vx || 0;
    frame[4] = car.vy || 0;
    frame[5] = car.tireAngle || 0;
    frame[6] = car.gearState || 0;
    frame[7] = car.stopCounter || 0;
    core.update(steer, gas, brake, +!!offroad, dt, Math.cos(car.a), Math.sin(car.a));
    car.x = frame[0]; car.y = frame[1]; car.a = frame[2];
    car.vx = frame[3]; car.vy = frame[4];
    car.tireAngle = frame[5];
    car.gearState = frame[6];
    car.gear = car.gearState === 2 ? -1 : car.gearState === 1 ? 1 : 0;
    car.stopCounter = frame[7];
    car.speed = frame[8];
    car.slip = frame[9];
    return car;
}

// Steering command, signed clockwise, expressed as a fraction of full lock.
export function aiSteer(car, deltaRadians) {
    const angle = Math.atan2(Math.sin(deltaRadians), Math.cos(deltaRadians));
    const command = core.aiSteer(angle, car.lastDiff || 0);
    car.lastDiff = angle * (180 / Math.PI);
    return Math.max(-1, Math.min(1, command));
}
